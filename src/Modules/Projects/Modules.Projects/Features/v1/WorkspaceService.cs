using System.Security.Claims;
using System.Text.Json;
using GhaylProjects.Framework.Shared.Constants;
using Finbuckle.MultiTenant.Abstractions;
using GhaylProjects.Framework.Shared.Multitenancy;
using GhaylProjects.Modules.Projects.Data;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace GhaylProjects.Modules.Projects.Features.v1;

internal sealed class WorkspaceService(
    ProjectsDbContext db,
    IMultiTenantContextAccessor<AppTenantInfo> tenant,
    IHttpContextAccessor http)
{
    private readonly string? _tenantId = tenant.MultiTenantContext.TenantInfo?.Id;

    private string? ScopedActor()
    {
        var user = http.HttpContext?.User;
        if (user?.Identity?.IsAuthenticated != true || string.IsNullOrWhiteSpace(_tenantId) ||
            !string.Equals(_tenantId, db.TenantInfo?.Id, StringComparison.Ordinal) ||
            !string.Equals(_tenantId, user.FindFirst(ClaimConstants.Tenant)?.Value, StringComparison.Ordinal))
            return null;
        var actor = user.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? user.FindFirst("sub")?.Value;
        return string.IsNullOrWhiteSpace(actor) ? null : actor;
    }

    private Task<WorkspaceRow?> LoadAsync(CancellationToken ct) =>
        db.Workspaces.SingleOrDefaultAsync(row => row.TenantId == _tenantId, ct);

    private static Workspace Decode(WorkspaceRow? row) => row is null
        ? new Workspace()
        : JsonSerializer.Deserialize<Workspace>(row.Payload) ?? throw new JsonException();

    internal async Task<IResult> ReadAsync(CancellationToken ct)
    {
        if (ScopedActor() is null) return Results.Forbid();
        var row = await LoadAsync(ct).ConfigureAwait(false);
        return Results.Ok(new { revision = row?.Revision ?? 0, data = Decode(row) });
    }

    internal async Task<IResult> ApplyAsync(long revision, Func<Workspace, string, bool> edit, CancellationToken ct)
    {
        var actor = ScopedActor();
        if (actor is null || string.IsNullOrWhiteSpace(_tenantId)) return Results.Forbid();
        var row = await LoadAsync(ct).ConfigureAwait(false);
        if ((row?.Revision ?? 0) != revision) return Results.Conflict();
        var state = Decode(row);
        if (!edit(state, actor)) return Results.UnprocessableEntity();
        var payload = JsonSerializer.Serialize(state);
        if (payload.Length > 4_000_000) return Results.UnprocessableEntity();
        if (row is null)
        {
            row = new WorkspaceRow { TenantId = _tenantId, Payload = payload };
            db.Workspaces.Add(row);
        }
        row.Payload = payload;
        row.Revision++;
        try
        {
            await db.SaveChangesAsync(ct).ConfigureAwait(false);
            return Results.Ok(new { row.Revision, data = state });
        }
        catch (DbUpdateConcurrencyException)
        {
            return Results.Conflict();
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            // Two sessions attempted the first insert for this tenant.
            return Results.Conflict();
        }
    }
}
