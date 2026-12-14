using FluentValidation;
using GhaylProjects.Modules.Workflows.Contracts.v1;

namespace GhaylProjects.Modules.Workflows.Features.v1.RevokeWorkflowDelegation;

public sealed class RevokeWorkflowDelegationCommandValidator : AbstractValidator<RevokeWorkflowDelegationCommand>
{
    public RevokeWorkflowDelegationCommandValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
    }
}
