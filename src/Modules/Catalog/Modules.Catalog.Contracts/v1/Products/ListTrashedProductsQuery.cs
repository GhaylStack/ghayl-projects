using GhaylProjects.Framework.Shared.Persistence;
using GhaylProjects.Modules.Catalog.Contracts.Dtos;
using Mediator;

namespace GhaylProjects.Modules.Catalog.Contracts.v1.Products;

public sealed record ListTrashedProductsQuery(int PageNumber = 1, int PageSize = 20)
    : IQuery<PagedResponse<ProductDto>>;
