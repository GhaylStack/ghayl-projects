using GhaylProjects.Modules.Multitenancy.Contracts.Dtos;
using Mediator;

namespace GhaylProjects.Modules.Multitenancy.Contracts.v1.GetTenantTheme;

public sealed record GetTenantThemeQuery : IQuery<TenantThemeDto>;