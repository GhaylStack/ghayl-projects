namespace GhaylProjects.Modules.Projects.Features.v1;

internal sealed record ScheduleRequest(long Revision, Guid Id);
internal sealed record ScheduleMove(Guid Id, DateOnly? OriginalStart, DateOnly OriginalDue, DateOnly Start, DateOnly Due);
internal sealed record SchedulePlan(ScheduleMove[] Moves, string? Problem = null);

internal sealed partial class Workspace
{
    // The anchor keeps its saved dates. Only push overlapping successors forward.
    internal SchedulePlan PreviewSchedule(Guid anchor)
    {
        var tasks = Items.ToDictionary(t => t.Id);
        var seen = new HashSet<Guid>();
        for (Guid? cursor = anchor; cursor is Guid id;)
        {
            if (!tasks.TryGetValue(id, out var ancestor)) return new([], "missing");
            if (!seen.Add(id)) return new([], "cycle");
            cursor = ancestor.Prerequisite;
        }

        var successors = Items.Where(t => t.Prerequisite.HasValue).ToLookup(t => t.Prerequisite.GetValueOrDefault());
        var pending = new Queue<WorkItem>();
        pending.Enqueue(tasks[anchor]);
        var changes = new List<ScheduleMove>();
        var replacements = new Dictionary<Guid, WorkItem>();
        var occupied = new HashSet<(Guid Resource, DateOnly Day)>();
        while (pending.TryDequeue(out var prior))
        {
            foreach (var task in successors[prior.Id])
            {
                if (!seen.Add(task.Id)) return new([], "cycle");
                var original = task.Start ?? task.Due;
                if (original > prior.Due)
                {
                    pending.Enqueue(task);
                    continue;
                }
                if (task.Done || task.Active) return new([], "locked");
                if (task.ResourceId is not Guid resource || !CanEstimate(resource, task.EstimateHours, original, task.Due))
                    return new([], "calendar");
                var calendar = Calendars.First(c => c.Id == resource);
                var duration = calendar.WorkingDays(original, task.Due).Count();
                if (prior.Due == DateOnly.MaxValue) return new([], "calendar");
                var days = calendar.WorkingDays(prior.Due.AddDays(1), DateOnly.MaxValue).Take(duration).ToArray();
                if (days.Length != duration || days[^1].DayNumber - days[0].DayNumber >= 366)
                    return new([], "calendar");
                var next = task with { Start = days[0], Due = days[^1], Baseline = task.Baseline ?? task.Due };
                foreach (var day in days) occupied.Add((resource, day));
                if (occupied.Count > 25_000) return new([], "capacity");
                changes.Add(new(task.Id, task.Start, task.Due, days[0], days[^1]));
                replacements.Add(task.Id, next);
                pending.Enqueue(next);
            }
        }
        if (changes.Count > 0 && (BuildLoads(moves: replacements) is not { } loads ||
            loads.Any(load => load.Overloaded && occupied.Contains((load.ResourceId, load.Date)))))
            return new([], "capacity");
        return new(changes.ToArray());
    }

    private bool ApplySchedule(UpdateWorkspace command)
    {
        if (command.ApprovedMoves is not { Length: > 0 and <= 1500 } approved) return false;
        var plan = PreviewSchedule(command.Id);
        if (plan.Problem is not null || !plan.Moves.SequenceEqual(approved)) return false;
        var moves = plan.Moves.ToDictionary(m => m.Id);
        for (var index = 0; index < Items.Count; index++)
        {
            var task = Items[index];
            if (moves.TryGetValue(task.Id, out var move))
                Items[index] = task with { Start = move.Start, Due = move.Due, Baseline = task.Baseline ?? task.Due };
        }
        return true;
    }
}
