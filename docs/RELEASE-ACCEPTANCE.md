# EarthSona v0.1.1 owner acceptance

The owner accepted the documented residual validation limitations and authorized publication on 20 December 2026. All manual checks below remain pending. Record the tested release commit, ZIP SHA-256, phone and OS, browser version, screen reader version, and observations for each check. Record the exact failing step for any unexpected behavior.

## Published release identity

- Release and tag: [v0.1.1](https://github.com/grassified/EarthSona/releases/tag/v0.1.1), exact source `f2b2a98ef39dcff86a256d19261f629317225225`.
- [Merged-main CI](https://github.com/grassified/EarthSona/actions/runs/47023959537) passed at the tagged revision.
- [Production](https://earthsona.netlify.app/) deploy `6b10db6179d012b043cf3348`, published from the existing verified staging deploy. Rollback deploy `6b0db22a2d65f04cb54b3d85` was ready at preflight. Non-production Team Login remained enabled.
- ZIP SHA-256 `cedd782d16603d299d4df4bf86a3feb4d52ba84764a76c3dfe09ab2fe9f6534b`. All 15 local and public deployed file checksums matched, including case-sensitive paths.
- Production returned anonymous HTTP 200. Integrated browser smoke verified Ocean Currents loading, advancing scan, Stop/Escape transport, Player/Studio navigation, no horizontal overflow at 390 × 844 CSS pixels, and a downloaded PCM mono 48 kHz 16-bit WAV.
- Documentation follow-up is separate from the tagged source and published artifact. F8 is deferred.

## Acceptance status

| Check | Status | Evidence and remaining coverage |
| --- | --- | --- |
| Exact artifact and production inventory | PASS | 15/15 hashes matched; anonymous public HTTP 200. |
| Physical phone gestures and rotation | PARTIAL | Android emulator gestures, slider and orientation; physical device NOT TESTED. |
| Night Lights rising/falling motifs | PARTIAL | Objective digital pitch measurements; human mono listening NOT TESTED. |
| Ocean Currents sustained Flow | PARTIAL | F7 and 17-second Android digital capture; subjective continuity NOT TESTED. |
| Stop, Escape and replacement | PASS | Objective digital cancellation and production transport checks; physical audible silence NOT TESTED. |
| Phone switching and lock/unlock | PARTIAL | Android emulator lifecycle observations; physical OS interruption and hidden-state behavior NOT TESTED. |
| Bilingual accessibility and layout | PARTIAL | Names, keyboard focus, motion and layout inspected; actual screen-reader announcements and navigation NOT TESTED. |
| Dataset failure and retry | PARTIAL | Browser and emulator recovery verified; speech announcements NOT TESTED. |
| Studio editing, preview and export | PARTIAL | Automated controls, digital WAV and WebM/Opus checks; human listening and spoken feedback NOT TESTED. |
| Safari/iOS | NOT TESTED | Linux WebKitGTK does not establish Safari compatibility. |

F9a covered Chromium 159, Firefox 159 and Linux WebKitGTK 2.54.2. F9b.1 covered Android 15/API 35 x86_64 emulator Chrome 124.0.6367.219 and an integrated desktop browser. F7 measured 12 minutes of sustained playback and 52 wraps on its recorded baseline. One isolated Android Chrome SIGKILL during an instrumented gesture run did not reproduce in an uninstrumented retry. No physical-device performance, subjective listening, or actual TalkBack/Orca announcements were verified.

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
