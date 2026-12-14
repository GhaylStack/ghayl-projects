using GhaylProjects.Modules.Catalog.Contracts.Dtos;
using Mediator;

namespace GhaylProjects.Modules.Catalog.Contracts.v1.Products;

public sealed record GetProductByIdQuery(Guid ProductId) : IQuery<ProductDto>;
