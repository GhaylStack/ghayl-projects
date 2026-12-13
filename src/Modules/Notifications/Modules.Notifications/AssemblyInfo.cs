using System.Runtime.CompilerServices;
using GhaylProjects.Framework.Web.Modules;

[assembly: GhaylModule(typeof(GhaylProjects.Modules.Notifications.NotificationsModule), 750)]
[assembly: InternalsVisibleTo("Notifications.Tests")]
[assembly: InternalsVisibleTo("Integration.Tests")]
