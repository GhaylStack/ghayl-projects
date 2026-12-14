namespace GhaylProjects.Modules.Projects.Features.v1;

internal sealed record Portfolio(Guid Id, Guid? Parent, string Title, string Owner);
internal sealed record PortfolioRollup(Guid PortfolioId, int Projects, int Total, int Done, decimal EstimateHours);

internal sealed partial class Workspace
{
    public List<Portfolio> Portfolios { get; init; } = [];

    private bool HasParent(Guid? parent) => parent is null || Portfolios.Exists(p => p.Id == parent);

    private bool ManagePortfolio(ManageWorkspace command)
    {
        if (!HasParent(command.Parent)) return false;
        if (command.Action == "portfolio")
        {
            if (Portfolios.Count >= 100 || command.Id.HasValue) return false;
            Portfolios.Add(new(Guid.NewGuid(), command.Parent, command.Title.Trim(), command.Owner.Trim()));
            return true;
        }
        if (command.Action == "assignPortfolio")
        {
            int index = Initiatives.FindIndex(i => i.Id == command.Id);
            if (index < 0) return false;
            Initiatives[index] = Initiatives[index] with { PortfolioId = command.Parent };
            return true;
        }

        int position = Portfolios.FindIndex(p => p.Id == command.Id);
        if (position < 0) return false;
        var seen = new HashSet<Guid> { Portfolios[position].Id };
        var parents = Portfolios.ToDictionary(p => p.Id, p => p.Parent);
        var next = command.Parent;
        while (next is Guid id)
        {
            if (!seen.Add(id) || !parents.TryGetValue(id, out next)) return false;
        }
        Portfolios[position] = Portfolios[position] with { Parent = command.Parent };
        return true;
    }

    internal PortfolioRollup[] Rollups()
    {
        if (Portfolios.Count == 0) return [];
        var parents = Portfolios.ToDictionary(p => p.Id, p => p.Parent);
        var totals = Portfolios.ToDictionary(p => p.Id, p => new PortfolioRollup(p.Id, 0, 0, 0, 0));
        var roots = Initiatives.ToDictionary(i => i.Id, i => i.PortfolioId);
        var byProject = Items.ToLookup(i => i.ProjectId);
        foreach (var project in Projects)
        {
            if (!roots.TryGetValue(project.InitiativeId, out var next) || next is null) continue;
            var tasks = byProject[project.Id].ToArray();
            int done = tasks.Count(t => t.Done);
            decimal hours = tasks.Sum(t => t.EstimateHours ?? 0);
            var seen = new HashSet<Guid>();
            while (next is Guid id && seen.Add(id) && totals.TryGetValue(id, out var sum))
            {
                totals[id] = sum with
                {
                    Projects = sum.Projects + 1,
                    Total = sum.Total + tasks.Length,
                    Done = sum.Done + done,
                    EstimateHours = sum.EstimateHours + hours
                };
                next = parents[id];
            }
        }
        return [.. totals.Values];
    }
}
