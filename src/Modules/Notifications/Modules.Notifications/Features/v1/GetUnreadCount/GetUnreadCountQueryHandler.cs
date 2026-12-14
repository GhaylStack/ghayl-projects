using GhaylProjects.Framework.Core.Context;
using GhaylProjects.Framework.Core.Exceptions;
using GhaylProjects.Modules.Notifications.Contracts.v1.Queries;
using GhaylProjects.Modules.Notifications.Data;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace GhaylProjects.Modules.Notifications.Features.v1.GetUnreadCount;

public sealed class GetUnreadCountQueryHandler(
    NotificationsDbContext db,
    ICurrentUser currentUser)
    : IQueryHandler<GetUnreadCountQuery, int>
{
    public async ValueTask<int> Handle(GetUnreadCountQuery query, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(query);
        var userId = currentUser.GetUserId();
        if (userId == Guid.Empty)
        {
            throw new UnauthorizedException("no current user").Localized("Error.NoCurrentUser");
        }
        var currentUserId = userId.ToString();

        return await db.Notifications.AsNoTracking()
            .CountAsync(n => n.UserId == currentUserId && n.ReadAtUtc == null, cancellationToken)
            .ConfigureAwait(false);
    }
}
