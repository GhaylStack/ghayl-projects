using FluentValidation;
using GhaylProjects.Modules.Workflows.Contracts.v1;

namespace GhaylProjects.Modules.Workflows.Features.v1.AttachWorkflowFile;

public sealed class AttachWorkflowFileCommandValidator : AbstractValidator<AttachWorkflowFileCommand>
{
    public AttachWorkflowFileCommandValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
        RuleFor(x => x.FileId).NotEmpty();
    }
}
