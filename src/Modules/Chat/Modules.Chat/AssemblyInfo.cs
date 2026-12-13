using System.Runtime.CompilerServices;
using GhaylProjects.Framework.Web.Modules;

[assembly: GhaylModule(typeof(GhaylProjects.Modules.Chat.ChatModule), 800)]
[assembly: InternalsVisibleTo("Chat.Tests")]
[assembly: InternalsVisibleTo("Integration.Tests")]
