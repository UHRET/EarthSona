# F7 playback and globe validation

F7 used the production preview of merged main at `c97ee83a5dee3dcff0d49c757b7678891c0b532d` and closed without source changes. The v0.1.1 candidate reuses this evidence because the playback, rendering, and runtime assets are identical. The original F7 scripts and logs accompany the local F9a evidence bundle.

## Playback and resources

- A 1366 × 900 viewport in headed Playwright Chromium `159.0.8154.6` ran Ocean Currents Ambient Flow for 12 minutes at the default 1× speed. The log recorded 52 wraps, three oscillators, seven gain nodes, one scheduling interval, at most three pending pitch targets, and a maximum scheduling lead of 45 ms. The longest gap between scheduling batches in the sustained segment was 352 ms. These are instrumentation measurements. Audible continuity is pending.
- A separate headless Chromium run simulated a 650 ms main-thread stall. It recorded zero scheduling calls during the stall and six pitch targets in the first 350 ms afterward, with at most three pending. In the simulated audio-context suspension, resuming the context left playback silent until an explicit Play action.
- A separate native headed Chromium run confirmed a real 5.3-second tab switch. The scan position held with zero new pitch calls or globe paints while hidden. The foreground resumed using three oscillators and one scheduler interval. After Stop, a second tab switch left playback stopped. Mobile app switching, screen lock, OS audio interruptions, and audible continuity require manual testing.
- The short headless run checked Player → Lab → mini-player continuity, a Night Lights Motif wrap, mini-player and transport Stop, Escape during a pending tap, rapid start/stop, and dataset replacement. Settled cancellation samples had zero pending pitch targets, zero scheduling intervals, and zero analyser RMS.
- The sustained run sampled about 27–29 MB of JS heap after the first minute. A separate headless Chromium/SwiftShader cache test measured backing storage of 13.2 MB with Night Lights and 29.9 MB after loading all four originals. It held at 29.9 MB through eight revisits with no additional large pixel reads in the probe. Renderer RSS was about 189 MiB, 242 MiB, and 244 MiB in those three samples. RSS includes process-wide allocations and cannot isolate decoded image memory.

## Globe rendering

The headed log identifies AMD Radeon RX 550 hardware acceleration. The CPU model (Xeon E5-2620 v3) comes from the earlier F7 report only. The script used Ocean Currents at 1366 × 900 and sampled approximately 3.5 seconds per scenario after settling. Task time is Chromium renderer main-thread task time divided by wall time. Paint counts and intervals are measured on the globe canvas.

| Scenario | Main-thread task time | Globe paints | p95 paint interval |
| --- | ---: | ---: | ---: |
| Idle, rotating | 18.7% | 199 | 18.8 ms |
| Idle, rotation disabled | 0.1% | 0 | — |
| Idle, reduced motion | 0.1% | 0 | — |
| Idle, offscreen | 0.1% | 0 | — |
| Ambient Flow, rotating | 32.1% | 196 | 19.6 ms |
| Ambient Flow, flat map | 14.1% | 0 | — |

The original log recorded zero long tasks during the six short profile windows and zero additional long tasks during the sustained window. Five were already counted before that window. The sustained p95 was about 19.6 ms in a capped sample of paint intervals. These observations apply to the recorded setup. F8 is deferred until measured maintenance, performance, or dataset-scaling requirements justify it.
