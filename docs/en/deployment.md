# Deployment

Rehearse a database upgrade on disposable tenant copies before considering a rollout.

## Migration review

`ProjectsDbContext` · `InitialProjects` · `ScopedPortfolios` · `src/Host/GhaylProjects.Migrations.PostgreSQL/Projects`

Inspect the checked-in migration and model snapshot.

Back up the tenant catalog and every affected tenant database. Test a restore with matching application binaries. Keep secrets in the deployment secret store. Run the one-shot migrator with DDL privileges and the API with a separate restricted identity.

```sh
dotnet run --project src/Host/GhaylProjects.DbMigrator -c Release -- apply
```

## Verification and rollback

Run the migrator again and verify no pending migrations. Review role grants before testing.

`Permissions.Projects.Workspace.View` · `Permissions.Projects.Workspace.Manage` · `Permissions.Projects.Workspace.Update`

Make plan approval depend on a survey. Reject the reverse link, complete the survey and check that approval becomes available.

If verification fails, stop writes. Preserve current data, reconcile changes after the backup and restore the matching application and database versions. Compare tenant record counts and access checks before reopening.

## Upgrading an existing portfolio

Migration `20261213112430_ScopedPortfolios` replaces the tenant key with (TenantId, UnitId). Schedule a write pause for the key rebuild. Existing rows retain their data and revision in the shared scope. The Changes table records each new operation with an index unique by scope and revision. Keep it in backup and access policies.

Use a secured PostgreSQL service definition for each source and an empty recovery database. Keep dumps off the web server and outside source control.

```sh
pg_dump --format=custom --file=portfolio.dump --dbname=service=projects_source
pg_restore --exit-on-error --dbname=service=projects_recovery portfolio.dump
```

Compare portfolio revisions, per-tenant item counts, audit row counts and payload hashes. Retest denial, replay and completion on the isolated copy. Downgrade refuses to discard audit or unit data. Restore the pre-upgrade database alongside its matching application and reconcile later writes before switching back. Rehearse database and file-store recovery separately.

If Aspire reports FailedToStart for PostgreSQL, Valkey or RustFS, review Docker build logs for APKINDEX errors. Resolve build network and certificate trust, then rebuild the pinned stages. Keep package signatures, TLS and the security updates enabled.
