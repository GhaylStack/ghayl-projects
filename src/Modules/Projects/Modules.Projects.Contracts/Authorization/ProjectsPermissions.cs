using GhaylProjects.Framework.Shared.Constants;

namespace GhaylProjects.Modules.Projects.Contracts.Authorization;

public static class ProjectsPermissions
{
    public const string Resource = "Projects.Workspace";
    public const string View = $"Permissions.{Resource}.View";
    public const string Manage = $"Permissions.{Resource}.Manage";
    public const string Update = $"Permissions.{Resource}.Update";

    public static IReadOnlyList<GhaylPermission> All { get; } =
    [
        new("View Projects workspace", "View", Resource),
        new("Manage Projects workspace", "Manage", Resource),
        new("Update Projects workspace", "Update", Resource)
    ];
}
