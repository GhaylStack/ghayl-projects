using GhaylProjects.Modules.Identity.Contracts.Services;
using GhaylProjects.Framework.Eventing.Abstractions;
using GhaylProjects.Framework.Web.Realtime;
using GhaylProjects.Modules.Notifications.Data;
using GhaylProjects.Modules.Notifications.Domain;
using GhaylProjects.Modules.Workflows.Contracts.Events;
using Microsoft.AspNetCore.SignalR;

namespace GhaylProjects.Modules.Notifications.IntegrationEventHandlers;

public sealed class WorkflowNotificationEventHandler(NotificationsDbContext db, IHubContext<AppHub> hub, IMobileNotificationDelivery? push = null)
    : IIntegrationEventHandler<WorkflowNotificationEvent>
{
    public async Task HandleAsync(WorkflowNotificationEvent @event, CancellationToken ct = default)
    {
        ArgumentNullException.ThrowIfNull(@event);
        var item = Notification.Create(@event.RecipientId.ToString(), "workflow.decision", "Workflow request updated",
            @event.Action, $"/workflows/requests/{@event.RequestId}", @event.Source,
            new { @event.RequestId, @event.Action, @event.Revision }, @event.Id);
        await NotificationDelivery.DeliverAsync(db, hub, @event.TenantId, item, ct, push).ConfigureAwait(false);
    }
}
