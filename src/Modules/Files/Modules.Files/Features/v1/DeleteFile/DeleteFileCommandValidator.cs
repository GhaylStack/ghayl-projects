using FluentValidation;
using GhaylProjects.Modules.Files.Contracts.v1.Commands;

namespace GhaylProjects.Modules.Files.Features.v1.DeleteFile;

public sealed class DeleteFileCommandValidator : AbstractValidator<DeleteFileCommand>
{
    public DeleteFileCommandValidator()
    {
        RuleFor(x => x.FileAssetId).NotEmpty();
    }
}
