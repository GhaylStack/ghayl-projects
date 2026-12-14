# Known limitations

Each task accepts one prerequisite anywhere in its portfolio. Completion is final. Owner labels and member references grant no access. Each portfolio supports 100 initiatives, 300 projects, 1,500 tasks, 1,000 notes and 1,000 measurements.

## Access boundary

The default portfolio is visible to every Projects viewer in the tenant. Select an authorized unit before entering restricted work. Unit portfolios use separate grants and revisions.

Each portfolio shares one revision and a 4,000,000-character serialized limit. Two unrelated edits may conflict.

## Deployment decision

The browser tests use simulated HTTP responses. Verify real persistence, access denial, backups and recovery in your environment before handling operational records.

[Testing](testing.md) · [Roadmap](roadmap.md)

Calendars, daily workload, versioned simulations and nested portfolio totals are included in this review. One scenario can move several estimated tasks across working calendars without changing live dates. Groups share the workspace access boundary. Each workspace permits 100 calendars, 100 scenario versions and 100 groups. Forecasts support 366 inclusive days per task and 25,000 resource-day rows overall. See CLOSURE.md in the source archive for recovery steps.
