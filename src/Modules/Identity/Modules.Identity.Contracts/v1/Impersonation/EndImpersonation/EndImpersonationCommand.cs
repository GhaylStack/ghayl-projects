using GhaylProjects.Modules.Identity.Contracts.DTOs;
using Mediator;

namespace GhaylProjects.Modules.Identity.Contracts.v1.Impersonation.EndImpersonation;

public sealed record EndImpersonationCommand() : ICommand<TokenResponse>;
