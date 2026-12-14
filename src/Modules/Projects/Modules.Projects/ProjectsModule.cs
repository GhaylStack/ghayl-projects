using GhaylProjects.Modules.Organizations.Contracts;
using Asp.Versioning;
using GhaylProjects.Framework.Persistence;
using GhaylProjects.Framework.Shared.Constants;
using GhaylProjects.Framework.Shared.Identity.Authorization;
using GhaylProjects.Framework.Web.Modules;
using GhaylProjects.Modules.Projects.Contracts.Authorization;
using GhaylProjects.Modules.Projects.Data;
using GhaylProjects.Modules.Projects.Features.v1;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using System.Runtime.CompilerServices;

[assembly: InternalsVisibleTo("Projects.Tests")]
[assembly: GhaylModule(typeof(GhaylProjects.Modules.Projects.ProjectsModule), 1600)]

namespace GhaylProjects.Modules.Projects;

public sealed class ProjectsModule : IModule
{
    public void ConfigureServices(IHostApplicationBuilder builder)
    {
        ArgumentNullException.ThrowIfNull(builder);
        PermissionConstants.Register(ProjectsPermissions.All);
        builder.Services.AddHeroDbContext<ProjectsDbContext>();
        builder.Services.AddScoped<IDbInitializer, ProjectsDbInitializer>();
        builder.Services.AddScoped<WorkspaceService>();
        builder.Services.AddSingleton<IOrganizationScopePermissions, ProjectScopes>();
    }

    public void ConfigureMiddleware(IApplicationBuilder app)
    {
        // Standard host middleware handles tenant resolution and authentication.
    }

    public void MapEndpoints(IEndpointRouteBuilder endpoints)
    {
        ArgumentNullException.ThrowIfNull(endpoints);
        var versions = endpoints.NewApiVersionSet().HasApiVersion(new ApiVersion(1)).ReportApiVersions().Build();
        var group = endpoints.MapGroup("api/v{version:apiVersion}/projects")
            .WithTags("Projects").WithApiVersionSet(versions).RequireAuthorization();

        group.MapGet("/units", (IOrganizationParticipants units, CancellationToken ct) =>
            units.ListActiveUnitsAsync(ProjectsPermissions.View, ct))
            .WithName("GetProjectsUnits").RequirePermission(ProjectsPermissions.View);
        group.MapGet("/workspace", (Guid? unit, WorkspaceService service, CancellationToken ct) => service.ReadAsync(unit, ct))
            .WithName("GetProjectsWorkspace").RequirePermission(ProjectsPermissions.View);
        group.MapPost("/manage", (ManageWorkspace command, Guid? unit, WorkspaceService service, CancellationToken ct) =>
            service.ApplyAsync(command.Revision, (state, actor) => state.Manage(command, actor), unit, ProjectsPermissions.Manage, command.Action, command.Operation, command.Member, command, ct))
            .WithName("ManageProjectsWorkspace").RequirePermission(ProjectsPermissions.View, ProjectsPermissions.Manage);
        group.MapPost("/reschedule-preview", (ScheduleRequest request, Guid? unit, WorkspaceService service, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            return service.PreviewAsync(request, unit, ct);
        }).WithName("PreviewProjectsSchedule").RequirePermission(ProjectsPermissions.View, ProjectsPermissions.Update);
        group.MapPost("/update", (UpdateWorkspace command, Guid? unit, WorkspaceService service, CancellationToken ct) =>
            service.ApplyAsync(command.Revision, (state, actor) => state.Update(command, actor), unit, ProjectsPermissions.Update, command.Action, command.Operation, command.Member, command, ct))
            .WithName("UpdateProjectsWorkspace").RequirePermission(ProjectsPermissions.View, ProjectsPermissions.Update);
    }
}

internal sealed class ProjectScopes : IOrganizationScopePermissions
{
    public bool RequiresActiveMembership => true;

    public IReadOnlyCollection<string> Permissions { get; } =
        [ProjectsPermissions.View, ProjectsPermissions.Manage, ProjectsPermissions.Update];
}
