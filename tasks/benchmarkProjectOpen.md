# Project-open benchmark handoff

## Windows results

Measured on November 28, 2026, using Electron 45.2.1 and Node.js 26.13.1. The 32,000-card result came from a separate run after a fix for a transient lock on Electron's startup port file.

| Cards | Project-open time |
| ---: | ---: |
| 16,000 | 32.87 s |
| 32,000 | 53.14 s |

Both runs verified one loaded card, one card-list row, and one JPEG reference per generated card. The reported time covers project opening and the benchmark's render wait. Bundle builds and fixture generation happen before timing starts.

## Rerun on Linux

From the checkout root with dependencies installed, run the same command used on Windows.

```sh
node tasks/benchmarkProjectOpen.js 16000 32000
```

Electron runs headless on Linux and opens a window on Windows. Record the Linux times alongside the Windows results with that difference in mind.

The benchmark rebuilds the local app and Magic bundles so the renderer can read the current fixture's `template: auto` value. Project loading reads card YAML files in batches of 64 to prevent the `EMFILE` failure observed on Windows with unbounded concurrency.
