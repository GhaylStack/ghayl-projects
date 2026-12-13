using GhaylProjects.Framework.Persistence;
using Microsoft.EntityFrameworkCore;

namespace GhaylProjects.Modules.Projects.Data;

public sealed class ProjectsDbInitializer(ProjectsDbContext db) : IDbInitializer
{
    public Task MigrateAsync(CancellationToken cancellationToken) => db.Database.MigrateAsync(cancellationToken);

    public Task SeedAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}
