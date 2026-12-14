using GhaylProjects.Modules.Organizations.Authorization;
using GhaylProjects.Modules.Organizations.Contracts.v1;
using Mediator;
using Microsoft.EntityFrameworkCore;
using P = GhaylProjects.Modules.Organizations.Contracts.Authorization.OrganizationsPermissions;

namespace GhaylProjects.Modules.Organizations.Features.v1.GetUnit;

public sealed class GetUnitQueryHandler(OrganizationAccess access)
    : IQueryHandler<GetUnitQuery, UnitDto>
{
    public async ValueTask<UnitDto> Handle(GetUnitQuery query, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(query);
        var units = await access.VisibleAsync(P.View, cancellationToken).ConfigureAwait(false);
        return await UnitProjection.Select(units.Where(u => u.Id == query.Id), units)
            .SingleOrDefaultAsync(cancellationToken).ConfigureAwait(false) ?? throw OrganizationErrors.Missing();
    }
}
