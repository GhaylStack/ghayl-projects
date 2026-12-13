using Finbuckle.MultiTenant.Abstractions;
using GhaylProjects.Framework.Shared.Multitenancy;
using GhaylProjects.Modules.Identity.Services;
using Microsoft.Extensions.DependencyInjection;
using NSubstitute;

namespace Identity.Tests.Services;

public sealed class BoundSessionTests
{
    [Fact]
    public async Task Cancellation_does_not_abandon_a_scoped_tenant_lookup()
    {
        using var cancel = CancellationTokenSource.CreateLinkedTokenSource(TestContext.Current.CancellationToken);
        var pending = new TaskCompletionSource<AppTenantInfo?>(TaskCreationOptions.RunContinuationsAsynchronously);
        var store = Substitute.For<IMultiTenantStore<AppTenantInfo>>();
        store.GetAsync("clinic").Returns(pending.Task);
        await using var provider = new ServiceCollection()
            .AddSingleton(store)
            .AddSingleton<IMultiTenantContextAccessor<AppTenantInfo>>(
                new StaticMultiTenantContextAccessor<AppTenantInfo>(new AppTenantInfo("a", "a")))
            .AddSingleton(Substitute.For<IMultiTenantContextSetter>())
            .BuildServiceProvider();

        bool invoked = false;
        var session = BoundSession.InTenantAsync(provider, "clinic", _ =>
        {
            invoked = true;
            return Task.FromResult(true);
        }, cancel.Token);
        await cancel.CancelAsync();
        session.IsCompleted.ShouldBeFalse();
        pending.SetResult(new AppTenantInfo("clinic", "clinic") { IsActive = true });
        await Should.ThrowAsync<OperationCanceledException>(async () => await session);
        invoked.ShouldBeFalse();
    }
}
