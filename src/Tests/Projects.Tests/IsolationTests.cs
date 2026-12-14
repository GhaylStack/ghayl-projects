using GhaylProjects.Modules.Identity.Contracts.Services;
using GhaylProjects.Modules.Organizations.Contracts;
using GhaylProjects.Framework.Core.Context;
using Finbuckle.MultiTenant.Abstractions;
using GhaylProjects.Framework.Shared.Multitenancy;
using GhaylProjects.Framework.Shared.Persistence;
using GhaylProjects.Modules.Projects.Data;
using GhaylProjects.Modules.Projects.Features.v1;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using NSubstitute;
using System.Text.Json;
using Xunit;

namespace Projects.Tests;

public sealed class IsolationTests
{
    [Fact]
    public async Task Forecast_limit_counts_distinct_resource_days_and_rejects_overflow_before_audit_or_persistence()
    {
        var ct = TestContext.Current.CancellationToken;
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync(ct);
        var tenant = new StaticMultiTenantContextAccessor<AppTenantInfo>(new AppTenantInfo("a", "a"));
        var options = new DbContextOptionsBuilder<ProjectsDbContext>().UseSqlite(connection).Options;
        await using var db = new ProjectsDbContext(tenant, options, Options.Create(new DatabaseOptions()), Substitute.For<IHostEnvironment>());
        await db.Database.EnsureCreatedAsync(ct);
        var user = Substitute.For<ICurrentUser>();
        user.IsAuthenticated().Returns(true);
        user.GetUserId().Returns(Guid.NewGuid());
        user.GetTenant().Returns("a");
        var service = new WorkspaceService(db, tenant, user, Substitute.For<IOrganizationParticipants>(), Substitute.For<IUserProfileService>());
        var plan = new Workspace();
        Assert.True(plan.Manage(new(0, "initiative", "Access", "Team"), "lead"));
        Assert.True(plan.Manage(new(0, "project", "Clinic", "Team", plan.Initiatives[0].Id), "lead"));
        Assert.True(plan.Manage(new(0, "calendar", "Staff", "Team", Weekdays: [0, 1, 2, 3, 4, 5, 6], HoursPerDay: 8), "lead"));
        var start = new DateOnly(2026, 1, 1);
        var add = new UpdateWorkspace(0, "item", plan.Projects[0].Id, "Work", "Team", start,
            ResourceId: plan.Calendars[0].Id, EstimateHours: 250);
        for (int i = 0; i < 100; i++)
            Assert.True(plan.Update(add with { Start = start.AddDays(i * 250), Due = start.AddDays(i * 250 + 249) }, "editor"));
        Assert.Equal(25_000, plan.BuildLoads()!.Length);
        db.Workspaces.Add(new WorkspaceRow { TenantId = "a", UnitId = Guid.Empty, Payload = JsonSerializer.Serialize(plan) });
        await db.SaveChangesAsync(ct);
        Task<IResult> Write(UpdateWorkspace command) => service.ApplyAsync(command.Revision,
            (state, actor) => state.Update(command, actor), null, "write", "item", Guid.NewGuid(), request: command, ct: ct);
        var overlap = await Write(add);
        Assert.Equal(200, Assert.IsAssignableFrom<IStatusCodeHttpResult>(overlap).StatusCode);
        var overflow = await Write(add with { Revision = 1, Due = start.AddDays(25_000) });
        Assert.Equal(422, Assert.IsAssignableFrom<IStatusCodeHttpResult>(overflow).StatusCode);
        var saved = await db.Workspaces.AsNoTracking().SingleAsync(ct);
        Assert.Equal(1L, saved.Revision);
        Assert.Equal(101, JsonSerializer.Deserialize<Workspace>(saved.Payload)!.Items.Count);
        Assert.Equal(1, await db.Changes.CountAsync(ct));
    }

    [Fact]
    public async Task Tenant_filters_and_revision_checks_prevent_lost_updates()
    {
        var ct = TestContext.Current.CancellationToken;
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync(ct);
        var options = new DbContextOptionsBuilder<ProjectsDbContext>().UseSqlite(connection).Options;
        var environment = Substitute.For<IHostEnvironment>();
        var settings = Options.Create(new DatabaseOptions());
        var tenant = new StaticMultiTenantContextAccessor<AppTenantInfo>(new AppTenantInfo("a", "a"));
        var other = new StaticMultiTenantContextAccessor<AppTenantInfo>(new AppTenantInfo("b", "b"));

        await using var first = new ProjectsDbContext(tenant, options, settings, environment);
        await first.Database.EnsureCreatedAsync(ct);
        var user = Substitute.For<ICurrentUser>();
        var units = Substitute.For<IOrganizationParticipants>();
        var profiles = Substitute.For<IUserProfileService>();
        var service = new WorkspaceService(first, tenant, user, units, profiles);
        var unauthorized = await service.ApplyAsync(0, (_, _) => true, null, "write", "edit", ct: ct);
        Assert.IsAssignableFrom<Microsoft.AspNetCore.Http.HttpResults.ForbidHttpResult>(unauthorized);
        user.IsAuthenticated().Returns(true);
        user.GetUserId().Returns(Guid.NewGuid());
        user.GetTenant().Returns("a");
        var missing = await service.ApplyAsync(0, (_, _) => true, null, "write", "edit", ct: ct);
        Assert.Equal(422, Assert.IsAssignableFrom<IStatusCodeHttpResult>(missing).StatusCode);
        Assert.False(await first.Changes.AnyAsync(ct));
        await service.ApplyAsync(0, (_, _) => true, null, "write", "edit", Guid.NewGuid(), ct: ct);
        Assert.Equal(1L, (await first.Workspaces.SingleAsync(ct)).Revision);

        await using var second = new ProjectsDbContext(other, options, settings, environment);
        Assert.False(await second.Workspaces.AnyAsync(ct));
        var wrong = new WorkspaceService(second, other, user, units, profiles);
        Assert.IsAssignableFrom<Microsoft.AspNetCore.Http.HttpResults.ForbidHttpResult>(await wrong.ReadAsync(null, ct));
        Assert.IsAssignableFrom<Microsoft.AspNetCore.Http.HttpResults.ForbidHttpResult>(
            await wrong.ApplyAsync(0, (_, _) => true, null, "write", "edit", ct: ct));
        Assert.False(await second.Workspaces.AnyAsync(ct));
        user.GetTenant().Returns("b");
        var stale = await wrong.ApplyAsync(1, (_, _) => true, null, "write", "edit", Guid.NewGuid(), ct: ct);
        Assert.Equal(409, Assert.IsAssignableFrom<IStatusCodeHttpResult>(stale).StatusCode);
        Assert.False(await second.Workspaces.AnyAsync(ct));

        user.GetTenant().Returns("a");
        await using var concurrent = new ProjectsDbContext(tenant, options, settings, environment);
        var old = await concurrent.Workspaces.SingleAsync(ct);
        var operation = Guid.NewGuid();
        await service.ApplyAsync(1, (_, _) => true, null, "write", "edit", operation, ct: ct);
        var retry = new WorkspaceService(concurrent, tenant, user, units, profiles);
        var replay = await retry.ApplyAsync(1, (_, _) => false, null, "write", "edit", operation, ct: ct);
        var value = Assert.IsAssignableFrom<IValueHttpResult>(replay).Value;
        Assert.Equal(2L, JsonSerializer.SerializeToElement(value, JsonSerializerOptions.Web).GetProperty("revision").GetInt64());
        Assert.Equal(2, await concurrent.Changes.CountAsync(ct));
        old.Revision++;
        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => concurrent.SaveChangesAsync(ct));
    }
}
