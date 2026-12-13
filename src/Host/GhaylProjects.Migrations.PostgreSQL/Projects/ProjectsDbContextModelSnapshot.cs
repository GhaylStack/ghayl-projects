using GhaylProjects.Modules.Projects.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;

namespace GhaylProjects.Migrations.PostgreSQL.Projects;

[DbContext(typeof(ProjectsDbContext))]
internal sealed class ProjectsDbContextModelSnapshot : ModelSnapshot
{
    protected override void BuildModel(ModelBuilder modelBuilder)
    {
        ArgumentNullException.ThrowIfNull(modelBuilder);
        modelBuilder.HasDefaultSchema("projects")
            .HasAnnotation("ProductVersion", "11.0.0")
            .HasAnnotation("Relational:MaxIdentifierLength", 63);
        NpgsqlModelBuilderExtensions.UseIdentityByDefaultColumns(modelBuilder);
        modelBuilder.Entity("GhaylProjects.Modules.Projects.Data.WorkspaceRow", entity =>
        {
            entity.Property<string>("TenantId").IsRequired().HasColumnType("text");
            entity.Property<string>("Payload").IsRequired().HasColumnType("jsonb");
            entity.Property<long>("Revision").IsConcurrencyToken().HasColumnType("bigint");
            entity.HasKey("TenantId");
            entity.ToTable("Workspaces", "projects");
        });
    }
}
