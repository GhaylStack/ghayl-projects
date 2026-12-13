# Deployment

Rehearse a database upgrade on disposable tenant copies before considering a rollout.

## Migration review

`ProjectsDbContext` · `InitialProjects` · `src/Host/GhaylProjects.Migrations.PostgreSQL/Projects`

Inspect the checked-in migration and model snapshot.

Back up the tenant catalog and every affected tenant database. Test a restore with matching application binaries. Keep secrets in the deployment secret store. Run the one-shot migrator with DDL privileges and the API with a separate restricted identity.

```sh
dotnet run --project src/Host/GhaylProjects.DbMigrator -c Release
```

## Verification and rollback

Run the migrator again and verify no pending migrations. Review role grants before testing.

`Permissions.Projects.Workspace.View` · `Permissions.Projects.Workspace.Manage` · `Permissions.Projects.Workspace.Update`

Make plan approval depend on a survey. Reject the reverse link, complete the survey and check that approval becomes available.

If verification fails, stop writes. Preserve current data, reconcile changes after the backup and restore the matching application and database versions. Compare tenant record counts and access checks before reopening.
