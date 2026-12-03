# EarthSona v0.1.1 owner acceptance

All manual checks below are pending. Record the candidate commit, ZIP SHA-256, phone and OS, browser version, screen reader version, and observations for each check. Record the exact failing step for any unexpected behavior.

## Open the candidate

Use the local F9a ZIP and its `ZIP.sha256` and `DIST.sha256` files. From the bundle directory, verify the archive, extract it into a fresh directory, and serve the extracted files.

```sh
sha256sum -c ZIP.sha256
mkdir acceptance
unzip EarthSona-v0.1.1-dist.zip -d acceptance
(cd acceptance && sha256sum -c ../DIST.sha256)
python3 -m http.server 4183 --bind 127.0.0.1 --directory acceptance
```

Open `http://127.0.0.1:4183/`. For a physical phone on a trusted local Wi-Fi network, replace `127.0.0.1` in the server command with the computer's Wi-Fi IPv4 address, then open `http://<computer-Wi-Fi-IPv4>:4183/` on the phone. Keep the server on the local network and stop it with Ctrl+C after testing. If using source, check out the commit in the bundle's `BUILD.txt` and follow the [production preview commands](DEPLOYMENT.md).

## Physical phone and mono listening

- [ ] On a physical phone, open and dismiss the menu, tap and drag the 2D map and globe, and use the scan slider. Rotate between portrait and landscape during a scan. Check that controls and feedback remain reachable and that map gestures and page scrolling feel predictable.
- [ ] On a mono speaker, select **Night Lights → Data Listening → Motif**. Compare Western India and Western Europe. The first phrase should rise and the second should fall.
- [ ] Select **Ocean Currents → Ambient → Flow** and play through a full scan wrap. Listen for a sustained layer across sparse samples and through wraparound. Record any unexpected silence, jumps, or accumulated notes.
- [ ] Stop during a scan and switch datasets during another scan. On a keyboard, repeat with Escape during playback and while tapping or scrubbing. Check for silence after cancellation and verify that delayed work from the old dataset stays canceled.
- [ ] Switch phone apps or lock and unlock during playback, then try the same transition after Stop. Record whether playback pauses or resumes under that browser and OS. If playback is interrupted, verify explicit Play starts it cleanly and that returning after Stop leaves the app silent.

## Screen reader and exports

- [ ] In English and Turkish, navigate Player, Lab, Explore, Library, Studio, and Settings with a screen reader and keyboard or touch gestures. Verify the language, control names, focus order, and meaningful playback state changes. Try reduced motion and a narrow layout.
- [ ] To check retry announcements, use desktop browser developer tools to block the request URL for a full-resolution dataset you have yet to open, then select it. Confirm the error and retry control are discoverable. Remove the block, activate retry, and listen for feedback as the image recovers. Repeat with another uncached dataset in the other language.
- [ ] In Studio, add a sampled contour or edit a step. Preview it, download WAV, and listen to the downloaded file. Verify in English and Turkish that export progress and completion are announced and that keyboard focus stays usable. When WebM / Opus is offered, export it and listen in a player with Opus support. Record format availability per browser.

## Automated evidence

The [F7 record](F7-VALIDATION.md) covers the instrumented playback baseline. The candidate evidence bundle records the Node checks, Chromium regression suites, and focused Firefox and WebKit smoke tests with their actual results. Browser automation covers its exercised interactions and export data. The checklist above records physical-device use, screen-reader announcements, and listening.
