using GhaylProjects.Modules.Identity.Contracts.DTOs;
using Mediator;

namespace GhaylProjects.Modules.Identity.Contracts.v1.Sessions.GetMySessions;

public sealed record GetMySessionsQuery : IQuery<List<UserSessionDto>>;