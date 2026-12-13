using FluentValidation;
using GhaylProjects.Modules.Organizations.Contracts.v1;
using GhaylProjects.Modules.Organizations.Localization;
using Microsoft.Extensions.Localization;

namespace GhaylProjects.Modules.Organizations.Features.v1.SetUnitActivity;

public sealed class SetUnitActivityCommandValidator : AbstractValidator<SetUnitActivityCommand>
{
    public SetUnitActivityCommandValidator(IStringLocalizer<OrganizationsResources> localizer)
    {
        ArgumentNullException.ThrowIfNull(localizer);
        RuleFor(x => x.Id).NotEmpty().WithName(localizer["Organizations.Field.Id"]);
    }
}
