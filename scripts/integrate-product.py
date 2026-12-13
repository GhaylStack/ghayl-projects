"""Integrate this overlay into a generated v1.1.0 application, idempotently."""
from pathlib import Path
import re

app = "GhaylProjects"
module = "Projects"
dashboard = Path("clients/dashboard/src")


def insert(path, anchor, addition):
    source = path.read_text()
    if addition in source:
        return
    if source.count(anchor) != 1:
        raise ValueError(f"Expected one {anchor!r} in {path}")
    path.write_text(source.replace(anchor, addition + anchor))


for host in ("Api", "DbMigrator", "Migrations.PostgreSQL"):
    name = f"{app}.{host}"
    folder = Path("src/Host") / name
    files = [folder / f"{name}.csproj"]
    if host != "Migrations.PostgreSQL":
        files.append(folder / "Program.cs")
    for path in files:
        source = path.read_text()
        lines = [line for line in source.splitlines(True) if
                 ("Modules.Catalog" in line or "typeof(CatalogModule)" in line)]
        if not lines:
            raise ValueError(f"No module registration in {path}")
        for line in lines:
            # Projects has direct endpoints and no Mediator messages. Keep module discovery.
            if path.name == "Program.cs" and "typeof(GhaylProjects.Modules.Catalog." in line:
                continue
            insert(path, line, line.replace("Catalog", module))

sln = Path("src") / f"{app}.slnx"
match = re.search(r'  <Folder Name="/Modules/Catalog/">.*?</Folder>\n', sln.read_text(), re.S)
if not match:
    raise ValueError("Catalog solution folder missing")
insert(sln, match[0], match[0].replace("Catalog", module))
anchor = '    <Project Path="Tests/Catalog.Tests/Catalog.Tests.csproj" />\n'
insert(sln, anchor, anchor.replace("Catalog", module))
insert(dashboard / "routes.tsx", "const BrandsPage =", 'const ProjectsPage = lazyNamed(() => import("@/pages/projects/page"), "ProjectsPage", ["projects"]);\n')
insert(dashboard / "routes.tsx", '          { path: "tickets",', '          { path: "projects", element: withSuspense(<ProjectsPage />) },\n')
insert(dashboard / "i18n.ts", "  catalog: () =>", '  projects: () => import("@/locales/en-US/projects.json"),\n')
insert(dashboard / "components/layout/nav-data.ts", '  { to: "/chat",',
       '  { to: "/projects", labelKey: "nav.projects", icon: Layers, perm: "Permissions.Projects.Workspace.View" },\n')
for locale, title in (("en-US", "Ghayl Projects"), ("ar-OM", "غيل للمشاريع")):
    insert(dashboard / f"locales/{locale}/common.json", '  "nav.workflows":', f'  "nav.projects": "{title}",\n')
