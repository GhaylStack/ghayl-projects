using GhaylProjects.Modules.Multitenancy.Contracts.Dtos;
using Mediator;

namespace GhaylProjects.Modules.Multitenancy.Contracts.v1.ChangeTenantActivation;

public sealed record ChangeTenantActivationCommand(string TenantId, bool IsActive)
    : ICommand<TenantLifecycleResultDto>;