using Finbuckle.MultiTenant.Abstractions;
using GhaylProjects.Framework.Persistence.Context;
using GhaylProjects.Framework.Shared.Multitenancy;
using GhaylProjects.Framework.Shared.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;

namespace GhaylProjects.Modules.Projects.Data;

public sealed class ProjectsDbContext : BaseDbContext
{
    public const string Schema = "projects";

    public ProjectsDbContext(
        IMultiTenantContextAccessor<AppTenantInfo> multiTenantContextAccessor,
        DbContextOptions<ProjectsDbContext> options,
        IOptions<DatabaseOptions> settings,
        IHostEnvironment environment) : base(multiTenantContextAccessor, options, settings, environment) { }

    internal DbSet<WorkspaceRow> Workspaces => Set<WorkspaceRow>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        ArgumentNullException.ThrowIfNull(modelBuilder);
        modelBuilder.HasDefaultSchema(Schema);
        var row = modelBuilder.Entity<WorkspaceRow>();
        row.ToTable("Workspaces");
        row.HasKey(x => x.TenantId);
        row.Property(x => x.Payload).HasColumnType("jsonb");
        row.Property(x => x.Revision).IsConcurrencyToken();
        base.OnModelCreating(modelBuilder);
    }
}

internal sealed class WorkspaceRow
{
    public required string TenantId { get; init; }
    public required string Payload { get; set; }
    public long Revision { get; set; }
}
