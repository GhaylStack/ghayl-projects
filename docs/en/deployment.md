# Deployment

Rehearse an upgrade on disposable copies before considering a rollout. The [quick start](quickstart.md) runs a developer stack. The steps below describe separate database identities for a dedicated Projects installation.

## Prepare the database

Inspect `ProjectsDbContext`, `InitialProjects` and `ScopedPortfolios` in `src/Host/GhaylProjects.Migrations.PostgreSQL/Projects`. Freeze application writes, scheduled jobs and workers. Take a matched backup of the tenant catalog, affected tenant databases, private objects, metadata, keys and application binaries. Record checksums and role assignments separately. Keep secrets in protected deployment settings.

For Docker Compose, follow `deploy/docker/README.md` in the matching source archive. In the protected environment supply distinct `POSTGRES_MIGRATOR_PASSWORD` and `POSTGRES_APP_PASSWORD`, each 32–128 ASCII letters and digits and different from `POSTGRES_PASSWORD`. Keep the existing bootstrap password for an existing volume. Never pass it to the API.

On a fresh install leave `POSTGRES_ADOPT_LEGACY=false`. To upgrade a dedicated legacy instance owned by `ghaylprojects`, verify the backup and rehearse the ownership transfer first. Use `POSTGRES_ADOPT_LEGACY=true` only for the first approved transition. Restore it to `false` after successful adoption. On unexpected role membership or ownership, stop and review the existing roles. Do not remove the volume.

This policy assumes tenants share one database. Check existing tenant connection overrides. A separate tenant database requires its own prepared schema, restricted login and migration plan. Never store bootstrap or migration credentials in the tenant catalog.

## Start in this order

1. The Compose service `db-roles` uses the bootstrap identity `ghaylprojects` to provision roles on `ghaylprojects-db`. The supplied policy is specific to those names and a dedicated instance.
2. Run the full migrator as `projects_migrator`. Compose runs `apply --seed`. Set `HangfireOptions__SchemaManagedByMigrator=true` for **both** processes. A catalog-only or single-tenant run skips the initial Hangfire installation. Repeat the full apply and check for pending migrations before admitting users.
3. Run `db-grants` as `projects_migrator` after migration. This applies `grants.sql` with its included `verify.sql`. Require successful completion after each upgrade, including schema changes. Stop on verification failure.
4. Run the API as `projects_app` only. It must be able to save authorized work and enqueue background jobs without creating database objects or modifying migration history. Verify a new tenant, a processed job and a denied schema change on a disposable copy.

## Private Windows package

Verify the archive checksum, then compare extracted files with `BUNDLE.json`. Install ASP.NET Core Runtime 11. Read **Native PostgreSQL role setup** in `MIGRATOR.md` before running commands. Use PostgreSQL 18 psql from the matching source archive’s `deploy/docker` directory to bootstrap extensions on a new database and provision roles. The native script reads `ADOPT_LEGACY`. Keep it false except during an approved legacy transfer. Keep `DatabaseOptions__ConnectionString` separate for each process. In the extracted `DbMigrator` directory, with only its migration credentials configured, run the following commands.

```powershell
dotnet .\GhaylProjects.DbMigrator.dll apply --seed
dotnet .\GhaylProjects.DbMigrator.dll apply
dotnet .\GhaylProjects.DbMigrator.dll list-pending
```

Check each exit code before continuing. Apply and verify the grants before starting the API. In a separate restricted environment, from `Api`, run `dotnet .\GhaylProjects.Api.dll`. The default Compose PostgreSQL endpoint is internal to the container network. For native processes, use a secured reachable database endpoint with the same role policy. Never expose PostgreSQL publicly.

Configure trusted HTTPS origins and each portal's `config.json`. Check `/health/live` and `/health/ready`, sign in and test these permissions.

`Permissions.Projects.Workspace.View` · `Permissions.Projects.Workspace.Manage` · `Permissions.Projects.Workspace.Update`

Make plan approval depend on a survey. Reject the reverse link, complete the survey and check that approval becomes available.

## Existing portfolios and recovery

Migration `20261213112430_ScopedPortfolios` replaces the tenant key with (TenantId, UnitId). Keep writes paused for the key rebuild. Existing rows preserve their data and revision in shared scope. Include the Changes table with its unique scope and revision index in the backup and access checks.

Follow `docs/OFFHOST-RECOVERY.md` in the source archive. Use separate protected PostgreSQL service definitions. Verify that `projects_recovery` resolves to an empty `ghaylprojects-db` on the isolated destination. Use an authorized backup account at source and the migration owner at destination. Execute each command on its respective host, transferring the verified dump through an approved encrypted channel.

Before restoring, confirm that the bootstrap owner installed the matching pg_trgm, pgcrypto and uuid-ossp extensions. The list retains application comments and excludes only comments on these bootstrap-owned extensions. Stop on mismatched versions. Use a new list filename for each rehearsal.

```sh
pg_dump --format=custom --no-owner --no-acl --file=projects.dump --dbname=service=projects_source
python scripts/projects-restore-list.py projects.dump projects.list
pg_restore --use-list=projects.list --exit-on-error --single-transaction --no-owner --no-acl --dbname=service=projects_recovery projects.dump
```

Restore matching private objects and keys and reapply grants. Before any startup writes, compare table hashes, sequences, object hashes, audit history and permissions. Then repeat migration and grants, test permitted and denied reads, replay and completion. Verify a new write and private file survive restart and the source remains unchanged. Only a separate physical host qualifies for independent recovery.

On failure, stop writes and preserve both copies. Downgrade refuses to discard audit or unit data. Restore the matching pre-upgrade binaries, data, objects and keys in isolation and reconcile subsequent writes before switching back.

If Aspire reports FailedToStart for PostgreSQL, Valkey or RustFS, inspect Docker build logs for APKINDEX errors. Repair network and certificate trust, then rebuild pinned stages with signatures, TLS and security updates enabled.
