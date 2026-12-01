// Run with playwright-cli run-code --filename=tests/studio-export.browser.js.
async page => {
  const url = page.url();
  const origin = new URL(url).origin;
  const browser = page.context().browser();
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  const messages = {
    en: {
      rendering: 'Rendering audio…', encoding: 'Encoding Opus…', done: 'Download ready.',
      error: 'Could not export this file. Try WAV or open the site in another browser.',
    },
    tr: {
      rendering: 'Ses işleniyor…', done: 'İndirme hazır.',
      error: 'Dosya dışa aktarılamadı. WAV biçimini dene veya siteyi başka bir tarayıcıda aç.',
    },
  };

  async function openStudio(editor) {
    const navigation = editor.locator('[data-view="compose"]:visible').first();
    if (!await navigation.isVisible()) await editor.locator('#open-menu').click();
    await navigation.click();
    await editor.locator('#main[data-page="compose"]').waitFor();
  }

  async function inStudio(language, width, run) {
    const context = await browser.newContext({
      viewport: { width, height: 820 }, isMobile: width < 600, hasTouch: width < 600,
      acceptDownloads: true, reducedMotion: 'reduce',
    });
    try {
      await context.route('**/*', route => new URL(route.request().url()).origin === origin
        ? route.continue() : route.abort());
      await context.addInitScript(language => {
        localStorage.setItem('earthsona-language', language);
        localStorage.setItem('earthsona-composition', JSON.stringify({ tempo: 220, notes: [{ step: 0, midi: 60 }] }));
        // Hold the real renderer so focus and repeated activation can be checked before it completes.
        const render = OfflineAudioContext.prototype.startRendering;
        window.exportTest = { starts: 0, fail: false, release: null };
        OfflineAudioContext.prototype.startRendering = function () {
          window.exportTest.starts++;
          return new Promise((resolve, reject) => {
            window.exportTest.release = () => window.exportTest.fail
              ? reject(new Error('Injected offline rendering failure'))
              : render.call(this).then(resolve, reject);
          });
        };
      }, language);
      const editor = await context.newPage();
      const downloads = [];
      const errors = [];
      editor.on('download', download => downloads.push(download));
      editor.on('pageerror', error => errors.push(error.message));
      await editor.goto(url);
      await openStudio(editor);
      const result = await run(editor, downloads);
      assert(errors.length === 0, errors.join(', '));
      return result;
    } finally {
      await context.close();
    }
  }

  async function expectStatus(editor, message, busy) {
    await editor.waitForFunction(({ message, busy }) =>
      document.querySelector('#export-status[role="status"]')?.textContent === message &&
      document.querySelector('[data-export]')?.getAttribute('aria-disabled') === String(busy), { message, busy });
  }

  async function start(editor, text, expectedStarts, format = 'wav') {
    const button = editor.locator('[data-export]');
    const status = editor.locator('#export-status');
    const originalButton = await button.elementHandle();
    const originalStatus = await status.elementHandle();
    await editor.locator('#studio-format').selectOption(format);
    await editor.locator('#studio-format').focus();
    await editor.keyboard.press('Tab');
    assert(await button.evaluate(element => element === document.activeElement), 'Tab from the format selector must reach Download');
    await editor.keyboard.press('Enter');
    await expectStatus(editor, text, true);
    await editor.waitForFunction(count => window.exportTest.starts === count && window.exportTest.release, expectedStarts);
    assert(await originalButton.evaluate(element => element === document.activeElement && !element.disabled) &&
      await originalStatus.evaluate(element => element.isConnected),
    'Starting export must preserve the focused button and the live region');
    return originalButton;
  }

  const release = (editor, fail = false) => editor.evaluate(fail => {
    window.exportTest.fail = fail;
    const resume = window.exportTest.release;
    window.exportTest.release = null;
    resume();
  }, fail);

  async function readDownload(download, format) {
    assert(download.suggestedFilename() === 'EarthSona.' + format && await download.failure() === null,
      'Expected a completed ' + format + ' download');
    const parts = [];
    for await (const part of await download.createReadStream()) parts.push(part);
    return Buffer.concat(parts);
  }

  async function checkWav(download) {
    const wav = await readDownload(download, 'wav');
    const tag = offset => wav.toString('ascii', offset, offset + 4);
    const h16 = offset => wav.readUInt16LE(offset);
    const h32 = offset => wav.readUInt32LE(offset);
    assert(tag(0) === 'RIFF' && tag(8) === 'WAVE' && tag(12) === 'fmt ' && tag(36) === 'data' &&
      h32(4) === wav.length - 8 && h32(16) === 16 && h32(40) === wav.length - 44,
    'Expected a complete RIFF/WAVE file with PCM format and data chunks');
    assert(h16(20) === 1 && h16(22) === 1 && h32(24) === 48000 && h32(28) === 96000 &&
      h16(32) === 2 && h16(34) === 16, 'Expected 48 kHz, 16-bit mono PCM');
    const frames = h32(40) / 2;
    assert(frames === Math.ceil((240 / 220 + 0.28) * 48000),
      'Expected the original 220 BPM snapshot and export tail');
    let peak = 0;
    for (let offset = 44; offset < wav.length; offset += 2) {
      peak = Math.max(peak, Math.abs(wav.readInt16LE(offset)));
    }
    assert(peak > 0, 'WAV must contain non-silent PCM samples');
    return { bytes: wav.length, frames, peak };
  }

  async function finishDownload(editor) {
    const download = editor.waitForEvent('download');
    await release(editor);
    return download;
  }

  const english = await inStudio('en', 1280, async (editor, downloads) => {
    const button = editor.locator('[data-export]');
    const preview = editor.locator('[data-studio-play]');
    await preview.focus();
    await editor.keyboard.press('Enter');
    await editor.locator('.sequencer [data-stop]:enabled').waitFor();

    const original = await start(editor, messages.en.rendering, 1);
    assert(await preview.isEnabled(), 'Starting export must stop the Studio preview');
    await editor.keyboard.press('Enter');
    await editor.keyboard.press('Space');
    await button.click({ force: true });
    assert(await editor.evaluate(() => window.exportTest.starts) === 1 && downloads.length === 0,
      'Repeated keyboard and pointer activation must leave one export pending');
    const wav = await checkWav(await finishDownload(editor));
    await expectStatus(editor, messages.en.done, false);
    assert(await original.evaluate(element => element === document.activeElement) && downloads.length === 1,
      'Successful export must leave Download focused and produce one file');

    await start(editor, messages.en.rendering, 2);
    await release(editor, true);
    await expectStatus(editor, messages.en.error, false);
    assert(await button.evaluate(element => element === document.activeElement) && downloads.length === 1,
      'English export failure must keep Download focused and produce no file');

    let webm = 'unsupported by this browser';
    if (await editor.locator('#studio-format option[value="webm"]').count()) {
      await start(editor, messages.en.rendering, 3, 'webm');
      const finished = editor.waitForEvent('download');
      await release(editor);
      await expectStatus(editor, messages.en.encoding, true);
      assert(await button.evaluate(element => element === document.activeElement),
        'WebM encoding must leave Download focused');
      await editor.keyboard.press('Shift+Tab');
      const encoded = await readDownload(await finished, 'webm');
      await expectStatus(editor, messages.en.done, false);
      assert(await editor.locator('#studio-format').evaluate(element => element === document.activeElement),
        'WebM completion must respect focus moved to File format');
      assert(encoded.readUInt32BE(0) === 0x1a45dfa3 && encoded.includes(Buffer.from('A_OPUS')),
        'Expected a WebM container with an Opus track');
      webm = await editor.evaluate(async bytes => {
        const audio = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(Uint8Array.from(bytes).buffer);
        const channel = audio.getChannelData(0);
        return { bytes: bytes.length, frames: audio.length, sampleRate: audio.sampleRate,
          hasSignal: channel.some(sample => Math.abs(sample) > 0.001) };
      }, Array.from(encoded));
      assert(webm.frames > 48000 && webm.hasSignal, 'Decoded WebM must contain the rendered audio');
    }
    return { wav, webm };
  });

  const turkish = await inStudio('tr', 320, async (editor, downloads) => {
    const button = editor.locator('[data-export]');
    const original = await start(editor, messages.tr.rendering, 1);
    await release(editor, true);
    await expectStatus(editor, messages.tr.error, false);
    assert(await original.evaluate(element => element === document.activeElement) && downloads.length === 0,
      'Turkish export failure must keep Download focused and produce no file');

    await start(editor, messages.tr.rendering, 2);
    const tempo = editor.locator('#studio-tempo');
    await tempo.fill('110');
    await tempo.press('Tab');
    await editor.locator('[data-view="about"]:visible').first().click();
    const settings = editor.locator('#settings-theme');
    await settings.focus();
    const wav = await checkWav(await finishDownload(editor));
    assert(await settings.evaluate(element => element === document.activeElement) &&
      await editor.locator('#export-status').count() === 0 && downloads.length === 1,
    'Finishing in Settings must keep focus there and complete the original snapshot');

    await openStudio(editor);
    await expectStatus(editor, messages.tr.done, false);
    assert(await button.isEnabled() && await tempo.inputValue() === '110',
      'Returning to Studio must show the result, preserve the edit, and enable Download');

    const layouts = [];
    for (const theme of ['light', 'dark', 'black']) {
      await editor.locator('[data-view="about"]:visible').first().click();
      await settings.selectOption(theme);
      await openStudio(editor);
      for (const width of [320, 390, 1280]) {
        await editor.setViewportSize({ width, height: 820 });
        await editor.locator('#studio-format').focus();
        await editor.keyboard.press('Tab');
        const layout = await button.evaluate((element, width) => {
          const root = document.documentElement;
          const controls = document.querySelector('.studio-export');
          return {
            theme: root.dataset.theme, focused: document.activeElement === element,
            outline: getComputedStyle(element).outlineStyle,
            fits: root.scrollWidth === width && [...controls.children].every(child => {
              const rect = child.getBoundingClientRect();
              return rect.width > 0 && rect.left >= 0 && rect.right <= width;
            }),
          };
        }, width);
        assert(layout.theme === theme && layout.focused && layout.outline !== 'none' && layout.fits,
          `${theme} at ${width}px: export layout or keyboard focus changed`);
        layouts.push(`${theme}/${width}`);
      }
    }
    return { wav, layouts };
  });

  return { english, turkish };
}
