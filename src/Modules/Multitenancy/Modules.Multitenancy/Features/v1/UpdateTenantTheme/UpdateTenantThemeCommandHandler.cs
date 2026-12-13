using Finbuckle.MultiTenant.Abstractions;
using GhaylProjects.Framework.Shared.Multitenancy;
using GhaylProjects.Modules.Multitenancy.Contracts.Authorization;
using GhaylProjects.Modules.Multitenancy.Contracts;
using GhaylProjects.Modules.Multitenancy.Contracts.v1.UpdateTenantTheme;
using Mediator;

namespace GhaylProjects.Modules.Multitenancy.Features.v1.UpdateTenantTheme;

public sealed class UpdateTenantThemeCommandHandler(
    ITenantThemeService themeService,
    IMultiTenantContextAccessor<AppTenantInfo> tenantAccessor)
    : ICommandHandler<UpdateTenantThemeCommand>
{
    public async ValueTask<Unit> Handle(UpdateTenantThemeCommand command, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(command);

        var tenantId = tenantAccessor.MultiTenantContext?.TenantInfo?.Id
            ?? throw new InvalidOperationException("No tenant context available");

        await themeService.UpdateThemeAsync(tenantId, command.Theme, cancellationToken);

        return Unit.Value;
    }
}