namespace GhaylProjects.Modules.Projects.Features.v1;

internal sealed record ManageWorkspace(long Revision, string Action, string Title, string Owner, Guid? Parent = null);
internal sealed record UpdateWorkspace(long Revision, string Action, Guid Id, string? Title = null,
    string? Owner = null, DateOnly? Due = null, Guid? Prerequisite = null);
internal sealed record Initiative(Guid Id, string Title, string Owner);
internal sealed record Delivery(Guid Id, Guid InitiativeId, string Title, string Owner);
internal sealed record WorkItem(Guid Id, Guid ProjectId, string Title, string Owner, DateOnly Due, Guid? Prerequisite, bool Done);
internal sealed record HealthNote(Guid ProjectId, string Health, string Note, string Author, DateTimeOffset Recorded);

internal sealed class Workspace
{
    public List<Initiative> Initiatives { get; init; } = [];
    public List<Delivery> Projects { get; init; } = [];
    public List<WorkItem> Items { get; init; } = [];
    public List<HealthNote> Notes { get; init; } = [];

    private static bool Valid(string? value) =>
        !string.IsNullOrWhiteSpace(value) && value.Length <= 140 && !value.Contains('\0');

    internal bool Manage(ManageWorkspace command, string actor)
    {
        if (!Valid(command.Title) || !Valid(command.Owner)) return false;
        switch (command.Action)
        {
            case "initiative" when Initiatives.Count < 100:
                Initiatives.Add(new(Guid.NewGuid(), command.Title.Trim(), command.Owner.Trim()));
                return true;
            case "project" when Projects.Count < 300 && command.Parent is Guid initiative &&
                Initiatives.Exists(x => x.Id == initiative):
                Projects.Add(new(Guid.NewGuid(), initiative, command.Title.Trim(), command.Owner.Trim()));
                return true;
            case "health" when Notes.Count < 1000 && command.Parent is Guid project &&
                Projects.Exists(x => x.Id == project) && command.Owner is "onTrack" or "atRisk":
                Notes.Add(new(project, command.Owner, command.Title.Trim(), actor, DateTimeOffset.UtcNow));
                return true;
            default:
                return false;
        }
    }

    internal bool Update(UpdateWorkspace command, string actor)
    {
        if (string.IsNullOrWhiteSpace(actor)) return false;
        if (command.Action == "item")
        {
            if (Items.Count >= 1500 || !Projects.Exists(x => x.Id == command.Id) ||
                !Valid(command.Title) || !Valid(command.Owner) || command.Due is not DateOnly due)
                return false;
            Items.Add(new(Guid.NewGuid(), command.Id, command.Title!.Trim(), command.Owner!.Trim(), due, null, false));
            return true;
        }
        int index = Items.FindIndex(x => x.Id == command.Id);
        if (index < 0 || Items[index].Done) return false;
        var item = Items[index];
        if (command.Action == "complete")
        {
            if (item.Prerequisite is Guid required && !Items.Exists(x => x.Id == required && x.Done))
                return false;
            Items[index] = item with { Done = true };
            return true;
        }
        if (command.Action != "link" || !CanLink(item, command.Prerequisite)) return false;
        Items[index] = item with { Prerequisite = command.Prerequisite };
        return true;
    }

    private bool CanLink(WorkItem item, Guid? prerequisite)
    {
        var visited = new HashSet<Guid> { item.Id };
        var project = Items.Where(x => x.ProjectId == item.ProjectId).ToDictionary(x => x.Id);
        while (prerequisite is Guid id)
        {
            if (!visited.Add(id) || !project.TryGetValue(id, out var dependency)) return false;
            prerequisite = dependency.Prerequisite;
        }
        return true;
    }
}
