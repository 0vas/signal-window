# Signal Window

**[Open the live demo](https://0vas.github.io/signal-window/)** · The sample loads automatically. Change the 5xx limit from 10% to 20% to see two alerts become one. Files you open stay in your browser.

A checkout service can fail 30% of requests in a minute while the overall error rate stays at 7.08%. Signal Window locates that minute in a local JSON Lines export. Review the result in a browser or turn the same data into a Markdown incident handoff from a terminal.

**Oscar Andres Lobaton Salas** · Artificial Intelligence Practice · Service reliability

[Project presentation](docs/Signal_Window.pdf) · [Full browser screenshot](docs/result.png) · [Recorded example](docs/example-output.json)

## Try it in a minute

1. Extract the project and open **index.html** in a current desktop browser. Keep the files together. The included sample loads automatically without a server, install, network connection or API key.
2. At the default 10% limit and 10-request minimum, find the two checkout alerts. The worst minute is 09:12 UTC with nine failures in 30 requests and a p95 of 1,001 ms.
3. Set the limit to 20. Only 09:12 remains in alert. **Try sample** restores the original controls. **Open JSONL** accepts another log. **Export JSON** downloads the full result, including rejected line numbers.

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

Codex also implemented the terminal interface. The development brief called for the same rules in both interfaces, an explicit status for invalid input, and a handoff that omits raw request bodies. Four CLI tests cover Markdown, standard input, automation status and input limits. All 11 tests passed.

The following are summaries of the development prompts and how the results were checked.

| Request to the coding agent | Review decision |
| --- | --- |
| Build an offline reviewer that can open directly, with UTC buckets and a reproducible incident. | Use classic scripts, keep file handling separate from the pure aggregation function, and bundle the sample. |
| Make malformed input visible without losing valid requests. | Check invalid calendar dates by converting them back to UTC text. Retain original line numbers. |
| Compare nearest-rank p95 with a direct array lookup and test the exact threshold. | With values 1–20, using floor(0.95n) as an index returns 20. Rank 19 belongs at index 18. Use ceil(0.95n) − 1 and keep the 20-value regression test. |

Codex generated code, examples and tests during development. At runtime the calculations are deterministic. Reproduce the percentile comparison with `node demo.js`. The tests cover malformed records, dates, service separation, error boundaries, minimum volume, p95 and the sample incident. The browser check changed the limit from 10% to 20% and confirmed two alerts became one.

![Signal Window with two checkout alerts](docs/result.png)

