using GhaylProjects.Modules.Auditing.Contracts.Dtos;
using Mediator;

namespace GhaylProjects.Modules.Auditing.Contracts.v1.GetAuditById;

public sealed record GetAuditByIdQuery(Guid Id) : IQuery<AuditDetailDto>;