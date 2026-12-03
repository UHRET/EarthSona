# Changelog

## v0.1.1 — Stability and Foundation

Release candidate. Owner acceptance is pending.

- Bundled the recovered mobile styles in the regular Node 22 static build and added deployment parity checks. [PR #6](https://github.com/grassified/EarthSona/pull/6)
- Updated development dependencies to address known security findings. [PR #7](https://github.com/grassified/EarthSona/pull/7)
- Loaded full-resolution dataset imagery on demand and added lightweight catalog thumbnails. [PR #8](https://github.com/grassified/EarthSona/pull/8)
- Added explicit retries for failed dataset rasters and the globe backdrop, with feedback in English and Turkish. Thumbnail failures no longer interrupt sampling or playback. [PR #9](https://github.com/grassified/EarthSona/pull/9)
- Preserved keyboard focus and improved English and Turkish status feedback during Studio export. Studio supports WAV and offers WebM / Opus when the browser supports recording it. [PR #10](https://github.com/grassified/EarthSona/pull/10)
- Recorded sustained playback and globe rendering on the merged baseline. [F7 validation findings](docs/F7-VALIDATION.md)

Measurements in Sonification Lab describe rendered image pixels. See the [dataset guide](docs/DATASETS.md) for scientific limitations, sources, and asset credits, and the [README](README.md#project-history-and-credits) for project credits and licensing.
