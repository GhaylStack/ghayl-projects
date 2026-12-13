using GhaylProjects.Framework.Persistence;
using Microsoft.EntityFrameworkCore;

namespace GhaylProjects.Modules.Projects.Data;

public sealed class ProjectsDbInitializer(ProjectsDbContext db) : IDbInitializer
{
    public async Task MigrateAsync(CancellationToken cancellationToken)
    {
        // Shared-database provisioning can check history as the runtime role without taking a DDL lock.
        if ((await db.Database.GetPendingMigrationsAsync(cancellationToken).ConfigureAwait(false)).Any())
        {
            await db.Database.MigrateAsync(cancellationToken).ConfigureAwait(false);
        }
    }

    public Task SeedAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}
