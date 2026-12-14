# Service incident handoff

240 valid requests • 17 server errors • 2 alert windows • 0 low-volume windows

Rule: at least 10% HTTP 5xx and at least 10 requests per service per UTC minute.

| UTC minute | Service | 5xx / requests | Rate | p95 |
|---|---|---:|---:|---:|
| 2026-12-13 09:12 | checkout | 9 / 30 | 30.00% | 1001 ms |
| 2026-12-13 09:11 | checkout | 5 / 30 | 16.67% | 829 ms |

Start with checkout at 2026-12-13 09:12 UTC. Compare its traces and deployment history with the adjacent minutes.

Skipped input lines: 13, 204.
