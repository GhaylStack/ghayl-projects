using GhaylProjects.Framework.Shared.Persistence;
using GhaylProjects.Modules.Webhooks.Contracts.Dtos;
using Mediator;

namespace GhaylProjects.Modules.Webhooks.Contracts.v1.GetWebhookDeliveries;

public sealed record GetWebhookDeliveriesQuery(Guid SubscriptionId, int PageNumber = 1, int PageSize = 10)
    : IQuery<PagedResponse<WebhookDeliveryDto>>;
