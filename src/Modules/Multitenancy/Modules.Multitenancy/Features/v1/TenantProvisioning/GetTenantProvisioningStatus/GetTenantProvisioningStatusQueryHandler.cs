using GhaylProjects.Modules.Multitenancy.Contracts.Dtos;
using GhaylProjects.Modules.Multitenancy.Contracts.v1.TenantProvisioning;
using GhaylProjects.Modules.Multitenancy.Provisioning;
using Mediator;

namespace GhaylProjects.Modules.Multitenancy.Features.v1.TenantProvisioning.GetTenantProvisioningStatus;

public sealed class GetTenantProvisioningStatusQueryHandler(ITenantProvisioningService provisioningService)
    : IQueryHandler<GetTenantProvisioningStatusQuery, TenantProvisioningStatusDto>
{
    public async ValueTask<TenantProvisioningStatusDto> Handle(GetTenantProvisioningStatusQuery query, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(query);
        return await provisioningService.GetStatusAsync(query.TenantId, cancellationToken).ConfigureAwait(false);
    }
}