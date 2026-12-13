using GhaylProjects.Modules.Projects.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace GhaylProjects.Migrations.PostgreSQL.Projects;

[DbContext(typeof(ProjectsDbContext))]
[Migration("20261213000100_InitialProjects")]
public sealed class InitialProjects : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        ArgumentNullException.ThrowIfNull(migrationBuilder);
        migrationBuilder.EnsureSchema(name: "projects");
        migrationBuilder.CreateTable(
            name: "Workspaces", schema: "projects",
            columns: table => new
            {
                TenantId = table.Column<string>(type: "text", nullable: false),
                Payload = table.Column<string>(type: "jsonb", nullable: false),
                Revision = table.Column<long>(type: "bigint", nullable: false)
            },
            constraints: table => table.PrimaryKey("PK_Workspaces", x => x.TenantId));
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        ArgumentNullException.ThrowIfNull(migrationBuilder);
        migrationBuilder.DropTable(name: "Workspaces", schema: "projects");
    }
}
