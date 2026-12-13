# Known limitations

Each task accepts one prerequisite within its project. Completion is final. Owner labels grant no access. Each tenant supports 100 initiatives, 300 projects, 1,500 tasks and 1,000 notes.

## Access boundary

The workspace is shared across the tenant. Grant these permissions only to people who may see all its records.

Each tenant shares one revision and a 4,000,000-character serialized limit. Two unrelated edits may conflict.

## Deployment decision

The browser tests use simulated HTTP responses. Verify real persistence, access denial, backups and recovery in your environment before handling operational records.

[Testing](testing.md) · [Roadmap](roadmap.md)
