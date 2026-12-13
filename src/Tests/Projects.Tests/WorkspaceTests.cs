using GhaylProjects.Modules.Projects.Features.v1;
using Xunit;

namespace Projects.Tests;

public sealed class WorkspaceTests
{
    [Fact]
    public void Only_a_valid_acyclic_chain_can_be_completed_in_order()
    {
        var board = new Workspace();
        Assert.True(board.Manage(new(0, "initiative", "الوصول", "Operations"), "lead"));
        Assert.True(board.Manage(new(1, "project", "Clinic", "Facilities", board.Initiatives.Single().Id), "lead"));
        Guid project = board.Projects.Single().Id;
        var due = new DateOnly(2026, 12, 13);
        foreach (string title in new[] { "Survey", "Plan", "Approve", "Independent" })
        {
            Assert.True(board.Update(new(2, "item", project, title, "Alex", due), "owner"));
        }
        var ids = board.Items.Select(x => x.Id).ToArray();
        bool Link(int index, Guid dependency) => board.Update(new(3, "link", ids[index], Prerequisite: dependency), "owner");
        bool Finish(int index) => board.Update(new(4, "complete", ids[index]), "owner");

        Assert.True(Link(1, ids[0]));
        Assert.True(Link(2, ids[1]));
        Assert.False(Link(0, ids[2]));
        Assert.False(Link(0, ids[0]));
        Assert.False(Link(0, Guid.NewGuid()));
        Assert.False(Finish(1));
        Assert.True(board.Update(new(3, "start", ids[0]), "owner"));
        Assert.True(Finish(0));
        Assert.True(board.Update(new(4, "start", ids[1]), "owner"));
        Assert.False(Link(1, ids[3]));
        Assert.Equal(ids[0], board.Items[1].Prerequisite);
        Assert.True(Finish(1));
        Assert.True(Finish(2));
        Assert.False(Link(2, ids[0]));
        Assert.True(board.Manage(new(5, "health", "Permit pending", "atRisk", project, "Call council", RiskOwner: "Team", Review: due), "lead"));
        Assert.Equal("atRisk", board.Notes.Single().Health);
        Assert.Equal("lead", board.Notes.Single().Author);
    }

    [Fact]
    public void Replanning_preserves_baseline_rejects_cycles_and_separates_outcomes()
    {
        var board = new Workspace();
        var due = new DateOnly(2025, 12, 13);
        Assert.True(board.Manage(new(0, "initiative", "الوصول", "Team", Objective: "Shorter queues"), "lead"));
        var goal = board.Initiatives.Single().Id;
        var measure = new ManageWorkspace(1, "measure", "Wait", "min", goal, Baseline: 30, Current: 28, Target: 15, Observed: due);
        Assert.True(board.Manage(measure, "lead"));
        Assert.False(board.Manage(measure with { Owner = "hours", Observed = due.AddDays(1) }, "lead"));
        Assert.False(board.Manage(new(1, "project", "Orphan", "Team", Guid.NewGuid()), "lead"));
        foreach (string name in new[] { "Survey", "Approval" })
        {
            Assert.True(board.Manage(new(1, "project", name, "Team", goal), "lead"));
            var add = new UpdateWorkspace(2, "item", board.Projects[^1].Id, name, "Alex", due, Milestone: true, Phase: "Plan");
            Assert.False(board.Update(add with { Start = due.AddDays(1) }, "alex"));
            Assert.True(board.Update(add, "alex"));
        }
        var a = board.Items[0].Id;
        var b = board.Items[1].Id;
        Assert.True(board.Update(new(3, "link", b, Prerequisite: a), "alex"));
        Assert.False(board.Update(new(4, "link", a, Prerequisite: b), "alex"));
        Assert.Null(board.Items[0].Prerequisite);
        Assert.False(board.Update(new(4, "start", b), "alex"));
        Assert.True(board.Update(new(4, "start", a), "alex"));
        Assert.True(board.Items[0].Active);
        Assert.True(board.Update(new(5, "revise", a, "Survey", "Sam", due.AddDays(3)), "alex"));
        Assert.Equal(due, board.Items[0].Baseline);
        Assert.Equal(due.AddDays(3), board.Items[0].Due);
        Assert.True(board.Items[0].Milestone);
        foreach (var id in new[] { a, b }) Assert.True(board.Update(new(6, "complete", id), "alex"));
        Assert.Equal(28m, board.Measurements.Single().Current);
    }

    [Fact]
    public void Full_workspace_rejects_overflow_and_a_long_cycle_without_recursion()
    {
        var board = new Workspace();
        Assert.True(board.Manage(new(0, "initiative", "Goal", "Team"), "lead"));
        Assert.True(board.Manage(new(1, "project", "Plan", "Team", board.Initiatives.Single().Id), "lead"));
        var add = new UpdateWorkspace(2, "item", board.Projects.Single().Id, "Task", "Owner", new DateOnly(2026, 12, 1));
        for (int i = 0; i < 1500; i++) Assert.True(board.Update(add, "editor"));
        Assert.False(board.Update(add, "editor"));
        for (int i = 1499; i > 0; i--)
            Assert.True(board.Update(new(3, "link", board.Items[i].Id, Prerequisite: board.Items[i - 1].Id), "editor"));
        Assert.False(board.Update(new(4, "link", board.Items[0].Id, Prerequisite: board.Items[^1].Id), "editor"));
        Assert.Null(board.Items[0].Prerequisite);
    }
}
