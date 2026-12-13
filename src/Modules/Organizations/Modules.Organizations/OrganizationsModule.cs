using GhaylProjects.Modules.Reporting.Contracts;
using GhaylProjects.Modules.Organizations.Reporting;
using GhaylProjects.Modules.Organizations.Features.v1.RevokeScopeGrant;
using GhaylProjects.Modules.Organizations.Features.v1.AddScopeGrant;
using GhaylProjects.Modules.Organizations.Features.v1.EndMembership;
using GhaylProjects.Modules.Organizations.Features.v1.AddMembership;
using GhaylProjects.Modules.Organizations.Features.v1.SetUnitActivity;
using GhaylProjects.Modules.Organizations.Features.v1.MoveUnit;
using GhaylProjects.Modules.Organizations.Features.v1.UpdateUnit;
using GhaylProjects.Modules.Organizations.Features.v1.CreateUnit;
using GhaylProjects.Modules.Organizations.Features.v1.SaveUnitType;
using GhaylProjects.Modules.Organizations.Features.v1.GetUnitHistory;
using GhaylProjects.Modules.Organizations.Features.v1.GetScopeGrants;
using GhaylProjects.Modules.Organizations.Features.v1.GetMemberships;
using GhaylProjects.Modules.Organizations.Features.v1.GetUnit;
using GhaylProjects.Modules.Organizations.Features.v1.GetUnitTree;
using GhaylProjects.Modules.Organizations.Features.v1.SearchUnits;
using GhaylProjects.Modules.Organizations.Features.v1.ListUnitTypes;
using GhaylProjects.Modules.Organizations.Features.v1.GetOrganizationCapabilities;
using Asp.Versioning;
using GhaylProjects.Framework.Persistence;
using GhaylProjects.Framework.Shared.Constants;
using GhaylProjects.Framework.Web.Modules;
using GhaylProjects.Modules.Organizations.Authorization;
using GhaylProjects.Modules.Organizations.Contracts;
using GhaylProjects.Modules.Organizations.Contracts.Authorization;
using GhaylProjects.Modules.Organizations.Data;
using GhaylProjects.Modules.Organizations.Features;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

[assembly: GhaylModule(typeof(GhaylProjects.Modules.Organizations.OrganizationsModule), 900)]

namespace GhaylProjects.Modules.Organizations;

public sealed class OrganizationsModule : IModule
{
    public void ConfigureServices(IHostApplicationBuilder builder)
    {
        ArgumentNullException.ThrowIfNull(builder);
        builder.Services.AddScoped<IReportDirectoryScope, DirectoryScope>();
        PermissionConstants.Register(OrganizationsPermissions.All);
        builder.Services.AddHeroDbContext<OrganizationsDbContext>();
        builder.Services.AddScoped<IDbInitializer, OrganizationsDbInitializer>();
        builder.Services.AddScoped<OrganizationAccess>();
        builder.Services.AddScoped<IOrganizationAccess>(sp => sp.GetRequiredService<OrganizationAccess>());
        builder.Services.AddScoped<IOrganizationDuty>(sp => sp.GetRequiredService<OrganizationAccess>());
        builder.Services.AddScoped<IOrganizationParticipants>(sp => sp.GetRequiredService<OrganizationAccess>());
        builder.Services.AddScoped<OrganizationWriter>();
        builder.Services.AddHealthChecks().AddDbContextCheck<OrganizationsDbContext>("db:organizations");
    }

    public void ConfigureMiddleware(IApplicationBuilder app) { }

    public void MapEndpoints(IEndpointRouteBuilder endpoints)
    {
        ArgumentNullException.ThrowIfNull(endpoints);
        var versionSet = endpoints.NewApiVersionSet().HasApiVersion(new ApiVersion(1)).ReportApiVersions().Build();
        var group = endpoints.MapGroup("api/v{version:apiVersion}/organizations")
            .WithTags("Organizations").WithApiVersionSet(versionSet).RequireAuthorization();

        group.MapGetOrganizationCapabilitiesEndpoint();
        group.MapListUnitTypesEndpoint();
        group.MapSearchUnitsEndpoint();
        group.MapGetUnitTreeEndpoint();
        group.MapGetUnitEndpoint();
        group.MapGetMembershipsEndpoint();
        group.MapGetScopeGrantsEndpoint();
        group.MapGetUnitHistoryEndpoint();
        group.MapSetUnitTypeEndpoint();
        group.MapCreateUnitEndpoint();
        group.MapUpdateUnitEndpoint();
        group.MapSetUnitParentEndpoint();
        group.MapSetUnitActivityEndpoint();
        group.MapAddMembershipEndpoint();
        group.MapEndMembershipEndpoint();
        group.MapAddScopeGrantEndpoint();
        group.MapRevokeScopeGrantEndpoint();
    }
}
