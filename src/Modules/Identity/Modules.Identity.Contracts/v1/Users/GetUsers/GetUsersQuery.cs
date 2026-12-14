using GhaylProjects.Modules.Identity.Contracts.DTOs;
using Mediator;

namespace GhaylProjects.Modules.Identity.Contracts.v1.Users.GetUsers;

public sealed record GetUsersQuery : IQuery<List<UserDto>>;