using Microsoft.AspNetCore.Identity;

namespace GhaylProjects.Modules.Identity.Domain;

[GhaylProjects.Framework.Core.StoredName("FshRoleClaim")]
public class GhaylRoleClaim : IdentityRoleClaim<string>
{
    public string? CreatedBy { get; init; }
    public DateTimeOffset CreatedOn { get; init; }
}