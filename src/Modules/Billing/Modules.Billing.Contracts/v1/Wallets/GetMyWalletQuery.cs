using GhaylProjects.Modules.Billing.Contracts.Dtos;
using Mediator;

namespace GhaylProjects.Modules.Billing.Contracts.v1.Wallets;

public sealed record GetMyWalletQuery : IQuery<WalletDto>;
