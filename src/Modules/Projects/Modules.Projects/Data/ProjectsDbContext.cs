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

    internal DbSet<WorkspaceChange> Changes => Set<WorkspaceChange>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        ArgumentNullException.ThrowIfNull(modelBuilder);
        modelBuilder.HasDefaultSchema(Schema);
        var row = modelBuilder.Entity<WorkspaceRow>();
        row.ToTable("Workspaces");
        row.HasKey(x => new { x.TenantId, x.UnitId });
        row.Property(x => x.Payload).HasColumnType("jsonb");
        row.Property(x => x.Revision).IsConcurrencyToken();
        var audit = modelBuilder.Entity<WorkspaceChange>();
        audit.ToTable("Changes");
        audit.HasKey(x => new { x.TenantId, x.UnitId, x.Operation });
        audit.HasIndex(x => new { x.TenantId, x.UnitId, x.Revision }).IsUnique();
        audit.Property(x => x.Previous).HasColumnType("jsonb");
        audit.Property(x => x.Result).HasColumnType("jsonb");
        base.OnModelCreating(modelBuilder);
    }
}

internal sealed class WorkspaceRow
{
    public required string TenantId { get; init; }
    public Guid UnitId { get; init; }
    public required string Payload { get; set; }
    public long Revision { get; set; }
}

internal sealed class WorkspaceChange
{
    public required string TenantId { get; init; }
    public Guid UnitId { get; init; }
    public Guid Operation { get; init; }
    public long Revision { get; init; }
    public required string Actor { get; init; }
    public required string Action { get; init; }
    public DateTimeOffset Recorded { get; init; }
    public required string Fingerprint { get; init; }
    public string? Previous { get; init; }
    public required string Result { get; init; }
}
