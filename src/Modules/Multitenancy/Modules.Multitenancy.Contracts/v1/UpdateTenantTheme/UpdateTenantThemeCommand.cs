using GhaylProjects.Modules.Multitenancy.Contracts.Dtos;
using Mediator;

namespace GhaylProjects.Modules.Multitenancy.Contracts.v1.UpdateTenantTheme;

public sealed record UpdateTenantThemeCommand(TenantThemeDto Theme) : ICommand;