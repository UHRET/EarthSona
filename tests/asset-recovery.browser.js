// Run with playwright-cli run-code --filename=tests/asset-recovery.browser.js.
async page => {
  const url = page.url();
  const browser = page.context().browser();
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };

  for (const language of ['en', 'tr']) {
    const context = await browser.newContext({
      viewport: language === 'en' ? { width: 1440, height: 900 } : { width: 390, height: 844 },
      reducedMotion: 'reduce',
    });
    try {
      const player = await context.newPage();
      player.setDefaultTimeout(8000);
      await player.addInitScript(lang => localStorage.setItem('earthsona-language', lang), language);
      const intercept = async pattern => {
        const requests = [];
        await player.route(pattern, async route => {
          await new Promise(resolve => requests.push({ route, resolve }));
        });
        const settle = async (index, succeed = false) => {
          await new Promise((resolve, reject) => {
            const deadline = Date.now() + 5000;
            const check = () => {
              if (requests[index]) resolve();
              else if (Date.now() >= deadline) reject(new Error(`Missing request ${index + 1} for ${pattern}`));
              else setTimeout(check, 20);
            };
            check();
          });
          const { route, resolve } = requests[index];
          try {
            if (succeed) await route.continue();
            else await route.abort();
          } finally {
            resolve();
          }
        };
        return { settle, get count() { return requests.length; } };
      };
      const night = await intercept('**/maps/night-lights.png');
      await player.route('**/maps/thumbnails/ocean.webp', route => route.abort());
      const frameRetry = player.getByRole('button', { name: language === 'en' ? 'Retry map' : 'Haritayı yeniden yükle', exact: true });
      const frameError = player.getByText(
        language === 'en' ? 'The dataset map couldn’t load.' : 'Veri kümesi haritası yüklenemedi.',
        { exact: true },
      );
      const ready = id => player.locator(`[data-active-dataset="${id}"] [data-region="0"]:enabled`).waitFor();
      const transport = player.locator('[data-transport]');
      const stopped = transport.and(player.locator('[data-action="play"]'));
      const running = transport.and(player.locator('[data-action="stop"]'));
      const focusIs = selector => player.evaluate(selector => document.activeElement.matches(selector), selector);
      const waitForPaint = () => player.evaluate(() => new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const clickControl = selector => player.locator(selector).click();
      const choose = id => clickControl(`.player-catalog [data-dataset="${id}"]`);

      await player.goto(url, { waitUntil: 'domcontentloaded' });
      await night.settle(0);
      await frameError.waitFor();
      assert(await transport.getAttribute('aria-disabled') === 'true', 'Playback available before the original loads');
      if (language === 'tr') {
        await clickControl('.player-options [data-view="lab"]');
        await frameError.waitFor();
        await frameRetry.press('Enter');
        await night.settle(1, true);
        await ready('night');
        assert(await focusIs('[data-transport]'), 'Retry success lost keyboard focus in Lab');
        assert(await player.locator('#frame-status').textContent() === '', 'Turkish error remained after success');
        assert(await player.evaluate(() => document.documentElement.scrollWidth === innerWidth), 'Turkish Lab overflows on mobile');
        await player.keyboard.press('Enter');
        await running.waitFor();
        await player.keyboard.press('Escape');
        await stopped.waitFor();

        const marble = await intercept('**/blue-marble.webp');
        await clickControl('.player-options [data-view="explore"]');
        await clickControl('#main[data-page="explore"] [data-dataset="ocean"]');
        await marble.settle(0);
        await player.getByText('Küre arka planı yüklenemedi.', { exact: true }).waitFor();
        const backdropRetry = player.getByRole('button', { name: 'Küre arka planını yeniden yükle', exact: true });
        await backdropRetry.press('Enter');
        await marble.settle(1, true);
        await backdropRetry.waitFor({ state: 'hidden' });
        assert(await focusIs('[data-display="globe"]'), 'Turkish background retry lost keyboard focus');
        continue;
      }

      await clickControl('[data-display="flat"]');
      await frameRetry.press('Enter');
      await player.getByText('Loading map…', { exact: true }).waitFor();
      assert(await focusIs('[data-retry-frame]') && await frameRetry.getAttribute('aria-disabled') === 'true',
        'Pending retry lost focus or did not indicate that it was unavailable');
      await player.keyboard.press('Enter');
      await player.keyboard.press('Space');
      await night.settle(1);
      await frameError.waitFor();
      assert(night.count === 2 && await focusIs('[data-retry-frame]'), 'Repeated failure queued a retry or lost focus');
      await frameRetry.press('Space');
      await player.keyboard.press('Escape');
      await night.settle(2, true);
      await ready('night');
      await stopped.waitFor();
      assert(night.count === 3 && await player.locator('#map img').evaluate(image => image.naturalWidth === 1496),
        '2D retried or displayed a different image');
      assert(await focusIs('[data-transport]') && await player.locator('#frame-status').textContent() === '',
        'Successful retry did not clear the error and return focus to playback');
      await clickControl('[data-display="globe"]');

      const ocean = await intercept('**/maps/ocean.webp');
      const marble = await intercept('**/blue-marble.webp');
      await choose('ocean');
      await Promise.all([ocean.settle(0), marble.settle(0)]);
      await frameError.waitFor();
      await frameRetry.click();
      await ocean.settle(1, true);
      await ready('ocean');
      assert(await player.locator('.now-playing img').evaluate(async image => {
        try { await image.decode(); return false; } catch { return true; }
      }), 'The failed thumbnail scenario did not fail');
      const backdropRetry = player.getByRole('button', { name: 'Retry globe background', exact: true });
      await backdropRetry.waitFor();
      await clickControl('[data-display="flat"]');
      await clickControl('[data-region="0"]');
      assert(/rising|falling|mixed/i.test(await player.locator('#result').textContent()), 'Blue Marble or thumbnail failure broke sampling');
      await player.keyboard.press('Escape');
      await stopped.waitFor();
      await clickControl('[data-display="globe"]');
      await backdropRetry.waitFor();
      assert(marble.count === 1, 'Globe and 2D switching automatically retried the background');

      await transport.click();
      await running.waitFor();
      await backdropRetry.click();
      await running.click();
      await marble.settle(1);
      await backdropRetry.waitFor();
      await stopped.waitFor();
      await transport.click();
      await running.waitFor();
      await backdropRetry.press('Enter');
      await player.keyboard.press('Escape');
      await stopped.waitFor();
      await waitForPaint();
      const globe = player.locator('#globe');
      const fallback = await globe.evaluate(canvas => canvas.toDataURL());
      await marble.settle(2, true);
      await backdropRetry.waitFor({ state: 'hidden' });
      await player.waitForFunction(previous => document.querySelector('#globe').toDataURL() !== previous, fallback);
      await stopped.waitFor();
      assert(await focusIs('[data-display="globe"]'), 'Successful background retry lost keyboard focus');

      const lightning = await intercept('**/maps/lightning.webp');
      const gedi = await intercept('**/maps/gedi.webp');
      await transport.click();
      await running.waitFor();
      await choose('lightning');
      await choose('gedi');
      await choose('night');
      await ready('night');
      await stopped.waitFor();
      const [, gediResponse] = await Promise.all([
        lightning.settle(0),
        player.waitForResponse('**/maps/gedi.webp'),
        gedi.settle(0, true),
      ]);
      assert(await gediResponse.finished() === null, 'Delayed GEDI response did not complete');
      await waitForPaint();
      assert(await player.locator('[data-active-dataset="night"]').isVisible() &&
        await player.locator('#frame-status').textContent() === '', 'An old result replaced the current dataset state');
      await clickControl('[data-region="0"]');
      assert(/rising/i.test(await player.locator('#result').textContent()), 'A stale asset changed the Night Lights sample');
      await choose('gedi');
      await ready('gedi');
      assert(await player.locator('#map img').evaluate(image => image.naturalWidth === 1024),
        'The delayed GEDI result was not reusable for its own dataset');
      assert(night.count === 3 && ocean.count === 2 && marble.count === 3 &&
        lightning.count === 1 && gedi.count === 1, 'Unexpected requests while retrying or revisiting datasets');
    } finally {
      await context.close();
    }
  }
  return 'Asset recovery passed in desktop English Player and mobile Turkish Lab';
}
