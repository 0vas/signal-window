# Signal Window

**[Launch the live demo](https://0vas.github.io/signal-window/)** · **[View the 8-slide PDF](https://0vas.github.io/signal-window/docs/Signal_Window.pdf)** · [Download PDF](https://github.com/0vas/signal-window/raw/refs/heads/main/docs/Signal_Window.pdf) · [Download project ZIP](https://github.com/0vas/signal-window/archive/refs/heads/main.zip)

**Oscar Andres Lobaton Salas** · Artificial Intelligence Practice · Final Exam Project · December 2026

Across 240 requests, the sample log shows a 7.08% server error rate. In one minute, **30% of checkout requests failed**. Signal Window groups HTTP requests by service and minute so an engineer can spot incidents that the overall average hides.

## Project guide

| Resource | Where to find it | What to look for |
| --- | --- | --- |
| Live application | [GitHub Pages](https://0vas.github.io/signal-window/) | The dashboard opens with a synthetic incident already loaded. Files you select stay in your browser. |
| Presentation | [docs/Signal_Window.pdf](docs/Signal_Window.pdf) | Slides 1–2 introduce the problem, 3–4 explain the architecture and alert rules, 5 covers Codex and debugging, and 6–8 show the results and automation. |
| Browser screenshot | [docs/result.png](docs/result.png) | Compare the dashboard with the original run at a 10% error limit. |
| Sample input | [sample/requests.jsonl](sample/requests.jsonl) | 240 valid requests and two malformed lines for testing the parser. |
| Incident report | [docs/handoff.md](docs/handoff.md) | The two affected minutes, error counts, p95 latency and a suggested next check. |
| Calculation details | [docs/example-output.json](docs/example-output.json) | Inspect the per-minute results, thresholds and rejected line numbers. |
| Source code | [Browser UI](app.js) · [Analysis engine](engine.js) · [Command line](cli.js) | Both interfaces use the same rules to calculate alerts. |
| Dependencies and tests | [package.json](package.json) · [Engine tests](test/engine.test.js) · [CLI tests](test/cli.test.js) | Run all 11 tests with Node.js 20 or later. No third-party packages are required. |

## Try the demo in one minute

1. Open [**0vas.github.io/signal-window**](https://0vas.github.io/signal-window/). The summary should show **240 valid requests, 17 server errors, 2 alert windows and 2 rejected lines**.
2. Keep **Min. requests** at 10. Change **5xx limit (%)** from **10** to **20**. Only the 09:12 UTC alert remains because the earlier minute falls below the new limit.
3. Select **Try sample** to reset the dashboard. Choose **Export JSON** to save the results as `windows.json`, or **Open JSONL** to analyze a local log.

| Checkout minute (UTC) | 5xx / requests | Error rate | p95 latency | 10% limit | 20% limit |
| --- | ---: | ---: | ---: | --- | --- |
| 09:11 | 5 / 30 | 16.67% | 829 ms | Alert | Below limit |
| 09:12 | 9 / 30 | 30.00% | 1,001 ms | Alert | Alert |

**To run offline**, extract the [project ZIP](https://github.com/0vas/signal-window/archive/refs/heads/main.zip), keep the folder intact and open [index.html](index.html) in a desktop browser. The dashboard works without a server, API key or installation.

## Use it on call

Run these examples in the repository root with Node.js 20 or later. No packages or API keys are required.

```sh
node cli.js sample/requests.jsonl
node cli.js sample/requests.jsonl --threshold 20 --minimum 10 --json
node cli.js - --check < sample/requests.jsonl > incident.md
```

The last example intentionally exits with status 1 for the bundled incident. Without `--check`, an alert still produces a successful report. View the [generated Markdown handoff](docs/handoff.md). The JSON mode includes every window, including those with too little traffic for a decision.

| Exit | Meaning | Suggested automation |
| --- | --- | --- |
| 0 | Report completed and no gate failed | Archive the report |
| 1 | An eligible window breached the limit with `--check` | Attach the handoff to the incident |
| 2 | Bad arguments, unreadable input, size limit or no valid records | Fix the input before interpreting results |

### Reproduce the sample and tests

From the project root, use Node.js 20 or newer for the optional command line example and tests. The browser app itself needs no Node installation. The dependency list is in [package.json](package.json). There are zero external packages.

```sh
node demo.js
node --test
```

To serve the page locally instead, run `python3 -m http.server 8000 --bind 127.0.0.1` in this folder and open http://127.0.0.1:8000/ . Python 3 is optional. Run `python3 sample/build.py` only to regenerate both synthetic sample files.

## Input and output

Use [sample/requests.jsonl](sample/requests.jsonl) as a template. Each nonblank line must be one JSON object with a UTC timestamp in whole seconds, a lowercase service name (1–32 letters, digits, underscores or hyphens), an integer HTTP status from 100 to 599 and latency in milliseconds between 0 and 86,400,000.

```json
{"time":"2026-12-13T09:12:08Z","service":"checkout","status":503,"ms":872}
```

The synthetic file includes 240 valid requests and two intentionally invalid lines, 13 and 204. The browser reads the bundled copy in `sample/example.js` so that a file opened directly can work offline. The Node demo reads the raw file. No actual customer traffic is included.

## Design and decision rules

- **app.js** reads a local file, handles controls and builds the results table with text nodes. It exports counts, limits, rejected line numbers and every computed window. The UI shows up to 500 windows, sorted by descending error rate.
- **engine.js** validates and groups requests by calendar date, minute and service. It counts 5xx responses, includes 4xx responses in the denominator, and sorts latencies numerically to select rank ⌈0.95n⌉.
- The alert condition is inclusive. A window must reach both the minimum request count and the error percentage. Low-volume windows stay visible. Classification uses the unrounded rate.
- The app reads up to 5 MiB into memory. It cannot reconstruct missing requests or diagnose a root cause. Duplicate lines count as separate events. Use a filtered excerpt for larger incidents.

## How Codex was used

Codex helped build the browser dashboard and the terminal interface. The development brief called for the same rules in both interfaces, an explicit status for invalid input, and a handoff that omits raw request bodies. Four CLI tests cover Markdown, standard input, automation status and input limits. All 11 tests passed.

The following are summaries of the development prompts and how the results were checked.

| Request to the coding agent | Review decision |
| --- | --- |
| Build an offline reviewer that can open directly, with UTC buckets and a reproducible incident. | Use classic scripts, keep file handling separate from the pure aggregation function, and bundle the sample. |
| Make malformed input visible without losing valid requests. | Check invalid calendar dates by converting them back to UTC text. Retain original line numbers. |
| Compare nearest-rank p95 with a direct array lookup and test the exact threshold. | With values 1–20, using floor(0.95n) as an index returns 20. Rank 19 belongs at index 18. Use ceil(0.95n) − 1 and keep the 20-value regression test. |

Codex generated code, examples and tests during development. At runtime the calculations are deterministic. Reproduce the percentile comparison with `node demo.js`. The tests cover malformed records, dates, service separation, error boundaries, minimum volume, p95 and the sample incident. The browser check changed the limit from 10% to 20% and confirmed two alerts became one.

## Dashboard screenshot

![Signal Window with two checkout alerts](docs/result.png)

