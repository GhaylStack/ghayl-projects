import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/auth/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiRequestError } from "@/lib/api-client";
import { readWorkspace, saveWorkspace, type Edit } from "@/api/projects";

const panel = "min-w-0 space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4";
const choice = "block min-h-9 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-card)] px-2";
const layout = "grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3";
const field = (data: FormData, key: string) => String(data.get(key) ?? "").trim();

export function ProjectsPage() {
  const { user, permissionsHydrated } = useAuth();
  const { t } = useTranslation("projects");
  if (!permissionsHydrated || !user) return <p role="status">{t("loading")}</p>;
  if (!user.permissions.includes("Permissions.Projects.Workspace.View")) return <p role="alert">{t("denied")}</p>;
  return <Workspace key={JSON.stringify([user.tenant, user.id])} subject={[user.tenant ?? "", user.id]} permissions={user.permissions} />;
}

function Workspace({ subject, permissions }: { subject: string[]; permissions: string[] }) {
  const { t, i18n } = useTranslation("projects");
  const canManage = permissions.includes("Permissions.Projects.Workspace.Manage");
  const cache = useQueryClient();
  const queryKey = ["projects", ...subject];
  const query = useQuery({ queryKey, queryFn: readWorkspace, retry: false, refetchOnWindowFocus: false });
  const save = useMutation({
    mutationFn: saveWorkspace,
    onSuccess: result => cache.setQueryData(queryKey, result),
  });
  const [selection, select] = useState("");
  const [filter, setFilter] = useState<"all" | "blocked" | "late">("all");
  const canUpdate = permissions.includes("Permissions.Projects.Workspace.Update");
  if (query.isError) return <div role="alert">{t("loadFailed")} <Button onClick={() => void query.refetch()}>{t("retry")}</Button></div>;
  if (!query.data) return <p role="status">{t("loading")}</p>;
  const { data, revision } = query.data;
  const blocked = save.isPending || query.isFetching;
  const submit = (build: (form: FormData) => Edit) => (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    save.mutate({ revision, edit: build(new FormData(form)) }, { onSuccess: () => form.reset() });
  };
  const feedback = save.isError ? (
    <div className={panel} role="alert">
      {save.error instanceof ApiRequestError && save.error.status === 409 ? t("conflict") : t("unsaved")}
      <Button variant="outline" onClick={() => { save.reset(); void query.refetch(); }}>{t("reload")}</Button>
    </div>
  ) : <p role="status">{save.isPending ? t("saving") : save.isSuccess ? t("saved") : ""}</p>;

  const project = data.projects.find(p => p.id === selection) ?? data.projects[0];
  const initiative = data.initiatives.find(i => i.id === project?.initiativeId);
  const items = data.items.filter(item => item.projectId === project?.id);
  const notes = data.notes.filter(note => note.projectId === project?.id).reverse();
  const byId = new Map(items.map(item => [item.id, item]));
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Muscat" }).format(new Date());
  const isLate = (item: typeof items[number]) => !item.done && item.due < today;
  const isBlocked = (item: typeof items[number]) => !!item.prerequisite && !byId.get(item.prerequisite)?.done;
  const visible = items.filter(item => filter === "all" || (filter === "late" ? isLate(item) : isBlocked(item)));
  const scope = new Set(data.projects.filter(p => p.initiativeId === initiative?.id).map(p => p.id));
  const aggregate = data.items.filter(item => scope.has(item.projectId));
  const progress = (rows: typeof items) => rows.length ? <bdi>{rows.filter(i => i.done).length}/{rows.length}</bdi> : t("none");
  const title = <label>{t("name")}<Input required name="title" maxLength={140} dir="auto" /></label>;
  const owner = <label>{t("owner")}<Input required name="owner" maxLength={140} dir="auto" /></label>;
  const add = <Button disabled={blocked}>{t("add")}</Button>;

  return <main className="space-y-4 text-sm">
    <h1 className="text-2xl font-semibold">{t("heading")}</h1>
    {feedback}
    {canManage && <details className={panel} open={!data.projects.length}>
      <summary className="cursor-pointer font-semibold">{t("structure")}</summary>
      <h2>{t("initiative")}</h2>
      <form className={layout} onSubmit={submit(f => ({ route: "manage", action: "initiative", title: field(f, "title"), owner: field(f, "owner") }))}>
        {title}{owner}{add}
      </form>
      {!!data.initiatives.length && <form className={layout} onSubmit={submit(f => ({
        route: "manage", action: "project", parent: field(f, "parent"), title: field(f, "title"), owner: field(f, "owner"),
      }))}>
        <label>{t("initiative")}<select className={choice} name="parent">
          {data.initiatives.map(i => <option key={i.id} value={i.id}>{i.title} · {i.owner}</option>)}
        </select></label>
        <label>{t("project")}<Input required name="title" maxLength={140} dir="auto" /></label>{owner}{add}
      </form>}
    </details>}
    {!project ? <p>{t("empty")}</p> : <>
      <section className={panel}>
        <label>{t("project")}<select className={choice} value={project.id} onChange={e => { select(e.target.value); setFilter("all"); }}>
          {data.projects.map(p => <option value={p.id} key={p.id}>{p.title} · {p.owner}</option>)}
        </select></label>
        <p>{t("initiative")} · <bdi>{initiative?.title} — {initiative?.owner}</bdi> · {t("done")} {progress(aggregate)}</p>
        <div className="flex flex-wrap gap-2">
          {(["all", "blocked", "late"] as const).map(key => <Button key={key} variant={key === filter ? "default" : "outline"}
            aria-pressed={filter === key} onClick={() => setFilter(key)}>
            {t(key)} {key === "all" ? progress(items) : items.filter(key === "late" ? isLate : isBlocked).length}
          </Button>)}
        </div>
        {canUpdate && <form key={project.id} className={layout} onSubmit={submit(f => ({
          route: "update", action: "item", id: project.id, title: field(f, "title"), owner: field(f, "owner"), due: field(f, "due"),
        }))}>
          <label>{t("work")}<Input required name="title" maxLength={140} dir="auto" /></label>{owner}
          <label>{t("due")}<Input type="date" name="due" dir="ltr" required /></label>{add}
        </form>}
        {!visible.length && <p>{t("noMatch")}</p>}
        {visible.map(item => {
          const dependency = byId.get(item.prerequisite ?? "");
          return <article key={item.id} className={panel}>
            <h3 className="font-semibold"><bdi>{item.title}</bdi> · <bdi>{item.owner}</bdi></h3>
            <p><bdi>{new Date(item.due + "T00:00:00Z").toLocaleDateString(i18n.language, { timeZone: "UTC" })}</bdi>
              {" · "}{item.done ? t("done") : isLate(item) ? t("late") : t("open")}</p>
            {dependency && <p>{isBlocked(item) ? t("blocked") : t("dependency")} · <bdi>{dependency.title} — {dependency.owner}</bdi></p>}
            {canUpdate && !item.done && <div className={layout}>
              <label>{t("dependency")}<select className={choice} disabled={blocked} value={item.prerequisite ?? ""}
                onChange={e => save.mutate({ revision, edit: { route: "update", action: "link", id: item.id, prerequisite: e.target.value || null } })}>
                <option value="">{t("independent")}</option>
                {items.filter(i => i.id !== item.id).map(i => <option key={i.id} value={i.id}>{i.title}</option>)}
              </select></label>
              <Button disabled={blocked || isBlocked(item)} onClick={() => save.mutate({ revision, edit: { route: "update", action: "complete", id: item.id } })}>{t("complete")}</Button>
            </div>}
          </article>;
        })}
      </section>
      <section className={panel}>
        <h2 className="font-semibold">{t("health")} · {notes[0] ? t(notes[0].health) : t("unreported")}</h2>
        {canManage && <form key={project.id} className={layout} onSubmit={submit(f => ({
          route: "manage", action: "health", parent: project.id, owner: field(f, "health"), title: field(f, "note"),
        }))}>
          <label>{t("health")}<select className={choice} name="health">
            <option value="onTrack">{t("onTrack")}</option><option value="atRisk">{t("atRisk")}</option>
          </select></label>
          <label>{t("note")}<Input required name="note" maxLength={140} dir="auto" /></label>{add}
        </form>}
        {notes.map((note, index) => <p key={notes.length - index} className="break-words">
          {t(note.health)} · <bdi>{note.note}</bdi> · <bdi>{note.author}</bdi> · {new Date(note.recorded).toLocaleString(i18n.language)}
        </p>)}
      </section>
    </>}
  </main>;
}
