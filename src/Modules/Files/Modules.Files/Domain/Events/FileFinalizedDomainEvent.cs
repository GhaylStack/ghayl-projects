using GhaylProjects.Framework.Core.Domain;
using GhaylProjects.Modules.Files.Contracts.v1.DTOs;

namespace GhaylProjects.Modules.Files.Domain.Events;

public sealed record FileFinalizedDomainEvent(
    Guid FileAssetId,
    string OwnerType,
    Guid? OwnerId,
    FileAssetStatus FinalStatus,
    Guid EventId,
    DateTimeOffset OccurredOnUtc) : DomainEvent(EventId, OccurredOnUtc);
