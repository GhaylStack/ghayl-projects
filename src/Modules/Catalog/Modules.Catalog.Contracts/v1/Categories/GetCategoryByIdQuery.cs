using GhaylProjects.Modules.Catalog.Contracts.Dtos;
using Mediator;

namespace GhaylProjects.Modules.Catalog.Contracts.v1.Categories;

public sealed record GetCategoryByIdQuery(Guid CategoryId) : IQuery<CategoryDto>;
