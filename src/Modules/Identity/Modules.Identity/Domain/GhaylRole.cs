using Microsoft.AspNetCore.Identity;

namespace GhaylProjects.Modules.Identity.Domain;

[GhaylProjects.Framework.Core.StoredName("FshRole")]
public class GhaylRole : IdentityRole
{
    public string? Description { get; set; }

    public GhaylRole(string name, string? description = null)
        : base(name)
    {
        ArgumentNullException.ThrowIfNull(name);

        Description = description;
        NormalizedName = name.ToUpperInvariant();
    }
}