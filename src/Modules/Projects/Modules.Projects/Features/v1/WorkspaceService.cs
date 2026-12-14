using System.Security.Cryptography;
using GhaylProjects.Framework.Core.Exceptions;
using GhaylProjects.Modules.Identity.Contracts.Services;
using GhaylProjects.Modules.Organizations.Contracts;
using GhaylProjects.Modules.Projects.Contracts.Authorization;
using GhaylProjects.Framework.Core.Context;
using System.Text.Json;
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
    ICurrentUser user,
    IOrganizationParticipants units,
    IUserProfileService profiles)
{
    private readonly string? _tenantId = tenant.MultiTenantContext.TenantInfo?.Id;

    private string? ScopedActor()
    {
        if (!user.IsAuthenticated() || string.IsNullOrWhiteSpace(_tenantId) ||
            !string.Equals(_tenantId, db.TenantInfo?.Id, StringComparison.Ordinal) ||
            !string.Equals(_tenantId, user.GetTenant(), StringComparison.Ordinal))
            return null;
        var actor = user.GetUserId();
        return actor == Guid.Empty ? null : actor.ToString();
    }

    private async Task<bool> AllowedAsync(Guid? unit, string actor, string permission, CancellationToken ct)
    {
        // No unit denotes the original, explicitly shared tenant portfolio.
        if (unit is null) return true;
        if (unit == Guid.Empty || !Guid.TryParse(actor, out var subject)) return false;
        return await units.IsActiveUnitAsync(unit.Value, ct).ConfigureAwait(false) &&
            await units.HasScopeAsync(subject, unit.Value, ProjectsPermissions.View, ct).ConfigureAwait(false) &&
            (permission == ProjectsPermissions.View ||
                await units.HasScopeAsync(subject, unit.Value, permission, ct).ConfigureAwait(false));
    }

    private async Task<bool> ActiveOwnerAsync(Guid member, Guid unit, CancellationToken ct)
    {
        if (!await units.IsActiveMemberAsync(member, unit, ct).ConfigureAwait(false)) return false;
        try
        {
            return (await profiles.GetAsync(member.ToString(), ct).ConfigureAwait(false)).IsActive;
        }
        catch (NotFoundException)
        {
            return false;
        }
    }

    private Task<WorkspaceRow?> LoadAsync(Guid unit, CancellationToken ct) =>
        db.Workspaces.SingleOrDefaultAsync(row => row.TenantId == _tenantId && row.UnitId == unit, ct);

    private static Workspace Decode(WorkspaceRow? row) => row is null
        ? new Workspace()
        : JsonSerializer.Deserialize<Workspace>(row.Payload) ?? throw new JsonException();

    internal async Task<IResult> ReadAsync(Guid? unit, CancellationToken ct)
    {
        if (ScopedActor() is not { } actor || !await AllowedAsync(unit, actor, ProjectsPermissions.View, ct).ConfigureAwait(false)) return Results.Forbid();
        var row = await LoadAsync(unit.GetValueOrDefault(), ct).ConfigureAwait(false);
        return Snapshot(row);
    }

    internal async Task<IResult> PreviewAsync(ScheduleRequest request, Guid? unit, CancellationToken ct)
    {
        if (ScopedActor() is not { } actor || !await AllowedAsync(unit, actor, ProjectsPermissions.Update, ct).ConfigureAwait(false))
            return Results.Forbid();
        var row = await LoadAsync(unit.GetValueOrDefault(), ct).ConfigureAwait(false);
        if (row is null || request.Revision != row.Revision) return Results.Conflict();
        var plan = Decode(row).PreviewSchedule(request.Id);
        if (!await AllowedAsync(unit, actor, ProjectsPermissions.Update, ct).ConfigureAwait(false)) return Results.Forbid();
        return Results.Ok(plan);
    }

    private static IResult Snapshot(WorkspaceRow? row) => Decode(row).View() is { } data
        ? Results.Ok(new { revision = row?.Revision ?? 0, data })
        : Results.UnprocessableEntity();

    internal async Task<IResult> ApplyAsync(long revision, Func<Workspace, string, bool> edit,
        Guid? unit, string permission, string action, Guid? operation = null, Guid? member = null, object? request = null, CancellationToken ct = default)
    {
        var actor = ScopedActor();
        if (actor is null || string.IsNullOrWhiteSpace(_tenantId)) return Results.Forbid();

        // OrganizationWriter takes the exclusive side of this tenant lock. Check
        // scoped grants and membership only after queued revocations have committed.
        async Task<bool> LockAndAuthorizeAsync()
        {
            if (unit is null) return true;
            await db.Database.ExecuteSqlAsync(
                $"SELECT pg_advisory_xact_lock_shared(hashtextextended({_tenantId}, 4104))", ct).ConfigureAwait(false);
            return await AllowedAsync(unit, actor, permission, ct).ConfigureAwait(false);
        }

        await using var transaction = unit.HasValue
            ? await db.Database.BeginTransactionAsync(ct).ConfigureAwait(false) : null;
        if (!await LockAndAuthorizeAsync().ConfigureAwait(false)) return Results.Forbid();
        if (operation is not Guid operationId || operationId == Guid.Empty) return Results.UnprocessableEntity();
        var row = await LoadAsync(unit.GetValueOrDefault(), ct).ConfigureAwait(false);
        var fingerprint = Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(request)));
        async Task<IResult?> ReplayAsync()
        {
            var previous = await db.Changes.AsNoTracking().SingleOrDefaultAsync(x => x.TenantId == _tenantId &&
                x.UnitId == unit.GetValueOrDefault() && x.Operation == operationId, ct).ConfigureAwait(false);
            if (previous is null) return null;
            if (previous.Actor != actor || previous.Action != action || previous.Fingerprint != fingerprint)
                return Results.Conflict();
            // The winner may have committed after LoadAsync. Never echo a losing tracked edit.
            var committed = await db.Workspaces.AsNoTracking().SingleOrDefaultAsync(x =>
                x.TenantId == _tenantId && x.UnitId == unit.GetValueOrDefault(), ct).ConfigureAwait(false);
            return committed is not null && committed.Revision >= previous.Revision
                ? Snapshot(committed) : Results.Conflict();
        }
        if (await ReplayAsync().ConfigureAwait(false) is { } replay) return replay;
        if (member.HasValue && (unit is null ||
            !await ActiveOwnerAsync(member.Value, unit.Value, ct).ConfigureAwait(false)))
            return Results.UnprocessableEntity();
        if ((row?.Revision ?? 0) != revision) return Results.Conflict();
        var state = Decode(row);
        var target = (request as UpdateWorkspace)?.Id ?? (request as ManageWorkspace)?.Id;
        var scheduled = (request as UpdateWorkspace)?.ApprovedMoves?.Where(m => m is not null).Select(m => m.Id).ToHashSet();
        object? ExistingRecord() => action switch
        {
            "reschedule" when scheduled is not null => state.Items.Where(x => scheduled.Contains(x.Id)).ToArray(),
            "calendar" => state.Calendars.Find(c => c.Id == target),
            "movePortfolio" => state.Portfolios.Find(p => p.Id == target),
            "assignPortfolio" => state.Initiatives.Find(i => i.Id == target),
            "revise" or "link" or "start" or "complete" => state.Items.Find(x => x.Id == target),
            _ => null
        };
        var before = ExistingRecord();
        if (!edit(state, actor)) return Results.UnprocessableEntity();
        object? after = action switch
        {
            "initiative" => state.Initiatives[^1],
            "project" => state.Projects[^1],
            "health" => state.Notes[^1],
            "measure" => state.Measurements[^1],
            "item" => state.Items[^1],
            "portfolio" => state.Portfolios[^1],
            "calendar" when target is null => state.Calendars[^1],
            "scenario" => state.Scenarios[^1],
            _ => ExistingRecord()
        };
        var payload = JsonSerializer.Serialize(state);
        if (payload.Length > 4_000_000 || state.View() is not { } data) return Results.UnprocessableEntity();
        if (row is null)
        {
            row = new WorkspaceRow { TenantId = _tenantId, UnitId = unit.GetValueOrDefault(), Payload = payload };
            db.Workspaces.Add(row);
        }
        db.Changes.Add(new WorkspaceChange
        {
            TenantId = _tenantId, UnitId = unit.GetValueOrDefault(), Revision = revision + 1,
            Operation = operationId, Actor = actor, Action = action, Recorded = DateTimeOffset.UtcNow,
            Fingerprint = fingerprint, Previous = before is null ? null : JsonSerializer.Serialize(before),
            Result = JsonSerializer.Serialize(after)
        });
        row.Payload = payload;
        row.Revision++;
        try
        {
            await db.SaveChangesAsync(ct).ConfigureAwait(false);
            if (transaction is not null) await transaction.CommitAsync(ct).ConfigureAwait(false);
            return Results.Ok(new { row.Revision, data });
        }
        catch (DbUpdateException ex) when (ex is DbUpdateConcurrencyException ||
            ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            if (transaction is not null)
                await transaction.RollbackAsync(ct).ConfigureAwait(false);
            // A revocation can win the gap between rollback and the retry read.
            await using var retry = unit.HasValue
                ? await db.Database.BeginTransactionAsync(ct).ConfigureAwait(false) : null;
            if (!await LockAndAuthorizeAsync().ConfigureAwait(false)) return Results.Forbid();
            return await ReplayAsync().ConfigureAwait(false) ?? Results.Conflict();
        }
    }
}
