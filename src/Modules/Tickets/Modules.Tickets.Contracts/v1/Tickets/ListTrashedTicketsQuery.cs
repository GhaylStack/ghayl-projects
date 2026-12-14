using GhaylProjects.Framework.Shared.Persistence;
using GhaylProjects.Modules.Tickets.Contracts.Dtos;
using Mediator;

namespace GhaylProjects.Modules.Tickets.Contracts.v1.Tickets;

public sealed record ListTrashedTicketsQuery(int PageNumber = 1, int PageSize = 20)
    : IQuery<PagedResponse<TicketDto>>;
