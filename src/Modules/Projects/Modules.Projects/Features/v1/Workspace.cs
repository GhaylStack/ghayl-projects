using System.Text.Json.Serialization;

namespace GhaylProjects.Modules.Projects.Features.v1;

// Omit new null fields to retain pre-upgrade operation fingerprints.
internal sealed record ManageWorkspace(long Revision, string Action, string Title, string Owner, Guid? Parent = null,
    string? Next = null, decimal? Baseline = null, decimal? Current = null, decimal? Target = null, DateOnly? Observed = null,
    string? Objective = null, string? RiskOwner = null, DateOnly? Review = null, Guid? Member = null, Guid? Operation = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] Guid? Id = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int[]? Weekdays = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] decimal? HoursPerDay = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] DateOnly[]? DaysOff = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] DateOnly? Start = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] DateOnly? Due = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? Version = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] ScenarioMove[]? Moves = null);
internal sealed record UpdateWorkspace(long Revision, string Action, Guid Id, string? Title = null,
    string? Owner = null, DateOnly? Due = null, Guid? Prerequisite = null, bool Milestone = false, string? Phase = null, DateOnly? Start = null, Guid? Member = null, Guid? Operation = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] Guid? ResourceId = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] decimal? EstimateHours = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] ScheduleMove[]? ApprovedMoves = null);
internal sealed record Initiative(Guid Id, string Title, string Owner, string? Objective, Guid? Member,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] Guid? PortfolioId = null);
internal sealed record Delivery(Guid Id, Guid InitiativeId, string Title, string Owner, Guid? Member);
internal sealed record WorkItem(Guid Id, Guid ProjectId, string Title, string Owner, DateOnly Due, Guid? Prerequisite, bool Done,
    DateOnly? Baseline = null, bool Active = false, bool Milestone = false, string? Phase = null, DateOnly? Start = null, Guid? Member = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] Guid? ResourceId = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] decimal? EstimateHours = null);
internal sealed record HealthNote(Guid ProjectId, string Health, string Note, string Author, DateTimeOffset Recorded, string? Next = null, string? RiskOwner = null, DateOnly? Review = null);

internal sealed record Measurement(Guid InitiativeId, string Title, string Unit, decimal Baseline, decimal Current,
    decimal Target, DateOnly Observed);

internal sealed partial class Workspace
{
    public List<Initiative> Initiatives { get; init; } = [];
    public List<Delivery> Projects { get; init; } = [];
    public List<WorkItem> Items { get; init; } = [];
    public List<HealthNote> Notes { get; init; } = [];

    public List<Measurement> Measurements { get; init; } = [];


    private static bool Valid(string? value) =>
        !string.IsNullOrWhiteSpace(value) && value.Length <= 140 && !value.Contains('\0', StringComparison.Ordinal);

    internal bool Manage(ManageWorkspace command, string actor)
    {
        if (!Valid(actor) || !Valid(command.Title) || !Valid(command.Owner)) return false;
        switch (command.Action)
        {
            case "calendar":
                return SaveCalendar(command);
            case "scenario":
                return SaveScenario(command, actor);
            case "portfolio" or "movePortfolio" or "assignPortfolio":
                return ManagePortfolio(command);
            case "initiative" when Initiatives.Count < 100 && (command.Objective is null || Valid(command.Objective)) && HasParent(command.Parent):
                Initiatives.Add(new(Guid.NewGuid(), command.Title.Trim(), command.Owner.Trim(), command.Objective?.Trim() ?? command.Title.Trim(), command.Member, command.Parent));
                return true;
            case "project" when Projects.Count < 300 && command.Parent is Guid initiative &&
                Initiatives.Exists(x => x.Id == initiative):
                Projects.Add(new(Guid.NewGuid(), initiative, command.Title.Trim(), command.Owner.Trim(), command.Member));
                return true;
            case "measure" when Measurements.Count < 1000 && command.Parent is Guid goal &&
                Initiatives.Exists(x => x.Id == goal) && command.Baseline is decimal start &&
                command.Current is decimal current && command.Target is decimal target && command.Observed is DateOnly observed &&
                observed != default && observed <= DateOnly.FromDateTime(DateTime.UtcNow.AddHours(4)):
                if (Measurements.Exists(m => m.InitiativeId == goal &&
                    string.Equals(m.Title, command.Title.Trim(), StringComparison.OrdinalIgnoreCase) &&
                    (!string.Equals(m.Unit, command.Owner.Trim(), StringComparison.Ordinal) ||
                     m.Baseline != start || m.Target != target || m.Observed >= observed))) return false;
                Measurements.Add(new(goal, command.Title.Trim(), command.Owner.Trim(), start, current, target, observed));
                return true;
            case "health" when Notes.Count < 1000 && command.Parent is Guid project &&
                Projects.Exists(x => x.Id == project) && command.Owner is "onTrack" or "atRisk":
                if (!Valid(command.Next) || !Valid(command.RiskOwner) || command.Review is not DateOnly review || review == default) return false;
                Notes.Add(new(project, command.Owner, command.Title.Trim(), actor, DateTimeOffset.UtcNow, command.Next!.Trim(), command.RiskOwner!.Trim(), review));
                return true;
            default:
                return false;
        }
    }

    internal bool Update(UpdateWorkspace command, string actor)
    {
        if (!Valid(actor) || command.Phase is not null && !Valid(command.Phase)) return false;
        if (command.Action == "reschedule") return ApplySchedule(command);
        if (command.ApprovedMoves is not null) return false;
        if (command.Start is DateOnly start && (start == default || start > command.Due)) return false;
        if (command.Action == "item")
        {
            if (Items.Count >= 1500 || !Projects.Exists(x => x.Id == command.Id) ||
                !Valid(command.Title) || !Valid(command.Owner) || command.Due is not DateOnly due || due == default || command.Prerequisite.HasValue)
                return false;
            if (!CanEstimate(command.ResourceId, command.EstimateHours, command.Start ?? due, due)) return false;
            Items.Add(new(Guid.NewGuid(), command.Id, command.Title!.Trim(), command.Owner!.Trim(), due, null, false, due, false, command.Milestone, command.Phase?.Trim(), command.Start, command.Member, command.ResourceId, command.EstimateHours));
            return true;
        }
        int index = Items.FindIndex(x => x.Id == command.Id);
        if (index < 0 || Items[index].Done) return false;
        var item = Items[index];
        if (command.Action == "revise")
        {
            if (!Valid(command.Title) || !Valid(command.Owner) || command.Due is not DateOnly revised || revised == default)
                return false;
            bool preserve = command.ResourceId is null && command.EstimateHours is null;
            var resource = preserve ? item.ResourceId : command.ResourceId;
            var estimate = preserve ? item.EstimateHours : command.EstimateHours;
            if (resource is null && estimate == 0) estimate = null;
            if (!CanEstimate(resource, estimate, command.Start ?? revised, revised)) return false;
            Items[index] = item with { Title = command.Title!.Trim(), Owner = command.Owner!.Trim(),
                ResourceId = resource, EstimateHours = estimate,
                Due = revised, Baseline = item.Baseline ?? item.Due, Phase = command.Phase?.Trim(), Start = command.Start, Member = command.Member };
            return true;
        }
        if (command.Action is "start" or "complete")
        {
            if (item.Prerequisite is Guid required && !Items.Exists(x => x.Id == required && x.Done))
                return false;
            if (command.Action == "start" && item.Active) return false;
            Items[index] = item with { Done = command.Action == "complete", Active = command.Action == "start" };
            return true;
        }
        if (command.Action != "link" || !CanLink(item, command.Prerequisite)) return false;
        Items[index] = item with { Prerequisite = command.Prerequisite };
        return true;
    }

    private bool CanLink(WorkItem item, Guid? prerequisite)
    {
        if (item.Active && prerequisite is Guid required && !Items.Exists(x => x.Id == required && x.Done)) return false;
        var visited = new HashSet<Guid> { item.Id };
        var project = Items.ToDictionary(x => x.Id);
        while (prerequisite is Guid id)
        {
            if (!visited.Add(id) || !project.TryGetValue(id, out var dependency)) return false;
            prerequisite = dependency.Prerequisite;
        }
        return true;
    }
}
