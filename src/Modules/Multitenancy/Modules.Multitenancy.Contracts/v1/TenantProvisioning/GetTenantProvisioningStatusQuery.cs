using GhaylProjects.Modules.Multitenancy.Contracts.Dtos;
using Mediator;

namespace GhaylProjects.Modules.Multitenancy.Contracts.v1.TenantProvisioning;

public sealed record GetTenantProvisioningStatusQuery(string TenantId) : IQuery<TenantProvisioningStatusDto>;