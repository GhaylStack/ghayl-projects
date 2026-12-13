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

        group.MapGet("/workspace", (WorkspaceService service, CancellationToken ct) => service.ReadAsync(ct))
            .WithName("GetProjectsWorkspace").RequirePermission(ProjectsPermissions.View);
        group.MapPost("/manage", (ManageWorkspace command, WorkspaceService service, CancellationToken ct) =>
            service.ApplyAsync(command.Revision, (state, actor) => state.Manage(command, actor), ct))
            .WithName("ManageProjectsWorkspace").RequirePermission(ProjectsPermissions.View, ProjectsPermissions.Manage);
        group.MapPost("/update", (UpdateWorkspace command, WorkspaceService service, CancellationToken ct) =>
            service.ApplyAsync(command.Revision, (state, actor) => state.Update(command, actor), ct))
            .WithName("UpdateProjectsWorkspace").RequirePermission(ProjectsPermissions.View, ProjectsPermissions.Update);
    }
}
