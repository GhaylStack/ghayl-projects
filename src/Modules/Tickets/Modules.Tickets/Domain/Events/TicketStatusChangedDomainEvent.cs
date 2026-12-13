using GhaylProjects.Framework.Core.Domain;
using GhaylProjects.Modules.Tickets.Contracts.Dtos;

namespace GhaylProjects.Modules.Tickets.Domain.Events;

public sealed record TicketStatusChangedDomainEvent(
    Guid TicketId,
    TicketStatus PreviousStatus,
    TicketStatus NewStatus,
    Guid EventId,
    DateTimeOffset OccurredOnUtc) : DomainEvent(EventId, OccurredOnUtc);
