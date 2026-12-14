using GhaylProjects.Framework.Shared.Identity.Authorization;
using GhaylProjects.Modules.Organizations.Contracts.Authorization;
using GhaylProjects.Modules.Organizations.Contracts.v1;
using Mediator;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;

namespace GhaylProjects.Modules.Organizations.Features.v1.SearchUnits;

public static class SearchUnitsEndpoint
{
    internal static RouteHandlerBuilder MapSearchUnitsEndpoint(this IEndpointRouteBuilder endpoints) =>
        endpoints.MapGet("/units", async ([AsParameters] SearchUnitsQuery query, IMediator mediator, CancellationToken ct) =>
            Results.Ok(await mediator.Send(query, ct).ConfigureAwait(false)))
            .WithName("SearchUnits").RequirePermission(OrganizationsPermissions.View);
}
