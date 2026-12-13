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
        foreach (string title in new[] { "Survey", "Plan", "Approve" })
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
        Assert.True(Finish(0));
        Assert.True(Finish(1));
        Assert.True(Finish(2));
        Assert.False(Link(2, ids[0]));
        Assert.True(board.Manage(new(5, "health", "Permit pending", "atRisk", project), "lead"));
        Assert.Equal("atRisk", board.Notes.Single().Health);
        Assert.Equal("lead", board.Notes.Single().Author);
    }
}
