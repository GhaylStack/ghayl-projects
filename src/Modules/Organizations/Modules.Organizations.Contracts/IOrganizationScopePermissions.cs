namespace GhaylProjects.Modules.Organizations.Contracts;

/// <summary>A module can opt its own registered tenant permissions into organizational scope via DI.</summary>
public interface IOrganizationScopePermissions
{
    /// <summary>Require current membership in the target unit alongside a scoped grant.</summary>
    bool RequiresActiveMembership => false;

    IReadOnlyCollection<string> Permissions { get; }
}
