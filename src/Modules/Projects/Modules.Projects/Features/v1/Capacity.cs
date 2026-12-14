namespace GhaylProjects.Modules.Projects.Features.v1;

internal sealed record ResourceCalendar(Guid Id, string Title, string Owner, Guid? Member, int[] Weekdays,
    decimal HoursPerDay, DateOnly[] DaysOff)
{
    internal IEnumerable<DateOnly> WorkingDays(DateOnly start, DateOnly due)
    {
        for (int day = start.DayNumber; day <= due.DayNumber; day++)
        {
            var date = DateOnly.FromDayNumber(day);
            if (Weekdays.Contains((int)date.DayOfWeek) && Array.BinarySearch(DaysOff, date) < 0)
                yield return date;
        }
    }
}

internal sealed record DailyLoad(Guid ResourceId, DateOnly Date, decimal Hours, decimal Capacity, decimal? OriginalHours = null)
{
    public bool Overloaded => Hours > Capacity;
}

internal sealed record ScenarioMove(Guid Id, DateOnly Start, DateOnly Due, Guid? ResourceId = null);
internal sealed record ScenarioChange(Guid TaskId, string TaskTitle, Guid ResourceId, string ResourceTitle,
    decimal EstimateHours, DateOnly Start, DateOnly Due, DateOnly? OriginalStart, DateOnly OriginalDue,
    Guid OriginalResourceId, string OriginalResourceTitle);

internal sealed record Scenario(string Title, string Owner, int Version, Guid TaskId, Guid ResourceId, decimal EstimateHours,
    DateOnly Start, DateOnly Due, DateOnly? OriginalStart, DateOnly OriginalDue, long BaseRevision,
    string Actor, DateTimeOffset Recorded, DailyLoad[] Loads, ScenarioChange[]? Moves = null);

internal sealed partial class Workspace
{
    public List<ResourceCalendar> Calendars { get; init; } = [];
    public List<Scenario> Scenarios { get; init; } = [];

    // Derived summaries are rebuilt only from the selected tenant/unit row, never persisted as live data.
    internal object? View() => BuildLoads() is { } loads ? new
    {
        Initiatives, Projects, Items, Notes, Measurements, Portfolios, Calendars, Scenarios,
        Loads = loads, Rollups = Rollups()
    } : null;

    private bool SaveCalendar(ManageWorkspace command)
    {
        int index = Calendars.FindIndex(c => c.Id == command.Id);
        var daysOff = command.DaysOff ?? [];
        if ((command.Id.HasValue ? index < 0 : Calendars.Count >= 100) ||
            command.HoursPerDay is not decimal hours || hours <= 0 || hours > 24 || decimal.Round(hours, 2) != hours ||
            command.Weekdays is not { Length: > 0 and <= 7 } weekdays ||
            weekdays.Any(d => d is < 0 or > 6) || weekdays.Distinct().Count() != weekdays.Length ||
            daysOff.Length > 366 || daysOff.Contains(default(DateOnly)) || daysOff.Distinct().Count() != daysOff.Length)
            return false;

        var calendar = new ResourceCalendar(command.Id ?? Guid.NewGuid(), command.Title.Trim(), command.Owner.Trim(),
            command.Member, weekdays.Order().ToArray(), hours, daysOff.Order().ToArray());
        if (index < 0) Calendars.Add(calendar);
        else
        {
            if (Items.Exists(t => !t.Done && t.ResourceId == calendar.Id &&
                !calendar.WorkingDays(t.Start ?? t.Due, t.Due).Any())) return false;
            Calendars[index] = calendar;
        }
        return true;
    }

    private bool CanEstimate(Guid? resource, decimal? estimate, DateOnly start, DateOnly due)
    {
        if (resource is null) return estimate is null;
        return estimate is decimal hours && hours > 0 && hours <= 10000 && decimal.Round(hours, 2) == hours &&
            start != default && due >= start && due.DayNumber - start.DayNumber < 366 &&
            Calendars.Find(c => c.Id == resource)?.WorkingDays(start, due).Any() == true;
    }

    internal DailyLoad[]? BuildLoads(WorkItem? alternative = null, IReadOnlyDictionary<Guid, WorkItem>? moves = null)
    {
        if (Calendars.Count == 0) return [];
        var resources = Calendars.ToDictionary(c => c.Id);
        var hours = new Dictionary<(Guid Resource, DateOnly Date), decimal>();
        foreach (var live in Items)
        {
            var task = alternative is not null && alternative.Id == live.Id ? alternative :
                moves?.GetValueOrDefault(live.Id) ?? live;
            if (task.Done || task.ResourceId is not Guid id || task.EstimateHours is not decimal estimate ||
                !resources.TryGetValue(id, out var calendar)) continue;
            if (alternative is not null && (id != alternative.ResourceId || task.Due < alternative.Start ||
                (task.Start ?? task.Due) > alternative.Due)) continue;

            var days = calendar.WorkingDays(task.Start ?? task.Due, task.Due).ToArray();
            if (days.Length == 0) continue;
            // Split whole hundredths, assigning the remainder to the earliest working days.
            int units = (int)(estimate * 100);
            for (int i = 0; i < days.Length; i++)
            {
                if (alternative is not null && (days[i] < alternative.Start || days[i] > alternative.Due)) continue;
                var key = (id, days[i]);
                int share = units / days.Length + (i < units % days.Length ? 1 : 0);
                hours[key] = hours.GetValueOrDefault(key) + share / 100m;
                // The persisted JSON limit does not bound the expanded daily forecast.
                if (hours.Count > 25_000) return null;
            }
        }
        return hours.OrderBy(pair => pair.Key.Date).ThenBy(pair => pair.Key.Resource)
            .Select(pair => new DailyLoad(pair.Key.Resource, pair.Key.Date, pair.Value, resources[pair.Key.Resource].HoursPerDay))
            .ToArray();
    }

    private bool SaveScenario(ManageWorkspace command, string actor)
    {
        string title = command.Title.Trim();
        int version = 1 + (Scenarios.FindLast(s => string.Equals(s.Title, title, StringComparison.OrdinalIgnoreCase))?.Version ?? 0);
        if (Scenarios.Count >= 100 || command.Version != version) return false;
        if (command.Moves is not null) return SaveBatch(command, actor, version, command.Moves);
        if (command.Start is not DateOnly start || command.Due is not DateOnly due ||
            Items.Find(t => t.Id == command.Id) is not { Done: false, ResourceId: Guid resource, EstimateHours: decimal hours } task ||
            !CanEstimate(resource, hours, start, due)) return false;

        var loads = BuildLoads(task with { Start = start, Due = due });
        if (loads is null) return false;
        Scenarios.Add(new(title, command.Owner.Trim(), version, task.Id, resource, hours, start, due,
            task.Start, task.Due, command.Revision, actor, DateTimeOffset.UtcNow, loads));
        return true;
    }

    private bool SaveBatch(ManageWorkspace command, string actor, int version, ScenarioMove[] moves)
    {
        if (moves.Length is < 1 or > 1500 || command.Id.HasValue || command.Start.HasValue || command.Due.HasValue)
            return false;

        var tasks = Items.ToDictionary(t => t.Id);
        var calendars = Calendars.ToDictionary(c => c.Id);
        var replacements = new Dictionary<Guid, WorkItem>();
        var changes = new List<ScenarioChange>();
        var affected = new HashSet<(Guid Resource, DateOnly Date)>();
        foreach (var move in moves)
        {
            if (move is null || !tasks.TryGetValue(move.Id, out var task) || task.Done ||
                task.ResourceId is not Guid source || task.EstimateHours is not decimal hours ||
                !calendars.TryGetValue(source, out var original)) return false;
            var target = move.ResourceId ?? source;
            if (!CanEstimate(target, hours, move.Start, move.Due) ||
                !replacements.TryAdd(task.Id, task with { Start = move.Start, Due = move.Due, ResourceId = target }))
                return false;

            var proposed = calendars[target];
            changes.Add(new(task.Id, task.Title, target, proposed.Title, hours, move.Start, move.Due,
                task.Start, task.Due, source, original.Title));
            foreach (var day in original.WorkingDays(task.Start ?? task.Due, task.Due)) affected.Add((source, day));
            foreach (var day in proposed.WorkingDays(move.Start, move.Due)) affected.Add((target, day));
            if (affected.Count > 25_000) return false;
        }

        // Substitute all tasks in one pass so a swap neither double-counts nor loses hours.
        // Retain vacated days and untouched work sharing the affected calendars.
        var before = BuildLoads()?.ToDictionary(l => (l.ResourceId, l.Date), l => l.Hours);
        var after = BuildLoads(moves: replacements)?.ToDictionary(l => (l.ResourceId, l.Date), l => l.Hours);
        if (before is null || after is null) return false;
        var rows = affected.OrderBy(k => k.Date).ThenBy(k => k.Resource)
            .Select(k => new DailyLoad(k.Resource, k.Date, after.GetValueOrDefault(k),
                calendars[k.Resource].HoursPerDay, before.GetValueOrDefault(k))).ToArray();
        // Mirror the first row for consumers of the original single-task contract.
        var first = changes[0];
        Scenarios.Add(new(command.Title.Trim(), command.Owner.Trim(), version, first.TaskId, first.ResourceId,
            first.EstimateHours, first.Start, first.Due, first.OriginalStart, first.OriginalDue,
            command.Revision, actor, DateTimeOffset.UtcNow, rows, changes.ToArray()));
        return true;
    }
}
