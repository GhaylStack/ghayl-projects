using GhaylProjects.Modules.Catalog.Contracts.Dtos;
using Mediator;

namespace GhaylProjects.Modules.Catalog.Contracts.v1.Brands;

public sealed record GetBrandByIdQuery(Guid BrandId) : IQuery<BrandDto>;
