// Run with playwright-cli run-code --filename=tests/dataset-loading.browser.js.
async page => {
  const url = page.url();
  const origin = new URL(url).origin;
  const context = await page.context().browser().newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  });
  const originals = new Set(['/maps/night-lights.png', '/maps/ocean.webp', '/maps/gedi.webp', '/maps/lightning.webp']);
  const requests = [];
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };

  try {
    // Keep normal HTTP cache behavior enabled. Deployment parity separately blocks external requests.
    const player = await context.newPage();
    player.on('request', request => requests.push(new URL(request.url())));
    const paths = () => requests.filter(request => originals.has(request.pathname)).map(request => request.pathname);
    const enabled = id => player.locator(`[data-active-dataset="${id}"] [data-region="0"]:enabled`);
    const browse = async view => {
      await player.locator('#open-menu').click();
      await player.locator(`#drawer [data-view="${view}"]`).click();
      await player.locator(`#main[data-page="${view}"]`).waitFor();
    };
    const checkArtwork = async selector => {
      const images = player.locator(selector);
      assert(await images.count() === 4, 'Expected four dataset artwork slots');
      for (const image of await images.all()) {
        await image.scrollIntoViewIfNeeded();
        assert(await image.evaluate(async element => {
          await element.decode();
          return /^\/maps\/thumbnails\/[^/]+\.webp$/.test(new URL(element.currentSrc).pathname) &&
            element.naturalHeight === 162 && getComputedStyle(element).objectFit === 'cover';
        }), 'Expected decoded WebP artwork with the existing crop');
      }
    };
    await player.goto(url);
    await enabled('night').waitFor();
    await checkArtwork('.player-catalog img');
    assert(paths().join() === '/maps/night-lights.png', `Cold startup requested ${paths()}`);
    assert(!requests.some(request => request.pathname === '/blue-marble.webp'), 'Night Lights should use its embedded backdrop');
    assert(await player.locator('.now-playing img').evaluate(image => new URL(image.src).pathname) === '/maps/thumbnails/night-lights.webp',
      'Now-playing artwork must use the thumbnail');

    await player.locator('[data-transport]').click();
    await player.locator('[data-transport][data-action="stop"]').waitFor();
    await browse('explore');
    await checkArtwork('.catalog-entry img');
    const mini = player.locator('#mini-player:not([hidden])');
    assert(await mini.locator('img').evaluate(image => new URL(image.src).pathname) === '/maps/thumbnails/night-lights.webp',
      'Mini-player artwork must use the thumbnail');
    await mini.locator('[data-stop]').click();
    await browse('library');
    await checkArtwork('.catalog-entry img');
    assert(paths().join() === '/maps/night-lights.png', `Browsing requested inactive originals: ${paths()}`);

    await browse('studio');
    await player.locator('[data-region="0"]').click();
    const globe = player.locator('#globe');
    await globe.waitFor();
    // The preset centers the globe over Western India. Let the canvas paint that view before picking its center.
    await player.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await globe.press('Enter');
    const india = await player.locator('#result').textContent();
    assert(/rising/i.test(india), `Western India sample changed: ${india}`);
    await player.locator('[data-display="flat"]').click();
    const mapImage = player.locator('#map img');
    await mapImage.evaluate(image => image.decode());
    assert(await mapImage.evaluate(image => image.naturalWidth === 1496 && image.naturalHeight === 864 &&
      new URL(image.currentSrc).pathname === '/maps/night-lights.png'), '2D must display the original raster');
    const [x, y] = await player.locator('#crosshair').evaluate(marker =>
      ['--x', '--y'].map(axis => parseFloat(marker.style.getPropertyValue(axis))));
    assert(Math.abs(x - 69) < .001 && Math.abs(y - 37.8) < .001 &&
      await player.locator('#result').textContent() === india, 'Switching to 2D changed the geographic pick or sample');
    await player.locator('[data-region="1"]').click();
    const europe = await player.locator('#result').textContent();
    assert(/falling/i.test(europe), `Western Europe sample changed: ${europe}`);
    await player.locator('[data-display="globe"]').click();
    await globe.waitFor();

    const oceanPath = '/maps/ocean.webp';
    const oceanResponse = player.waitForResponse(response => new URL(response.url()).pathname === oceanPath);
    await player.locator('.player-catalog [data-dataset="ocean"]').click();
    assert((await oceanResponse).ok(), 'Ocean Currents original did not load');
    await enabled('ocean').waitFor();
    await player.locator('[data-transport]').click();
    await player.locator('[data-transport][data-action="stop"]').waitFor();
    await player.keyboard.press('Escape');
    await player.locator('[data-transport][data-action="play"]').waitFor();

    await player.locator('.player-catalog [data-dataset="night"]').click();
    await enabled('night').waitFor();
    await player.locator('.player-catalog [data-dataset="ocean"]').click();
    await enabled('ocean').waitFor();
    const transfers = await player.evaluate(originalPaths => performance.getEntriesByType('resource')
      .filter(entry => originalPaths.includes(new URL(entry.name).pathname) && entry.transferSize > 0)
      .map(entry => new URL(entry.name).pathname).sort(), [...originals]);
    assert(transfers.join() === '/maps/night-lights.png,/maps/ocean.webp',
      `Unexpected original raster transfers after switching or revisiting: ${transfers}`);
    assert(requests.filter(request => request.pathname === '/blue-marble.webp').length === 1,
      'The non-Night globe backdrop should load once');
    assert(requests.every(request => request.origin === origin), 'Core flow requested a non-local resource');
    return { transfers, india, europe };
  } finally {
    await context.close();
  }
}
