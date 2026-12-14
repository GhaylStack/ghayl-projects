using System.Text.Json;
using GhaylProjects.Modules.Projects.Features.v1;
using Xunit;

namespace Projects.Tests;

public sealed class PlanningTests
{
    private static readonly DateOnly Sunday = new(2026, 12, 13);
    private static readonly ManageWorkspace Calendar = new(0, "calendar", "Clinic", "Ops",
        Weekdays: [0, 1, 2, 3, 4], HoursPerDay: 4, DaysOff: [Sunday.AddDays(1)]);

    private static Workspace Plan()
    {
        var plan = new Workspace();
        Assert.True(plan.Manage(Calendar, "lead"));
        Assert.True(plan.Manage(new(1, "initiative", "Access", "Ops"), "lead"));
        Assert.True(plan.Manage(new(2, "project", "Health", "Ops", plan.Initiatives.Single().Id), "lead"));
        return plan;
    }

    private static UpdateWorkspace TaskRequest(Workspace plan) => new(3, "item", plan.Projects.Single().Id,
        "Survey", "Ops", Sunday.AddDays(6), Start: Sunday, ResourceId: plan.Calendars.Single().Id, EstimateHours: 10);

    [Fact]
    public void Scheduling_preserves_working_duration_and_requires_the_whole_reviewed_chain()
    {
        var state = Plan();
        var project = state.Projects.Single().Id;
        var resource = state.Calendars.Single().Id;
        var root = new WorkItem(Guid.NewGuid(), project, "Lead", "Team", Sunday, null, false);
        var child = new WorkItem(Guid.NewGuid(), project, "Build", "Team", Sunday, root.Id, false,
            Start: Sunday.AddDays(-3), ResourceId: resource, EstimateHours: 8);
        var last = child with { Id = Guid.NewGuid(), Prerequisite = child.Id, Start = null, EstimateHours = 4 };
        state.Items.AddRange([root, child, last]);
        var preview = state.PreviewSchedule(root.Id);
        Assert.Null(preview.Problem);
        Assert.Equal(2, preview.Moves.Length);
        Assert.Equal(Sunday.AddDays(2), preview.Moves[0].Start);
        Assert.Equal(Sunday.AddDays(3), preview.Moves[0].Due);
        Assert.Equal(Sunday.AddDays(4), preview.Moves[1].Due);
        var apply = new UpdateWorkspace(4, "reschedule", root.Id, ApprovedMoves: preview.Moves);
        Assert.False(state.Update(apply with { ApprovedMoves = [preview.Moves[0]] }, "editor"));
        Assert.False(state.Update(apply with { ApprovedMoves = [preview.Moves[0], preview.Moves[1] with { Due = Sunday }] }, "editor"));
        Assert.Equal(child, state.Items[1]);
        Assert.Equal(last, state.Items[2]);
        Assert.True(state.Update(apply, "editor"));
        Assert.Equal(child.Due, state.Items[1].Baseline);
        Assert.Equal(last with { Baseline = Sunday, Start = Sunday.AddDays(4), Due = Sunday.AddDays(4) }, state.Items[2]);
        Assert.Empty(state.PreviewSchedule(root.Id).Moves);
    }

    [Fact]
    public void Scheduling_rejects_missing_dependencies_cycles_and_shared_capacity_conflicts()
    {
        var state = Plan();
        var root = new WorkItem(Guid.NewGuid(), state.Projects.Single().Id, "Lead", "Team", Sunday, null, false);
        var task = root with { Id = Guid.NewGuid(), Prerequisite = root.Id };
        state.Items.AddRange([root, task]);
        Assert.Equal("calendar", state.PreviewSchedule(root.Id).Problem);
        state.Items[0] = root with { Prerequisite = Guid.NewGuid() };
        Assert.Equal("missing", state.PreviewSchedule(root.Id).Problem);
        state.Items[0] = root with { Prerequisite = task.Id };
        Assert.Equal("cycle", state.PreviewSchedule(root.Id).Problem);
        state.Items[0] = root;
        state.Items[1] = task with { Active = true };
        Assert.Equal("locked", state.PreviewSchedule(root.Id).Problem);
        state.Items[1] = task with { ResourceId = state.Calendars.Single().Id, EstimateHours = 4 };
        state.Items.Add(state.Items[1] with { Id = Guid.NewGuid(), Due = Sunday.AddDays(2), Prerequisite = null });
        Assert.Equal("capacity", state.PreviewSchedule(root.Id).Problem);
        Assert.Equal(Sunday, state.Items[1].Due);
        state.Items[0] = root with { Due = DateOnly.MaxValue };
        Assert.Equal("calendar", state.PreviewSchedule(root.Id).Problem);
    }

    [Fact]
    public void Working_days_conserve_estimates_and_completion_releases_capacity()
    {
        var plan = Plan();
        var task = TaskRequest(plan);
        Assert.True(plan.Update(task, "editor"));
        var load = plan.BuildLoads()!;
        Assert.Equal([Sunday, Sunday.AddDays(2), Sunday.AddDays(3), Sunday.AddDays(4)], load.Select(x => x.Date));
        Assert.All(load, d => Assert.Equal(2.5m, d.Hours));
        Assert.True(plan.Update(task with { EstimateHours = 6.01m }, "editor"));
        var combined = plan.BuildLoads()!;
        Assert.Equal(16.01m, combined.Sum(d => d.Hours));
        Assert.Equal(Sunday, Assert.Single(combined, d => d.Overloaded).Date);
        Assert.True(plan.Update(new(5, "complete", plan.Items[0].Id), "editor"));
        Assert.Equal(6.01m, plan.BuildLoads()!.Sum(d => d.Hours));
        Assert.DoesNotContain(plan.BuildLoads()!, d => d.Overloaded);
    }

    [Fact]
    public void Calendar_edits_cannot_orphan_estimates_and_revisions_preserve_or_explicitly_clear_them()
    {
        var plan = Plan();
        var task = TaskRequest(plan) with { Start = null, Due = Sunday };
        Assert.False(plan.Manage(Calendar with { Weekdays = [1, 1] }, "lead"));
        Assert.False(plan.Manage(Calendar with { HoursPerDay = 24.01m }, "lead"));
        Assert.False(plan.Update(task with { Due = Sunday.AddDays(1) }, "editor"));
        Assert.False(plan.Update(task with { ResourceId = Guid.NewGuid() }, "editor"));
        Assert.False(plan.Update(task with { Start = Sunday, Due = Sunday.AddDays(366) }, "editor"));
        Assert.False(plan.Update(task with { EstimateHours = 1.001m }, "editor"));
        Assert.True(plan.Update(task, "editor"));
        var change = Calendar with { Id = task.ResourceId, DaysOff = [Sunday] };
        Assert.False(plan.Manage(change, "lead"));
        var revise = new UpdateWorkspace(4, "revise", plan.Items.Single().Id, "Move", "Ops", Sunday.AddDays(1));
        Assert.False(plan.Update(revise, "editor"));
        Assert.True(plan.Update(revise with { Due = Sunday }, "editor"));
        Assert.Equal(10m, Assert.Single(plan.BuildLoads()!).Hours);
        Assert.True(plan.Update(revise with { EstimateHours = 0 }, "editor"));
        Assert.Empty(plan.BuildLoads()!);
        Assert.True(plan.Manage(change, "lead"));
    }

    [Fact]
    public void Versioned_simulation_substitutes_work_once_and_preserves_historical_load_after_replanning()
    {
        var plan = Plan();
        var task = TaskRequest(plan) with { Due = Sunday, EstimateHours = 4 };
        Assert.True(plan.Update(task, "editor"));
        Assert.True(plan.Update(task with { Due = Sunday.AddDays(2), Start = null }, "editor"));
        var live = JsonSerializer.Serialize(plan.Items);
        var proposal = new ManageWorkspace(5, "scenario", "Alternative", "Ops", Id: plan.Items[0].Id,
            Start: Sunday, Due: Sunday.AddDays(2), Version: 1);
        Assert.True(plan.Manage(proposal, "lead"));
        Assert.False(plan.Manage(proposal with { Title = " alternative " }, "lead"));
        Assert.False(plan.Manage(proposal with { Version = 3 }, "lead"));
        Assert.False(plan.Manage(proposal with { Version = 2, Id = Guid.NewGuid() }, "lead"));
        Assert.True(plan.Manage(proposal with { Version = 2, Revision = 6, Start = Sunday.AddDays(2) }, "lead"));
        Assert.Equal(live, JsonSerializer.Serialize(plan.Items));
        Assert.Equal([2m, 6m], plan.Scenarios[0].Loads.Select(d => d.Hours));
        Assert.Equal(8m, Assert.Single(plan.Scenarios[1].Loads).Hours);
        Assert.True(plan.Manage(Calendar with { Id = task.ResourceId, HoursPerDay = 12 }, "lead"));
        var saved = JsonSerializer.Serialize(plan);
        var restored = JsonSerializer.Deserialize<Workspace>(saved)!;
        Assert.Equal(4m, restored.Scenarios[0].Loads[0].Capacity);
        Assert.All(restored.BuildLoads()!, d => Assert.Equal(12m, d.Capacity));
        Assert.Equal("lead", restored.Scenarios[0].Actor);
        Assert.Equal(6, restored.Scenarios[1].BaseRevision);
    }

    [Fact]
    public void Nested_rollups_count_each_project_once_and_reject_foreign_parents_and_cycles()
    {
        var plan = Plan();
        Guid? parent = null;
        for (int i = 0; i < 3; i++)
        {
            Assert.True(plan.Manage(new(3, "portfolio", $"Level {i}", "Ops", parent), "lead"));
            parent = plan.Portfolios[^1].Id;
        }
        var assign = new ManageWorkspace(6, "assignPortfolio", "Access", "Ops", parent, Id: plan.Initiatives[0].Id);
        Assert.False(plan.Manage(assign with { Parent = Guid.NewGuid() }, "lead"));
        Assert.True(plan.Manage(assign, "lead"));
        var move = new ManageWorkspace(7, "movePortfolio", "Level 0", "Ops", parent, Id: plan.Portfolios[0].Id);
        Assert.False(plan.Manage(move, "lead"));
        Assert.Null(plan.Portfolios[0].Parent);
        Assert.True(plan.Update(TaskRequest(plan), "editor"));
        Assert.True(plan.Update(new(8, "complete", plan.Items[0].Id), "editor"));
        Assert.True(plan.Manage(new(9, "project", "Empty", "Ops", assign.Id), "lead"));
        Assert.All(plan.Rollups(), r => Assert.Equal(new PortfolioRollup(r.PortfolioId, 2, 1, 1, 10), r));
        Assert.True(plan.Manage(move with { Id = parent, Parent = null }, "lead"));
        Assert.Equal(0, plan.Rollups()[0].Total);
        Assert.Equal(1, plan.Rollups()[2].Total);
    }

    [Fact]
    public void Legacy_payloads_remain_readable_and_old_commands_keep_the_same_serialized_shape()
    {
        var plan = JsonSerializer.Deserialize<Workspace>("""{"Items":[],"Projects":[],"Initiatives":[],"Notes":[]}""")!;
        Assert.Empty(plan.BuildLoads()!);
        Assert.Empty(plan.Rollups());
        Assert.Empty(plan.Scenarios);
        var manage = JsonSerializer.SerializeToElement(new ManageWorkspace(0, "initiative", "Access", "Ops"));
        var update = JsonSerializer.SerializeToElement(new UpdateWorkspace(0, "item", Guid.NewGuid()));
        Assert.Equal(15, manage.EnumerateObject().Count());
        Assert.Equal(12, update.EnumerateObject().Count());
        Assert.Equal(JsonValueKind.Null, manage.GetProperty("Operation").ValueKind);
        Assert.Equal(JsonValueKind.Null, update.GetProperty("Operation").ValueKind);
        var legacy = Plan();
        Assert.True(legacy.Update(TaskRequest(legacy) with { ResourceId = null, EstimateHours = null }, "editor"));
        var wire = JsonSerializer.SerializeToElement(legacy.View(), JsonSerializerOptions.Web);
        Assert.False(wire.GetProperty("initiatives")[0].TryGetProperty("portfolioId", out _));
        var item = wire.GetProperty("items")[0];
        Assert.False(item.TryGetProperty("resourceId", out _));
        Assert.False(item.TryGetProperty("estimateHours", out _));
        Assert.Equal(JsonValueKind.Null, item.GetProperty("prerequisite").ValueKind);
    }

    [Fact]
    public void Batch_swaps_calendars_atomically_and_keeps_other_work_and_vacated_days()
    {
        var plan = Plan();
        var task = TaskRequest(plan) with { Due = Sunday, EstimateHours = 4.01m };
        Assert.True(plan.Manage(Calendar with { Title = "Team B", HoursPerDay = 5 }, "lead"));
        var other = plan.Calendars[1].Id;
        var tue = Sunday.AddDays(2);
        Assert.True(plan.Update(task, "owner"));
        Assert.True(plan.Update(task with { Start = tue, Due = tue, ResourceId = other, EstimateHours = 3 }, "owner"));
        Assert.True(plan.Update(task with { Start = tue, Due = tue, ResourceId = other, EstimateHours = 2 }, "owner"));
        var before = JsonSerializer.Serialize(plan);
        var a = new ScenarioMove(plan.Items[0].Id, tue, tue, other);
        var b = new ScenarioMove(plan.Items[1].Id, tue, tue, task.ResourceId);
        var command = new ManageWorkspace(7, "scenario", "Swap", "Planner", Version: 1, Moves: [a, b]);
        foreach (var invalid in new[] { a, b with { Id = Guid.NewGuid() }, b with { ResourceId = Guid.NewGuid() },
            b with { Start = tue.AddDays(1) }, b with { Start = Sunday.AddDays(1), Due = Sunday.AddDays(1) } })
            Assert.False(plan.Manage(command with { Moves = [a, invalid] }, "lead"));
        Assert.False(plan.Manage(command with { Moves = [] }, "lead"));
        Assert.False(plan.Manage(command with { Id = a.Id }, "lead"));
        Assert.Equal(before, JsonSerializer.Serialize(plan));
        Assert.True(plan.Manage(command, "lead"));
        var saved = Assert.Single(plan.Scenarios);
        Assert.Equal(2, saved.Moves!.Length);
        Assert.Equal(0m, Assert.Single(saved.Loads, row => row.Date == Sunday).Hours);
        var peak = Assert.Single(saved.Loads, row => row.Overloaded);
        Assert.Equal(5m, peak.OriginalHours);
        Assert.Equal(6.01m, peak.Hours);
        Assert.Equal(9.01m, saved.Loads.Sum(row => row.Hours));
        Assert.Equal(4.01m, plan.BuildLoads()![0].Hours);
        Assert.Equal(Sunday, plan.Items[0].Due);
        Assert.True(plan.Update(new(8, "complete", b.Id), "owner"));
        Assert.False(plan.Manage(command with { Version = 2 }, "lead"));
        var restored = JsonSerializer.Deserialize<Workspace>(JsonSerializer.Serialize(plan))!;
        Assert.Equal(2, Assert.Single(restored.Scenarios).Moves!.Length);
    }
}
