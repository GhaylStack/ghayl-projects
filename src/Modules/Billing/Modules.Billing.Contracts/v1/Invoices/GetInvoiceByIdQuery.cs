using GhaylProjects.Modules.Billing.Contracts.Dtos;
using Mediator;

namespace GhaylProjects.Modules.Billing.Contracts.v1.Invoices;

public sealed record GetInvoiceByIdQuery(Guid InvoiceId) : IQuery<InvoiceDto>;
