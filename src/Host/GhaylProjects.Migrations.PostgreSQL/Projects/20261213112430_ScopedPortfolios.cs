using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GhaylProjects.Migrations.PostgreSQL.Projects;

/// <inheritdoc />
public partial class ScopedPortfolios : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropPrimaryKey(
            name: "PK_Workspaces",
            schema: "projects",
            table: "Workspaces");

        migrationBuilder.AddColumn<Guid>(
            name: "UnitId",
            schema: "projects",
            table: "Workspaces",
            type: "uuid",
            nullable: false,
            defaultValue: Guid.Empty);

        migrationBuilder.AddPrimaryKey(
            name: "PK_Workspaces",
            schema: "projects",
            table: "Workspaces",
            columns: new[] { "TenantId", "UnitId" });

        migrationBuilder.CreateTable(
            name: "Changes",
            schema: "projects",
            columns: table => new
            {
                TenantId = table.Column<string>(type: "text", nullable: false),
                UnitId = table.Column<Guid>(type: "uuid", nullable: false),
                Operation = table.Column<Guid>(type: "uuid", nullable: false),
                Revision = table.Column<long>(type: "bigint", nullable: false),
                Actor = table.Column<string>(type: "text", nullable: false),
                Action = table.Column<string>(type: "text", nullable: false),
                Recorded = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                Fingerprint = table.Column<string>(type: "text", nullable: false),
                Previous = table.Column<string>(type: "jsonb", nullable: true),
                Result = table.Column<string>(type: "jsonb", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Changes", x => new { x.TenantId, x.UnitId, x.Operation });
            });

        migrationBuilder.CreateIndex(
            name: "IX_Changes_TenantId_UnitId_Revision",
            schema: "projects",
            table: "Changes",
            columns: new[] { "TenantId", "UnitId", "Revision" },
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // A downgrade cannot represent unit portfolios or retain their audit log.
        migrationBuilder.Sql("""
            DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM projects."Changes")
                    OR EXISTS (SELECT 1 FROM projects."Workspaces" WHERE "UnitId" <> '00000000-0000-0000-0000-000000000000')
                THEN RAISE EXCEPTION 'Restore the pre-upgrade backup to a separate database before downgrade';
                END IF;
            END $$;
            """);
        migrationBuilder.DropTable(
            name: "Changes",
            schema: "projects");

        migrationBuilder.DropPrimaryKey(
            name: "PK_Workspaces",
            schema: "projects",
            table: "Workspaces");

        migrationBuilder.DropColumn(
            name: "UnitId",
            schema: "projects",
            table: "Workspaces");

        migrationBuilder.AddPrimaryKey(
            name: "PK_Workspaces",
            schema: "projects",
            table: "Workspaces",
            column: "TenantId");
    }
}
