using GhaylProjects.Framework.Core.Domain;
using GhaylProjects.Modules.Chat.Contracts.v1.DTOs;

namespace GhaylProjects.Modules.Chat.Domain.Events;

public sealed record ChannelCreatedDomainEvent(
    Guid ChannelId,
    ChannelType Type,
    string? Name,
    string CreatedByUserId,
    Guid EventId,
    DateTimeOffset OccurredOnUtc) : DomainEvent(EventId, OccurredOnUtc);
