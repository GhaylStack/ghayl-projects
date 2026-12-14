using FluentValidation;
using GhaylProjects.Modules.Multitenancy.Contracts.v1.ChangeTenantActivation;

namespace GhaylProjects.Modules.Multitenancy.Features.v1.ChangeTenantActivation;

internal sealed class ChangeTenantActivationCommandValidator : AbstractValidator<ChangeTenantActivationCommand>
{
    public ChangeTenantActivationCommandValidator() =>
       RuleFor(t => t.TenantId)
           .NotEmpty();
}