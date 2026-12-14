using GhaylProjects.Modules.Projects.Data;
using Microsoft.EntityFrameworkCore;
using Finbuckle.MultiTenant;
using Finbuckle.MultiTenant.Abstractions;
using GhaylProjects.Framework.Shared.Multitenancy;
using GhaylProjects.Modules.Identity.Domain;
using Integration.Tests.Infrastructure;
using Integration.Tests.Infrastructure.Extensions;
using Microsoft.AspNetCore.Identity;

using System.Text.Json;
using System.Security.Cryptography;

namespace Integration.Tests.Tests.Projects;

[Collection(GhaylCollectionDefinition.Name)]
public sealed class ProjectsWorkspaceHttpTests(GhaylWebApplicationFactory factory)
{
    private const string Prefix = "/api/v1/projects";
    private readonly GhaylWebApplicationFactory _factory = factory;
    private readonly AuthHelper _auth = new(factory);

    [Fact]
    public async Task Persisted_workspace_requires_grants_and_never_crosses_tenants()
    {
        using var anonymous = _factory.CreateClient();
        anonymous.DefaultRequestHeaders.Add("tenant", TestConstants.RootTenantId);
        var unauthorized = await anonymous.GetAsync(Prefix + "/workspace");
        unauthorized.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);

        using var admin = await _auth.CreateRootAdminClientAsync();
        var before = await admin.GetFromJsonAsync<JsonElement>(Prefix + "/workspace");
        long revision = before.GetProperty("revision").GetInt64();
        var code = Guid.NewGuid().ToString("N")[..8];
        var command = new { revision, action = "initiative", title = code, owner = "Planning", operation = Guid.NewGuid() };
        (await admin.PostAsJsonAsync(Prefix + "/manage", new { revision, command.action, command.title, command.owner }))
            .StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
        (await admin.PostAsJsonAsync(Prefix + "/manage", command with { operation = Guid.Empty }))
            .StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
        var create = await admin.PostAsJsonAsync(Prefix + "/manage", command);
        create.StatusCode.ShouldBe(HttpStatusCode.OK);
        var stale = await admin.PostAsJsonAsync(Prefix + "/manage", command with { operation = Guid.NewGuid() });
        stale.StatusCode.ShouldBe(HttpStatusCode.Conflict);

        using var viewer = await CreateUserClientWithPermissionsAsync("reader", "Permissions.Projects.Workspace.View");
        var persisted = await viewer.GetFromJsonAsync<JsonElement>(Prefix + "/workspace");
        persisted.GetProperty("revision").GetInt64().ShouldBe(revision + 1);
        var record = persisted.GetProperty("data").GetProperty("initiatives").EnumerateArray()
            .Single(x => x.GetProperty("title").GetString() == code);
        Guid id = record.GetProperty("id").GetGuid();
        var forbidden = await viewer.PostAsJsonAsync(Prefix + "/manage", command);
        forbidden.StatusCode.ShouldBe(HttpStatusCode.Forbidden);

        var tree = await CommitAsync(admin, Prefix + "/manage",
            command with { revision = revision + 1, action = "portfolio", operation = Guid.NewGuid() });
        var portfolio = tree.GetProperty("portfolios").EnumerateArray().Single(x =>
            x.GetProperty("title").GetString() == code).GetProperty("id").GetGuid();

        var tenant = $"iso-{code}";
        var email = $"admin-{code}@example.com";
        await CreateTenantAsync(admin, tenant, email);
        await TenantProvisioningWait.WaitForProvisioningAsync(admin, tenant);
        using var other = await CreateTenantAdminClientWithRetryAsync(email, TestConstants.DefaultPassword, tenant);
        var isolated = await other.GetFromJsonAsync<JsonElement>(Prefix + "/workspace");
        isolated.GetProperty("revision").GetInt64().ShouldBe(0L);
        isolated.GetProperty("data").GetProperty("initiatives").GetArrayLength().ShouldBe(0);
        isolated.GetProperty("data").GetProperty("rollups").GetArrayLength().ShouldBe(0);
        (await other.PostAsJsonAsync(Prefix + "/manage", new
        {
            revision = 0, action = "portfolio", parent = portfolio, title = "Nested", owner = "Lead", operation = Guid.NewGuid()
        })).StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
        var foreign = await other.PostAsJsonAsync(Prefix + "/manage",
            new { revision = 0, action = "project", parent = id, title = "Foreign", owner = "Test", operation = Guid.NewGuid() });
        foreign.StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
    }

    private static async Task<JsonElement> CommitAsync(HttpClient client, string url, object command)
    {
        using var response = await client.PostAsJsonAsync(url, command);
        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data");
    }

    [Fact]
    public async Task Schedule_preview_is_scoped_and_only_an_exact_current_batch_can_commit()
    {
        using var admin = await _auth.CreateRootAdminClientAsync();
        var unit = await OrganizationScenario.UnitAsync(admin, await OrganizationScenario.TypeAsync(admin));
        var manage = $"{Prefix}/manage?unit={unit}";
        var update = $"{Prefix}/update?unit={unit}";
        var preview = $"{Prefix}/reschedule-preview?unit={unit}";
        const string owner = "Team";
        var initial = await CommitAsync(admin, manage,
            new { revision = 0, action = "initiative", title = "Office", owner, operation = Guid.NewGuid() });
        var parent = initial.GetProperty("initiatives")[0].GetProperty("id").GetGuid();
        var project = await CommitAsync(admin, manage,
            new { revision = 1, action = "project", title = "Survey", parent, owner, operation = Guid.NewGuid() });
        var id = project.GetProperty("projects")[0].GetProperty("id").GetGuid();
        var calendar = await CommitAsync(admin, manage, new { revision = 2, action = "calendar", title = "Crew",
            owner, operation = Guid.NewGuid(), weekdays = new[] { 0, 1, 2, 3, 4 }, hoursPerDay = 8 });
        var resourceId = calendar.GetProperty("calendars")[0].GetProperty("id").GetGuid();
        var item = new { revision = 3, action = "item", id, title = "Visit", owner, due = "2026-12-17",
            resourceId, estimateHours = 2, operation = Guid.NewGuid() };
        await CommitAsync(admin, update, item);
        var tasks = (await CommitAsync(admin, update, item with { revision = 4, title = "Report", operation = Guid.NewGuid() }))
            .GetProperty("items");
        var anchor = tasks[0].GetProperty("id").GetGuid();
        await CommitAsync(admin, update, new { revision = 5, action = "link", operation = Guid.NewGuid(),
            id = tasks[1].GetProperty("id").GetGuid(), prerequisite = anchor });
        var request = new { revision = 6, id = anchor };
        using var viewer = await CreateUserClientWithPermissionsAsync("schedule-reader", "Permissions.Projects.Workspace.View");
        (await viewer.PostAsJsonAsync(preview, request)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        using var response = await admin.PostAsJsonAsync(preview, request);
        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        var moves = (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("moves");
        moves[0].GetProperty("due").GetString().ShouldBe("2026-12-20");
        var approval = new { request.revision, id = anchor, operation = Guid.NewGuid(), action = "reschedule", approvedMoves = moves };
        (await viewer.PostAsJsonAsync(update, approval)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await admin.PostAsJsonAsync(update, approval with { approvedMoves = JsonSerializer.SerializeToElement(Array.Empty<Guid>()) }))
            .StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
        var result = await CommitAsync(admin, update, approval);
        result.GetProperty("items")[1].GetProperty("due").GetString().ShouldBe("2026-12-20");
        JsonElement.DeepEquals(await CommitAsync(admin, update, approval), result).ShouldBeTrue();
        (await admin.PostAsJsonAsync(update, approval with { operation = Guid.NewGuid() })).StatusCode.ShouldBe(HttpStatusCode.Conflict);
        (await admin.PostAsJsonAsync(preview, request)).StatusCode.ShouldBe(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Original_manage_and_update_fingerprints_replay_without_accepting_changed_planning_fields()
    {
        using var admin = await _auth.CreateRootAdminClientAsync();
        var unit = await OrganizationScenario.UnitAsync(admin, await OrganizationScenario.TypeAsync(admin));
        var manage = $"{Prefix}/manage?unit={unit}";
        var update = $"{Prefix}/update?unit={unit}";
        var initiative = new { revision = 0, action = "initiative", title = "Clinic", owner = "Team", operation = Guid.NewGuid() };
        var initial = await CommitAsync(admin, manage, initiative);
        var parent = initial.GetProperty("initiatives")[0].GetProperty("id").GetGuid();
        var project = await CommitAsync(admin, manage,
            new { revision = 1, action = "project", parent, title = "Survey", owner = "Team", operation = Guid.NewGuid() });
        var id = project.GetProperty("projects")[0].GetProperty("id").GetGuid();
        var item = new { revision = 2, action = "item", id, title = "Visit", owner = "Team", due = "2026-12-13", operation = Guid.NewGuid() };
        var expected = await CommitAsync(admin, update, item);

        // Reproduce the ordered, PascalCase DTOs used to hash requests before planning fields existed.
        using var scope = _factory.Services.CreateScope();
        var services = scope.ServiceProvider;
        var tenantId = TestConstants.RootTenantId;
        var tenant = await services.GetRequiredService<IMultiTenantStore<AppTenantInfo>>().GetAsync(tenantId);
        services.GetRequiredService<IMultiTenantContextSetter>().MultiTenantContext = new MultiTenantContext<AppTenantInfo>(tenant);
        var db = services.GetRequiredService<ProjectsDbContext>();
        async Task VerifyLegacyHashAsync(Guid operation, object dto)
        {
            var hash = Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(dto)));
            (await db.Database.SqlQuery<string>($"""
                SELECT "Fingerprint" AS "Value" FROM projects."Changes"
                WHERE "TenantId" = {tenantId} AND "UnitId" = {unit} AND "Operation" = {operation}
                """).SingleAsync()).ShouldBe(hash);
        }
        await VerifyLegacyHashAsync(initiative.operation, new
        {
            Revision = 0, Action = "initiative", Title = "Clinic", Owner = "Team", Parent = (Guid?)null,
            Next = (string?)null, Baseline = (decimal?)null, Current = (decimal?)null, Target = (decimal?)null,
            Observed = (DateOnly?)null, Objective = (string?)null, RiskOwner = (string?)null, Review = (DateOnly?)null,
            Member = (Guid?)null, Operation = initiative.operation
        });
        await VerifyLegacyHashAsync(item.operation, new
        {
            Revision = 2, Action = "item", Id = id, Title = "Visit", Owner = "Team", Due = "2026-12-13",
            Prerequisite = (Guid?)null, Milestone = false, Phase = (string?)null, Start = (DateOnly?)null,
            Member = (Guid?)null, Operation = item.operation
        });
        JsonElement.DeepEquals(await CommitAsync(admin, manage, initiative), expected).ShouldBeTrue();
        JsonElement.DeepEquals(await CommitAsync(admin, update, item), expected).ShouldBeTrue();
        (await admin.PostAsJsonAsync(update, new { item.revision, item.action, item.id, item.title, item.owner,
            item.due, item.operation, estimateHours = 4 })).StatusCode.ShouldBe(HttpStatusCode.Conflict);
        var state = await admin.GetFromJsonAsync<JsonElement>($"{Prefix}/workspace?unit={unit}");
        state.GetProperty("revision").GetInt64().ShouldBe(3L);
    }

    [Fact]
    public async Task Unit_planning_projects_load_without_moving_committed_work_and_rechecks_access_on_replay()
    {
        using var admin = await _auth.CreateRootAdminClientAsync();
        var type = await OrganizationScenario.TypeAsync(admin);
        var unit = await OrganizationScenario.UnitAsync(admin, type);
        var sibling = await OrganizationScenario.UnitAsync(admin, type);
        const string view = "Permissions.Projects.Workspace.View";
        const string manage = "Permissions.Projects.Workspace.Manage";
        var (userId, email) = await new OrganizationScenario(_factory).CreateUserAsync(admin, view, manage);
        var validFromUtc = DateTimeOffset.UtcNow.AddMinutes(-1);
        var membership = await OrganizationScenario.PostIdAsync(admin, $"units/{unit}/memberships", new { id = unit, userId, validFromUtc });
        await OrganizationScenario.PostIdAsync(admin, $"units/{unit}/grants", new { id = unit, userId, permission = view, validFromUtc });
        using var lead = await _auth.CreateAuthenticatedClientAsync(email, TestConstants.DefaultPassword);
        var read = $"{Prefix}/workspace?unit={unit}";
        var write = $"{Prefix}/manage?unit={unit}";
        var update = $"{Prefix}/update?unit={unit}";
        const string owner = "Planning";
        var calendar = new
        {
            revision = 0, operation = Guid.NewGuid(), action = "calendar", owner, title = "Muscat",
            weekdays = new[] { 0, 1, 2, 3, 4 }, hoursPerDay = 8, daysOff = new[] { "2026-12-14" }
        };
        (await lead.PostAsJsonAsync(write, calendar)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        await OrganizationScenario.PostIdAsync(admin, $"units/{unit}/grants", new { id = unit, userId, permission = manage, validFromUtc });
        var resources = await CommitAsync(lead, write, calendar);
        var resourceId = resources.GetProperty("calendars")[0].GetProperty("id").GetGuid();
        var portfolio = new { revision = 1, operation = Guid.NewGuid(), action = "portfolio", title = "Region", owner };
        var root = (await CommitAsync(lead, write, portfolio)).GetProperty("portfolios")[0].GetProperty("id").GetGuid();
        var nested = await CommitAsync(lead, write, new { revision = 2, operation = Guid.NewGuid(), action = "portfolio", title = "District", owner, parent = root });
        var child = nested.GetProperty("portfolios")[1].GetProperty("id").GetGuid();
        (await lead.PostAsJsonAsync(write, new { revision = 3, operation = Guid.NewGuid(), action = "movePortfolio",
            id = root, parent = child, portfolio.title, owner })).StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
        var initiative = await CommitAsync(lead, write, new { revision = 3, operation = Guid.NewGuid(), action = "initiative", title = "الوصول", owner, parent = child });
        var parent = initiative.GetProperty("initiatives")[0].GetProperty("id").GetGuid();
        var project = await CommitAsync(lead, write, new { revision = 4, operation = Guid.NewGuid(), action = "project", title = "Clinic", owner, parent });
        var id = project.GetProperty("projects")[0].GetProperty("id").GetGuid();
        var task = new
        {
            revision = 5, operation = Guid.NewGuid(), action = "item", id, title = "Survey", owner,
            resourceId, estimateHours = 12, start = "2026-12-11", due = "2026-12-15"
        };
        (await admin.PostAsJsonAsync(update, task with { start = "2026-12-14", due = "2026-12-14" }))
            .StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
        await CommitAsync(admin, update, task);
        var committed = await CommitAsync(admin, update, task with
        {
            revision = 6, operation = Guid.NewGuid(), title = "Permit", estimateHours = 4, start = "2026-12-15"
        });
        // Fri/Sat and the Monday exception leave only Sunday and Tuesday for the 12-hour survey.
        var loads = committed.GetProperty("loads");
        loads.GetArrayLength().ShouldBe(2);
        loads[0].GetProperty("date").GetString().ShouldBe("2026-12-13");
        loads[0].GetProperty("hours").GetDecimal().ShouldBe(6m);
        loads[1].GetProperty("date").GetString().ShouldBe("2026-12-15");
        loads[1].GetProperty("hours").GetDecimal().ShouldBe(10m);
        loads[1].GetProperty("capacity").GetDecimal().ShouldBe(8m);
        loads[1].GetProperty("overloaded").GetBoolean().ShouldBeTrue();
        var survey = committed.GetProperty("items")[0].GetProperty("id").GetGuid();
        var scenario = new
        {
            revision = 7, operation = Guid.NewGuid(), action = "scenario", title = "Alternative", owner,
            id = survey, start = "2026-12-16", due = "2026-12-17", version = 1
        };
        var simulated = await CommitAsync(lead, write, scenario);
        var first = simulated.GetProperty("scenarios")[0];
        first.GetProperty("baseRevision").GetInt64().ShouldBe(7L);
        first.GetProperty("actor").GetGuid().ShouldBe(userId);
        first.GetProperty("originalDue").GetString().ShouldBe(task.due);
        first.GetProperty("loads").EnumerateArray().Count(x => x.GetProperty("hours").GetDecimal() == 6m).ShouldBe(2);
        first.GetProperty("loads").EnumerateArray().Any(x => x.GetProperty("overloaded").GetBoolean()).ShouldBeFalse();
        (await lead.PostAsJsonAsync(write, scenario with { due = "2026-12-16" })).StatusCode.ShouldBe(HttpStatusCode.Conflict);
        (await lead.PostAsJsonAsync(write, scenario with { operation = Guid.NewGuid(), revision = 8 }))
            .StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
        var next = scenario with { revision = 8, operation = Guid.NewGuid(), version = 2, due = "2026-12-16" };
        var race = await Task.WhenAll(lead.PostAsJsonAsync(write, next),
            lead.PostAsJsonAsync(write, next with { operation = Guid.NewGuid() }));
        race.Count(r => r.StatusCode == HttpStatusCode.Conflict).ShouldBe(1);
        race.Count(r => r.StatusCode == HttpStatusCode.OK).ShouldBe(1);
        foreach (var result in race) result.Dispose();
        var replay = await CommitAsync(lead, write, scenario);
        var versions = replay.GetProperty("scenarios");
        versions.GetArrayLength().ShouldBe(2);
        JsonElement.DeepEquals(first, versions[0]).ShouldBeTrue();
        versions[1].GetProperty("version").GetInt32().ShouldBe(2);
        versions[1].GetProperty("loads").EnumerateArray().Any(x => x.GetProperty("overloaded").GetBoolean()).ShouldBeTrue();
        foreach (var field in new[] { "initiatives", "portfolios", "projects", "items", "loads", "rollups" })
            JsonElement.DeepEquals(replay.GetProperty(field), committed.GetProperty(field)).ShouldBeTrue(field);

        var permit = committed.GetProperty("items")[1].GetProperty("id").GetGuid();
        var move = new { id = survey, start = "2026-12-16", due = "2026-12-17" };
        var batch = new { revision = 9, operation = Guid.NewGuid(), action = "scenario", title = "Batch", owner,
            version = 1, moves = new[] { move, move with { id = permit, due = "2026-12-16" } } };
        (await lead.PostAsJsonAsync(write, batch with { moves = new[] { move, move } }))
            .StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
        var changed = await CommitAsync(lead, write, batch);
        var confirmation = await CommitAsync(lead, write, batch);
        JsonElement.DeepEquals(changed, confirmation).ShouldBeTrue();
        versions = changed.GetProperty("scenarios");
        versions.GetArrayLength().ShouldBe(3);
        versions[2].GetProperty("moves").GetArrayLength().ShouldBe(2);
        versions[2].GetProperty("loads").EnumerateArray().Single(l => l.GetProperty("date").GetString() == "2026-12-16")
            .GetProperty("hours").GetDecimal().ShouldBe(10m);
        foreach (var key in new[] { "items", "loads", "rollups" })
            JsonElement.DeepEquals(changed.GetProperty(key), committed.GetProperty(key)).ShouldBeTrue(key);

        var siblingData = (await admin.GetFromJsonAsync<JsonElement>($"{Prefix}/workspace?unit={sibling}")).GetProperty("data");
        foreach (var field in new[] { "calendars", "loads", "scenarios", "portfolios", "rollups" })
            siblingData.GetProperty(field).GetArrayLength().ShouldBe(0);
        (await admin.PostAsync($"/api/v1/organizations/units/{unit}/memberships/{membership}/end", null)).EnsureSuccessStatusCode();
        (await lead.GetAsync(read)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await lead.PostAsJsonAsync(write, scenario)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        var done = await CommitAsync(admin, update, new { revision = 10, operation = Guid.NewGuid(), action = "complete", id = survey });
        done.GetProperty("loads").GetArrayLength().ShouldBe(1);
        done.GetProperty("loads")[0].GetProperty("hours").GetDecimal().ShouldBe(4m);
        JsonElement.DeepEquals(done.GetProperty("scenarios"), versions).ShouldBeTrue();
        var rollups = done.GetProperty("rollups");
        rollups.GetArrayLength().ShouldBe(2);
        foreach (var node in new[] { child, root })
        {
            var row = rollups.EnumerateArray().Single(x => x.GetProperty("portfolioId").GetGuid() == node);
            row.GetProperty("projects").GetInt32().ShouldBe(1);
            row.GetProperty("done").GetInt32().ShouldBe(1);
            row.GetProperty("total").GetInt32().ShouldBe(2);
            row.GetProperty("estimateHours").GetDecimal().ShouldBe(16m);
        }
    }

    [Fact]
    public async Task Unit_grants_replay_and_parallel_edits_are_scoped()
    {
        using var admin = await _auth.CreateRootAdminClientAsync();
        var unit = await OrganizationScenario.UnitAsync(admin, await OrganizationScenario.TypeAsync(admin));
        var scenario = new OrganizationScenario(_factory);
        const string view = "Permissions.Projects.Workspace.View";
        var (userId, email) = await scenario.CreateUserAsync(admin, view, "Permissions.Projects.Workspace.Update");
        using var editor = await _auth.CreateAuthenticatedClientAsync(email, TestConstants.DefaultPassword);
        var read = $"{Prefix}/workspace?unit={unit}";
        var manage = $"{Prefix}/manage?unit={unit}";
        var update = $"{Prefix}/update?unit={unit}";
        (await editor.GetAsync(read)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        var grant = await OrganizationScenario.PostIdAsync(admin, $"units/{unit}/grants",
            new { id = unit, userId, permission = view, validFromUtc = DateTimeOffset.UtcNow.AddMinutes(-1) });
        (await editor.GetAsync(read)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        await OrganizationScenario.PostIdAsync(admin, $"units/{unit}/memberships",
            new { id = unit, userId, validFromUtc = DateTimeOffset.UtcNow.AddMinutes(-1) });
        var command = new { revision = 0, action = "initiative", title = "الوصول", owner = "Team", operation = Guid.NewGuid() };
        var retries = await Task.WhenAll(admin.PostAsJsonAsync(manage, command), admin.PostAsJsonAsync(manage, command));
        foreach (var retry in retries)
        {
            retry.EnsureSuccessStatusCode();
            var committed = await retry.Content.ReadFromJsonAsync<JsonElement>();
            committed.GetProperty("revision").GetInt64().ShouldBe(1L);
            committed.GetProperty("data").GetProperty("initiatives").GetArrayLength().ShouldBe(1);
            retry.Dispose();
        }
        (await admin.PostAsJsonAsync(manage, command with { title = "Changed" })).StatusCode.ShouldBe(HttpStatusCode.Conflict);
        (await editor.PostAsJsonAsync(manage, command)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await editor.PostAsJsonAsync(update, new { revision = 1, action = "complete", id = Guid.NewGuid() }))
            .StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        var snapshot = await editor.GetFromJsonAsync<JsonElement>(read);
        snapshot.GetProperty("revision").GetInt64().ShouldBe(1L);
        var goal = snapshot.GetProperty("data").GetProperty("initiatives")[0].GetProperty("id").GetGuid();
        var project = new { revision = 1, action = "project", title = "Clinic", owner = "Team", parent = goal, operation = Guid.NewGuid() };
        (await admin.PostAsJsonAsync(manage, new { project.revision, project.action, project.title, project.owner,
            project.parent, project.operation, member = Guid.NewGuid() })).StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
        var race = await Task.WhenAll(admin.PostAsJsonAsync(manage, project), admin.PostAsJsonAsync(manage, project with { operation = Guid.NewGuid() }));
        race.Count(r => r.StatusCode == HttpStatusCode.OK).ShouldBe(1);
        race.Count(r => r.StatusCode == HttpStatusCode.Conflict).ShouldBe(1);
        var state = await admin.GetFromJsonAsync<JsonElement>(read);
        var id = state.GetProperty("data").GetProperty("projects")[0].GetProperty("id").GetGuid();
        foreach (var title in new[] { "Survey", "Approval" })
        {
            var revision = state.GetProperty("revision").GetInt64();
            var result = await admin.PostAsJsonAsync(update, new { revision, operation = Guid.NewGuid(), action = "item", id, title, owner = "Alex", due = "2026-12-13" });
            result.EnsureSuccessStatusCode();
            state = await result.Content.ReadFromJsonAsync<JsonElement>();
        }
        var items = state.GetProperty("data").GetProperty("items");
        var a = items[0].GetProperty("id").GetGuid();
        var b = items[1].GetProperty("id").GetGuid();
        (await admin.PostAsJsonAsync(update, new { revision = 4, action = "start", id = a }))
            .StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
        (await admin.PostAsJsonAsync(update, new { revision = 4, operation = Guid.NewGuid(), action = "link", id = b, prerequisite = a })).EnsureSuccessStatusCode();
        (await admin.PostAsJsonAsync(update, new { revision = 5, operation = Guid.NewGuid(), action = "link", id = a, prerequisite = b }))
            .StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
        (await admin.PostAsJsonAsync(update, new { revision = 5, operation = Guid.NewGuid(), action = "complete", id = b }))
            .StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
        (await admin.PostAsJsonAsync(update, new { revision = 5, operation = Guid.NewGuid(), action = "complete", id = a })).EnsureSuccessStatusCode();
        (await admin.PostAsJsonAsync(update, new { revision = 6, operation = Guid.NewGuid(), action = "complete", id = b })).EnsureSuccessStatusCode();
        using var outsider = await CreateUserClientWithPermissionsAsync("lead", view, "Permissions.Projects.Workspace.Manage");
        (await outsider.GetAsync(read)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await outsider.PostAsJsonAsync(manage, command)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        using var viewer = await CreateUserClientWithPermissionsAsync("observer", view);
        (await viewer.PostAsJsonAsync(Prefix + "/update", new { revision = 0, action = "complete", id = b, operation = Guid.NewGuid() }))
            .StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        using var replay = await admin.PostAsJsonAsync(manage, command);
        replay.EnsureSuccessStatusCode();
        var latest = await replay.Content.ReadFromJsonAsync<JsonElement>();
        latest.GetProperty("revision").GetInt64().ShouldBe(7L);
        latest.GetProperty("data").GetProperty("items")[1].GetProperty("done").GetBoolean().ShouldBeTrue();
        (await admin.PostAsync($"/api/v1/organizations/units/{unit}/grants/{grant}/revoke", null)).EnsureSuccessStatusCode();
        (await editor.GetAsync(read)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Ending_child_membership_removes_inherited_project_access_but_keeps_sibling_access()
    {
        using var admin = await _auth.CreateRootAdminClientAsync();
        var type = await OrganizationScenario.TypeAsync(admin);
        var parent = await OrganizationScenario.UnitAsync(admin, type);
        var child = await OrganizationScenario.UnitAsync(admin, type, parent);
        var sibling = await OrganizationScenario.UnitAsync(admin, type, parent);
        const string view = "Permissions.Projects.Workspace.View";
        const string update = "Permissions.Projects.Workspace.Update";
        var (userId, email) = await new OrganizationScenario(_factory).CreateUserAsync(admin, view, update);
        using var editor = await _auth.CreateAuthenticatedClientAsync(email, TestConstants.DefaultPassword);
        var validFromUtc = DateTimeOffset.UtcNow.AddMinutes(-1);
        foreach (var permission in new[] { view, update })
            await OrganizationScenario.PostIdAsync(admin, $"units/{parent}/grants",
                new { id = parent, userId, permission, includeDescendants = true, validFromUtc });
        var member = await OrganizationScenario.PostIdAsync(admin, $"units/{child}/memberships",
            new { id = child, userId, validFromUtc });
        await OrganizationScenario.PostIdAsync(admin, $"units/{sibling}/memberships",
            new { id = sibling, userId, validFromUtc });
        var read = $"{Prefix}/workspace?unit={child}";
        (await editor.GetAsync(read)).EnsureSuccessStatusCode();
        (await editor.GetAsync($"{Prefix}/workspace?unit={parent}")).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await admin.PostAsync($"/api/v1/organizations/units/{child}/memberships/{member}/end", null)).EnsureSuccessStatusCode();
        (await editor.GetAsync(read)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await editor.PostAsJsonAsync($"{Prefix}/update?unit={child}",
            new { revision = 0, action = "complete", id = Guid.NewGuid() })).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await editor.GetAsync($"{Prefix}/workspace?unit={sibling}")).EnsureSuccessStatusCode();
        var units = await editor.GetFromJsonAsync<JsonElement>($"{Prefix}/units");
        units.EnumerateArray().Select(x => x.GetProperty("id").GetGuid()).Single().ShouldBe(sibling);
        (await admin.GetAsync(read)).EnsureSuccessStatusCode();
    }

    [Fact]
    public async Task Queued_edit_rechecks_scope_after_revocation_and_creates_no_audit_row()
    {
        using var admin = await _auth.CreateRootAdminClientAsync();
        var unit = await OrganizationScenario.UnitAsync(admin, await OrganizationScenario.TypeAsync(admin));
        const string view = "Permissions.Projects.Workspace.View";
        const string manage = "Permissions.Projects.Workspace.Manage";
        var (userId, email) = await new OrganizationScenario(_factory).CreateUserAsync(admin, view, manage);
        var validFromUtc = DateTimeOffset.UtcNow.AddMinutes(-1);
        await OrganizationScenario.PostIdAsync(admin, $"units/{unit}/memberships", new { id = unit, userId, validFromUtc });
        var grant = await OrganizationScenario.PostIdAsync(admin, $"units/{unit}/grants",
            new { id = unit, userId, permission = view, validFromUtc });
        await OrganizationScenario.PostIdAsync(admin, $"units/{unit}/grants",
            new { id = unit, userId, permission = manage, validFromUtc });
        using var lead = await _auth.CreateAuthenticatedClientAsync(email, TestConstants.DefaultPassword);
        var read = $"{Prefix}/workspace?unit={unit}";
        var write = $"{Prefix}/manage?unit={unit}";
        var initial = new { operation = Guid.NewGuid(), revision = 0, action = "initiative", title = "Clinic", owner = "Lead", member = userId };
        (await lead.PostAsJsonAsync(write, initial)).EnsureSuccessStatusCode();
        var queued = initial with { operation = Guid.NewGuid(), revision = 1, title = "Queued" };

        using var scope = _factory.Services.CreateScope();
        var services = scope.ServiceProvider;
        var tenantId = TestConstants.RootTenantId;
        var tenant = await services.GetRequiredService<IMultiTenantStore<AppTenantInfo>>().GetAsync(tenantId);
        services.GetRequiredService<IMultiTenantContextSetter>().MultiTenantContext = new MultiTenantContext<AppTenantInfo>(tenant);
        var db = services.GetRequiredService<ProjectsDbContext>();
        await using var blocker = await db.Database.BeginTransactionAsync();
        await db.Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock(hashtextextended({tenantId}, 4104))");
        await VerifyQueuedEditAsync(admin, lead, db, unit, grant, write, queued);
        (await lead.GetAsync(read)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await lead.PostAsJsonAsync(write, initial)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        var current = await admin.GetFromJsonAsync<JsonElement>(read);
        current.GetProperty("revision").GetInt64().ShouldBe(1L);
        current.GetProperty("data").GetProperty("initiatives").GetArrayLength().ShouldBe(1);
        (await db.Database.SqlQuery<int>($"""
            SELECT COUNT(*)::int AS "Value" FROM projects."Changes"
            WHERE "TenantId" = {tenantId} AND "UnitId" = {unit}
            """).SingleAsync()).ShouldBe(1);
    }

    private static async Task VerifyQueuedEditAsync(HttpClient admin, HttpClient lead, ProjectsDbContext db,
        Guid unit, Guid grant, string write, object queued)
    {
        var revoke = admin.PostAsync($"/api/v1/organizations/units/{unit}/grants/{grant}/revoke", null);
        Task<HttpResponseMessage>? pending = null;
        try
        {
            await WaitForWritersAsync(db, 1);
            pending = lead.PostAsJsonAsync(write, queued);
            await WaitForWritersAsync(db, 2);
        }
        finally
        {
            await db.Database.CommitTransactionAsync();
            using var revoked = await revoke;
            using var result = pending is null ? null : await pending;
            revoked.EnsureSuccessStatusCode();
            result?.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        }
    }

    private static async Task WaitForWritersAsync(ProjectsDbContext db, int expected)
    {
        using var limit = new CancellationTokenSource(TimeSpan.FromSeconds(15));
        while (true)
        {
            var waiting = await db.Database.SqlQueryRaw<int>("""
                SELECT COUNT(*)::int AS "Value" FROM pg_locks held JOIN pg_locks waiter
                    USING (locktype, database, classid, objid, objsubid)
                WHERE held.pid = pg_backend_pid() AND held.locktype = 'advisory'
                    AND held.granted AND NOT waiter.granted
                """).SingleAsync(limit.Token);
            if (waiting >= expected) return;
            await Task.Delay(25, limit.Token);
        }
    }

    [Fact]
    public async Task Inactive_identity_with_current_membership_cannot_receive_new_work()
    {
        using var admin = await _auth.CreateRootAdminClientAsync();
        var unit = await OrganizationScenario.UnitAsync(admin, await OrganizationScenario.TypeAsync(admin));
        var (userId, _) = await new OrganizationScenario(_factory).CreateUserAsync(admin);
        await OrganizationScenario.PostIdAsync(admin, $"units/{unit}/memberships",
            new { id = unit, userId, validFromUtc = DateTimeOffset.UtcNow.AddMinutes(-1) });
        var write = $"{Prefix}/manage?unit={unit}";
        var command = new { revision = 0, operation = Guid.NewGuid(), action = "initiative", title = "Clinic", owner = "Team", member = userId };
        using var created = await admin.PostAsJsonAsync(write, command);
        created.EnsureSuccessStatusCode();
        var state = await created.Content.ReadFromJsonAsync<JsonElement>();
        var parent = state.GetProperty("data").GetProperty("initiatives")[0].GetProperty("id").GetGuid();
        using var disabled = await admin.PatchAsJsonAsync($"{TestConstants.IdentityBasePath}/users/{userId}", new { isActive = false });
        disabled.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        var project = new { revision = 1, operation = Guid.NewGuid(), action = "project", title = "Access", owner = "Crew", member = userId, parent };
        (await admin.PostAsJsonAsync(write, project)).StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
        var current = await admin.GetFromJsonAsync<JsonElement>($"{Prefix}/workspace?unit={unit}");
        current.GetProperty("revision").GetInt64().ShouldBe(1L);
        current.GetProperty("data").GetProperty("projects").GetArrayLength().ShouldBe(0);
    }

    private async Task<HttpClient> CreateUserClientWithPermissionsAsync(string handlePrefix, params string[] permissions)
    {
        using var adminClient = await _auth.CreateRootAdminClientAsync();
        var uniqueId = Guid.NewGuid().ToString("N")[..8];

        var role = await CreateRoleAsync(adminClient, $"ProjectsRole-{uniqueId}");
        await SetRolePermissionsAsync(adminClient, role.Id, permissions);

        var (email, password, userId) = await CreateActiveUserAsync($"{handlePrefix}-{uniqueId}");
        await AssignRoleAsync(adminClient, userId, role.Name);

        return await _auth.CreateAuthenticatedClientAsync(email, password);
    }

    private static async Task<RoleDto> CreateRoleAsync(HttpClient adminClient, string name)
    {
        var response = await adminClient.PostAsJsonAsync($"{TestConstants.IdentityBasePath}/roles", new
        {
            id = string.Empty,
            name,
            description = "Projects workspace viewer"
        });
        return await response.DeserializeAsync<RoleDto>();
    }

    private static async Task SetRolePermissionsAsync(HttpClient adminClient, string roleId, string[] permissions)
    {
        var response = await adminClient.PutAsJsonAsync(
            $"{TestConstants.IdentityBasePath}/{roleId}/permissions", new
            {
                roleId,
                permissions
            });
        response.StatusCode.ShouldBe(HttpStatusCode.OK,
            $"Set role permissions failed: {await response.Content.ReadAsStringAsync()}");
    }

    private static async Task AssignRoleAsync(HttpClient adminClient, string userId, string roleName)
    {
        var response = await adminClient.PostAsJsonAsync(
            $"{TestConstants.IdentityBasePath}/users/{userId}/roles", new
            {
                userId,
                userRoles = new[]
                {
                    new { roleName, enabled = true }
                }
            });
        response.StatusCode.ShouldBe(HttpStatusCode.OK,
            $"Assign role failed: {await response.Content.ReadAsStringAsync()}");
    }

    /// <summary>
    /// Seeds a confirmed + active user directly via UserManager. The Finbuckle tenant context is
    /// set INLINE because it is AsyncLocal; an awaited helper would lose it.
    /// </summary>
    private async Task<(string Email, string Password, string UserId)> CreateActiveUserAsync(string handle)
    {
        const string password = TestConstants.DefaultPassword;
        var email = $"{handle}@example.com";

        using var scope = _factory.Services.CreateScope();

        var tenant = await scope.ServiceProvider
            .GetRequiredService<IMultiTenantStore<AppTenantInfo>>()
            .GetAsync(TestConstants.RootTenantId);
        scope.ServiceProvider.GetRequiredService<IMultiTenantContextSetter>()
            .MultiTenantContext = new MultiTenantContext<AppTenantInfo>(tenant);

        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<GhaylUser>>();
        var user = new GhaylUser
        {
            FirstName = "Projects",
            LastName = "Probe",
            Email = email,
            UserName = handle,
            EmailConfirmed = true,
            IsActive = true,
        };

        var result = await userManager.CreateAsync(user, password);
        result.Succeeded.ShouldBeTrue(
            $"Seeding active user failed: {string.Join(", ", result.Errors.Select(e => e.Description))}");

        return (email, password, user.Id);
    }

    private async Task<HttpClient> CreateTenantAdminClientWithRetryAsync(
        string email, string password, string tenant, int maxRetries = 30)
    {
        for (int i = 0; i < maxRetries; i++)
        {
            try
            {
                return await _auth.CreateAuthenticatedClientAsync(email, password, tenant);
            }
            catch (HttpRequestException) when (i < maxRetries - 1)
            {
                await Task.Delay(1000);
            }
        }

        return await _auth.CreateAuthenticatedClientAsync(email, password, tenant);
    }

    private static async Task CreateTenantAsync(HttpClient rootClient, string tenantId, string adminEmail)
    {
        var response = await rootClient.PostAsJsonAsync(TestConstants.TenantsBasePath, new
        {
            id = tenantId,
            name = $"Tenant {tenantId}",
            connectionString = (string?)null,
            adminEmail,
            adminPassword = TestConstants.DefaultPassword,
            issuer = $"{tenantId}.issuer"
        });
        var body = await response.Content.ReadAsStringAsync();
        response.StatusCode.ShouldBe(HttpStatusCode.Created, $"Create tenant failed: {body}");
    }
}
