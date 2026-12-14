import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/auth/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiRequestError } from "@/lib/api-client";
import { previewSchedule, readUnits, readWorkspace, saveWorkspace, type Edit, type Item } from "@/api/projects";

import { choice, layout, field, panel } from "./fields";
import { Gantt } from "./gantt";
import { Blockers } from "./blockers";
import { Planning, EstimateFields } from "./planning";

const muscatDay = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Muscat" }).format(new Date());

export function ProjectsPage() {
  const { user, permissionsHydrated } = useAuth();
  const { t } = useTranslation("projects");
  if (!permissionsHydrated || !user) return <p role="status">{t("loading")}</p>;
  if (!user.permissions.includes("Permissions.Projects.Workspace.View")) return <p role="alert">{t("denied")}</p>;
  return <Portfolio key={JSON.stringify([user.tenant, user.id])} subject={[user.tenant ?? "", user.id]} permissions={user.permissions} />;
}

type Access = { subject: string[]; permissions: string[] };
const filters = ["all", "blocked", "late", "active", "milestone"] as const;
type Filter = typeof filters[number];

function Portfolio({ subject, permissions }: Access) {
  const { t, i18n } = useTranslation("projects");
  const [unit, switchUnit] = useState("");
  const units = useQuery({
    queryKey: ["project-units", ...subject], queryFn: readUnits, retry: false, gcTime: 0,
    refetchInterval: unit ? 30_000 : false, refetchOnWindowFocus: "always",
  });
  const unavailable = !!unit && (units.isError || !units.data?.some(u => u.id === unit));
  return <main className="min-w-0 space-y-4 text-sm [overflow-wrap:anywhere]">
    <h1 className="text-2xl font-semibold">{t("heading")}</h1>
    <label>{t("scope")}<select className={choice} value={unit} onChange={e => switchUnit(e.target.value)}>
      <option value="">{t("shared")}</option>
      {unavailable && <option value={unit} disabled>{t("denied")}</option>}
      {!units.isError && units.data?.map(u => <option key={u.id} value={u.id}>{i18n.language.startsWith("ar") && u.arabicName || u.name}</option>)}
    </select></label>
    {units.isError && <p role="alert">{t("loadFailed")} <Button onClick={() => void units.refetch()}>{t("retry")}</Button></p>}
    {unavailable ? <p role="alert">{t("denied")}</p> :
      <Workspace key={unit} unit={unit} permissions={permissions} subject={subject} />}
  </main>;
}

function Workspace({ subject, permissions, unit }: Access & { unit: string }) {
  const { t, i18n } = useTranslation("projects");
  const canManage = permissions.includes("Permissions.Projects.Workspace.Manage");
  const cache = useQueryClient();
  const queryKey = ["projects", ...subject, unit];
  const refreshUnitsOnDenial = (error: unknown) => {
    if (unit && error instanceof ApiRequestError && error.status === 403) {
      void cache.invalidateQueries({ queryKey: ["project-units", ...subject] });
    }
  };
  const query = useQuery({
    queryKey, retry: false, gcTime: 0,
    queryFn: async () => {
      try {
        return await readWorkspace(unit);
      } catch (error) {
        refreshUnitsOnDenial(error);
        throw error;
      }
    },
  });
  const save = useMutation({
    mutationFn: (change: { revision: number; edit: Edit; operation: string }) => saveWorkspace({ unit, ...change }),
    onSuccess: result => cache.setQueryData(queryKey, result),
    onError: error => {
      if (unit && error instanceof ApiRequestError && error.status === 403) {
        refreshUnitsOnDenial(error);
        void query.refetch();
      }
    },
  });
  const [draft, resetDraft] = useState(0);
  const [selection, select] = useState("");
  const preference = JSON.stringify(queryKey);
  const [filter, setFilter] = useState<Filter>(() => filters.find(k => k === localStorage.getItem(preference)) ?? "all");
  const [remembered, remember] = useState(false);
  const [editing, edit] = useState("");
  const [search, find] = useState("");
  const [today, setToday] = useState(muscatDay);
  useEffect(() => {
    const refresh = () => setToday(muscatDay());
    const nextDay = Date.parse(today + "T00:00:00+04:00") + 86400000;
    const timer = window.setTimeout(refresh, Math.max(0, nextDay - Date.now()));
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [today]);
  // Invalidate outstanding exports on a view change, including unmount on access loss.
  const exportVersion = useRef(0);
  useLayoutEffect(() => () => { exportVersion.current++; }, [selection, filter, search, query.data, query.isError]);
  const canUpdate = permissions.includes("Permissions.Projects.Workspace.Update");
  if (query.isError) return <div role="alert">{t("loadFailed")} <Button onClick={() => void query.refetch()}>{t("retry")}</Button></div>;
  if (!query.data) return <p role="status">{t("loading")}</p>;
  const { data, revision } = query.data;
  const blocked = save.isPending || query.isFetching || save.isError;
  const submit = (build: (form: FormData) => Edit) => (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const edit = build(new FormData(form));
    save.mutate({ operation: crypto.randomUUID(), revision, edit }, { onSuccess: () => {
      form.reset();
      if (edit.action === "item") resetDraft(n => n + 1);
    } });
  };
  const invalidPlan = save.error instanceof ApiRequestError && [400, 422].includes(save.error.status) &&
    (["calendar", "portfolio", "movePortfolio", "assignPortfolio", "scenario", "reschedule"].includes(save.variables?.edit.action ?? "") ||
      !!(save.variables && "resourceId" in save.variables.edit));
  const feedback = save.isError ? (
    <div className={panel} role="alert" tabIndex={-1} ref={node => { node?.focus(); }}>
      {save.error instanceof ApiRequestError && save.error.status === 409 ? t("conflict") : invalidPlan ? t("invalidPlan") : t("unsaved")}
      {save.variables && !(save.error instanceof ApiRequestError) &&
        <Button onClick={() => save.mutate(save.variables)}>{t("retry")}</Button>}
      <Button variant="outline" onClick={() => { save.reset(); void query.refetch(); }}>{t("reload")}</Button>
    </div>
  ) : <p role="status">{save.isPending ? t("saving") : save.isSuccess ? t("saved") : ""}</p>;

  const calendars = new Map(data.calendars?.map(c => [c.id, c]));
  const estimate = (form: FormData, item?: Item) => {
    const resourceId = field(form, "resourceId");
    if (resourceId) return { resourceId, estimateHours: Number(field(form, "estimateHours")) };
    return item?.resourceId ? { estimateHours: 0 } : {};
  };
  const focusTask = (task: Item) => {
    select(task.projectId); setFilter("all"); find(""); edit(""); remember(false);
    requestAnimationFrame(() => document.getElementById("task-" + task.id)?.focus());
  };
  const project = data.projects.find(p => p.id === selection) ?? data.projects[0];
  const initiative = data.initiatives.find(i => i.id === project?.initiativeId);
  const items = data.items.filter(item => item.projectId === project?.id);
  const notes = data.notes.filter(note => note.projectId === project?.id).reverse();
  const byId = new Map(data.items.map(item => [item.id, item]));
  const isLate = (item: typeof items[number]) => !item.done && item.due < today;
  const isBlocked = (item: typeof items[number]) => !!item.prerequisite && !byId.get(item.prerequisite)?.done;
  const matches = (item: Item, key: Filter) => key === "all" || (key === "late" ? isLate(item) :
    key === "blocked" ? isBlocked(item) : item[key]);
  const visible = items.filter(item => matches(item, filter) &&
    [item.title, item.owner, item.phase].some(v => v?.toLowerCase().includes(search.trim().toLowerCase())));
  const scheduled = [...visible].sort((a, b) => a.due.localeCompare(b.due));
  const download = async (planning = false) => {
    const version = ++exportVersion.current;
    const fresh = await query.refetch();
    if (version !== exportVersion.current || !fresh.isSuccess || fresh.data.revision !== revision) return;
    // Query structural sharing preserves the reference only for an unchanged snapshot.
    // A restored portfolio can have different contents at the same revision.
    if (fresh.data.data !== data ||
        today !== muscatDay()) return;

    const report = planning ? {
      initiatives: data.initiatives, projects: data.projects, items: data.items.filter(i => i.resourceId),
      calendars: data.calendars, loads: data.loads, scenarios: data.scenarios, portfolios: data.portfolios, rollups: data.rollups,
    } : { initiative, project, items: visible, notes, measurements: data.measurements?.filter(m => m.initiativeId === initiative?.id) };
    const file = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), revision, ...report }, null, 2)], { type: "application/json" });
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(file);
    anchor.download = planning ? "ghayl-planning.json" : "ghayl-projects.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
  };
  const scope = new Set(data.projects.filter(p => p.initiativeId === initiative?.id).map(p => p.id));
  const aggregate = data.items.filter(item => scope.has(item.projectId));
  const progress = (rows: Item[]) => {
    const done = rows.filter(i => i.done).length;
    return rows.length ? <bdi>{done}/{rows.length} ({Math.round(100 * done / rows.length)}%)</bdi> : t("none");
  };
  const variance = (item: Item) => item.baseline && item.baseline !== item.due &&
    <> · {t("baseline")} <bdi>{item.baseline}</bdi> · {t("variance")} <bdi>{(Date.parse(item.due) - Date.parse(item.baseline)) / 86400000}</bdi></>;
  const member = (id?: string) => unit && <label>{t("member")}<Input name="member" dir="ltr" defaultValue={id} pattern="[a-fA-F0-9]{8}(-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}" /></label>;
  const title = <label>{t("name")}<Input required name="title" maxLength={140} dir="auto" /></label>;
  const owner = <label>{t("owner")}<Input required name="owner" maxLength={140} dir="auto" /></label>;
  const add = <Button disabled={blocked}>{t("add")}</Button>;

  return <div className="space-y-4">
    {feedback}
    {canManage && <details className={panel} open={!data.projects.length}>
      <summary className="cursor-pointer font-semibold">{t("structure")}</summary>
      <h2>{t("initiative")}</h2>
      <form className={layout} onSubmit={submit(f => ({ route: "manage", action: "initiative", objective: field(f, "objective"), member: field(f, "member") || undefined, title: field(f, "title"), owner: field(f, "owner") }))}>
        {title}<label>{t("objective")}<Input name="objective" required maxLength={140} dir="auto" /></label>{owner}{member()}{add}
      </form>
      {!!data.initiatives.length && <form className={layout} onSubmit={submit(f => ({
        route: "manage", action: "project", member: field(f, "member") || undefined, parent: field(f, "parent"), title: field(f, "title"), owner: field(f, "owner"),
      }))}>
        <label>{t("initiative")}<select className={choice} name="parent">
          {data.initiatives.map(i => <option key={i.id} value={i.id}>{i.title} · {i.owner}</option>)}
        </select></label>
        <label>{t("project")}<Input required name="title" maxLength={140} dir="auto" /></label>{owner}{member()}{add}
      </form>}
    </details>}
    <Planning download={() => void download(true)} data={data} canManage={canManage} blocked={blocked} submit={submit} unit={unit} />
    {!project ? <p>{t("empty")}</p> : <>
      <Blockers data={data} today={today} focusTask={focusTask} />
      <section className={panel}>
        <label>{t("project")}<select className={choice} value={project.id} onChange={e => { select(e.target.value); find(""); edit(""); }}>
          {data.projects.map(p => <option value={p.id} key={p.id}>{p.title} · {p.owner}</option>)}
        </select></label>
        {project.member && <p><bdi>{project.member}</bdi></p>}
        <p>{t("initiative")} · <bdi>{initiative?.title} — {initiative?.objective} · {initiative?.owner} {initiative?.member}</bdi> · {t("done")} {progress(aggregate)}
          {" · "}{t("blocked")} {aggregate.filter(isBlocked).length} · {t("late")} {aggregate.filter(isLate).length}</p>
        <details>
          <summary className="cursor-pointer font-semibold">{t("report")}</summary>
          {data.projects.filter(p => scope.has(p.id)).map(p => {
            const rows = aggregate.filter(i => i.projectId === p.id);
            const latest = data.notes.findLast(n => n.projectId === p.id);
            return <div key={p.id} className="flex flex-wrap items-center gap-2 py-2">
              <bdi>{p.title} · {p.owner}</bdi>{progress(rows)}{latest ? t(latest.health) : t("unreported")}
              {(["blocked", "late"] as const).map(k => <Button key={k} variant="outline" onClick={() => {
                select(p.id); setFilter(k); find(""); edit("");
              }}>{t(k)} {rows.filter(i => matches(i, k)).length}</Button>)}
            </div>;
          })}
        </details>
        <details>
          <summary className="cursor-pointer font-semibold">{t("measure")}</summary>
          {data.measurements?.filter(m => m.initiativeId === initiative?.id).map((m, i) =>
            <p key={i}><bdi>{m.title} ({m.unit})</bdi> · {t("baseline")} {m.baseline} · {t("current")} {m.current}
              {" · "}{t("target")} {m.target} · <bdi>{m.observed}</bdi></p>)}
          {canManage && initiative && <form key={initiative.id} className={layout} onSubmit={submit(f => ({
            route: "manage", action: "measure", parent: initiative.id, title: field(f, "title"), owner: field(f, "unit"),
            baseline: Number(field(f, "baseline")), current: Number(field(f, "current")), target: Number(field(f, "target")),
            observed: field(f, "observed"),
          }))}>
            <label>{t("indicator")}<Input name="title" required maxLength={140} /></label>
            <label>{t("unit")}<Input name="unit" required maxLength={140} /></label>
            {(["baseline", "current", "target"] as const).map(k => <label key={k}>{t(k)}<Input type="number" step="any" name={k} required /></label>)}
            <label>{t("observed")}<Input type="date" name="observed" dir="ltr" max={today} required /></label>{add}
          </form>}
        </details>
        <label>{t("search")}<Input type="search" dir="auto" value={search} onChange={e => find(e.target.value)} /></label>
        <div className="flex flex-wrap gap-2">
          {filters.map(key => <Button key={key} variant={key === filter ? "default" : "outline"}
            aria-pressed={filter === key} onClick={() => { setFilter(key); remember(false); }}>
            {t(key)} {key === "all" ? progress(items) : items.filter(i => matches(i, key)).length}
          </Button>)}
          <Button variant="outline" onClick={() => { localStorage.setItem(preference, filter); remember(true); }}>{t("remember")}</Button>
          {remembered && <span role="status">{t("remembered")}</span>}
          <Button variant="outline" disabled={query.isFetching || save.isPending} onClick={() => void download()}>{t("export")}</Button>
        </div>
        <Gantt rows={scheduled} today={today} data={data} blocked={blocked} canUpdate={canUpdate}
          preview={async id => {
            try { return await previewSchedule(unit, revision, id); }
            catch (error) {
              refreshUnitsOnDenial(error);
              if (error instanceof ApiRequestError && [403, 409].includes(error.status)) void query.refetch();
              throw error;
            }
          }}
          revision={revision} focusTask={focusTask} submit={submit} />
        <details>
          <summary className="cursor-pointer font-semibold">{t("timeline")}</summary>
          {!scheduled.length && <p>{t("noMatch")}</p>}
          <ol className="border-s-2 ps-3">
            {scheduled.map(i => <li key={i.id} className="py-2">
              <a href={"#task-" + i.id} className="underline">{i.start && <><bdi>{i.start}</bdi> – </>}<bdi>{i.due}</bdi> · <bdi>{i.phase}</bdi> {i.milestone && t("milestone")} <bdi>{i.title}</bdi></a>
              {variance(i)}
              {i.prerequisite && (() => {
                const prior = byId.get(i.prerequisite);
                return prior ? <a href={"#task-" + prior.id} className="ms-2 underline" onClick={e => {
                  e.preventDefault(); focusTask(prior);
                }}>{t("dependency")} · <bdi>{prior.title} — {prior.owner}</bdi></a> : t("restricted");
              })()}
            </li>)}
          </ol>
        </details>
        {canUpdate && <form key={project.id} className={layout} onSubmit={submit(f => ({
          route: "update", action: "item", ...estimate(f), id: project.id, phase: field(f, "phase") || undefined, start: field(f, "start") || undefined, member: field(f, "member") || undefined, milestone: f.has("milestone"), title: field(f, "title"), owner: field(f, "owner"), due: field(f, "due"),
        }))}>
          <label>{t("work")}<Input required name="title" maxLength={140} dir="auto" /></label>{owner}
          <label>{t("due")}<Input type="date" name="due" dir="ltr" required /></label>
          {member()}<label>{t("from")}<Input name="start" type="date" dir="ltr" /></label>
          <label>{t("phase")}<Input name="phase" maxLength={140} dir="auto" /></label>
          <label><input type="checkbox" name="milestone" /> {t("milestone")}</label>
          <EstimateFields key={draft} calendars={data.calendars} />{add}
        </form>}
        {!visible.length && <p>{t("noMatch")}</p>}
        {visible.map(item => {
          const dependency = byId.get(item.prerequisite ?? "");
          return <article tabIndex={-1} id={"task-" + item.id} key={item.id} className={panel}>
            <h3 className="font-semibold">{item.milestone && t("milestone")} <bdi>{item.phase}</bdi> <bdi>{item.title}</bdi> · <bdi>{item.owner} {item.member}</bdi></h3>
            <p>{item.start && <><bdi>{item.start}</bdi> – </>}<bdi>{new Date(item.due + "T00:00:00Z").toLocaleDateString(i18n.language, { timeZone: "UTC" })}</bdi>
              {" · "}{item.done ? t("done") : item.active ? t("active") : t("open")} {isLate(item) && t("late")}{variance(item)}</p>
            {item.resourceId && <p>{t("resource")} · <bdi>{calendars.get(item.resourceId)?.title}</bdi> · {t("estimateHours")} <bdi>{item.estimateHours}</bdi></p>}
            {item.prerequisite && !dependency && <p>{t("restricted")}</p>}
            {dependency && <p>{isBlocked(item) ? t("blocked") : t("dependency")} · <button className="underline" onClick={() => focusTask(dependency)}><bdi>{dependency.title} — {dependency.owner}</bdi></button></p>}
            {canUpdate && !item.done && <div className={layout}>
              {!item.active && <Button disabled={blocked || isBlocked(item)} variant="outline" onClick={() =>
                save.mutate({ operation: crypto.randomUUID(), revision, edit: { route: "update", action: "start", id: item.id } })}>{t("start")}</Button>}
              <Button variant="outline" aria-expanded={editing === item.id} onClick={() => edit(editing === item.id ? "" : item.id)}>{t("revise")}</Button>
              {editing === item.id && <><label>{t("dependency")}<select className={choice} name="prerequisite" disabled={blocked} value={item.prerequisite ?? ""}
                onChange={e => save.mutate({ operation: crypto.randomUUID(), revision, edit: { route: "update", action: "link", id: item.id, prerequisite: e.target.value || null } })}>
                <option value="">{t("independent")}</option>
                {data.items.filter(i => i.id !== item.id && (!item.active || i.done || i.id === item.prerequisite)).map(i => <option key={i.id} value={i.id}>{data.projects.find(p => p.id === i.projectId)?.title} · {i.title} · {i.owner}</option>)}
              </select></label>
              <form key={revision} className="col-span-full grid gap-2 sm:grid-cols-2" onSubmit={submit(f => ({
                route: "update", action: "revise", ...estimate(f, item), id: item.id, title: field(f, "title"), owner: field(f, "owner"),
                due: field(f, "due"), phase: field(f, "phase") || undefined, start: field(f, "start") || undefined, member: field(f, "member") || undefined,
              }))}>
                <label>{t("work")}<Input name="title" defaultValue={item.title} required maxLength={140} /></label>
                <label>{t("owner")}<Input name="owner" defaultValue={item.owner} required maxLength={140} /></label>
                {member(item.member)}<label>{t("from")}<Input name="start" type="date" dir="ltr" defaultValue={item.start ?? ""} /></label>
                <label>{t("phase")}<Input name="phase" defaultValue={item.phase} maxLength={140} /></label>
                <label>{t("due")}<Input name="due" type="date" dir="ltr" defaultValue={item.due} required /></label>
                <EstimateFields calendars={data.calendars} item={item} />
                <Button disabled={blocked}>{t("save")}</Button>
              </form></>}
              <Button disabled={blocked || isBlocked(item)} onClick={() => save.mutate({ operation: crypto.randomUUID(), revision, edit: { route: "update", action: "complete", id: item.id } })}>{t("complete")}</Button>
            </div>}
          </article>;
        })}
      </section>
      <section className={panel}>
        <h2 className="font-semibold">{t("health")} · {notes[0] ? t(notes[0].health) : t("unreported")}</h2>
        {canManage && <form key={project.id} className={layout} onSubmit={submit(f => ({
          route: "manage", action: "health", parent: project.id, owner: field(f, "health"), title: field(f, "note"), next: field(f, "next"), riskOwner: field(f, "riskOwner"), review: field(f, "review"),
        }))}>
          <label>{t("health")}<select className={choice} name="health">
            <option value="onTrack">{t("onTrack")}</option><option value="atRisk">{t("atRisk")}</option>
          </select></label>
          <label>{t("note")}<Input required name="note" maxLength={140} dir="auto" /></label>
          <label>{t("lead")}<Input required name="riskOwner" maxLength={140} dir="auto" /></label>
          <label>{t("review")}<Input required name="review" type="date" dir="ltr" /></label>
          <label>{t("next")}<Input required name="next" maxLength={140} dir="auto" /></label>{add}
        </form>}
        {notes.map((note, index) => <p key={notes.length - index} className="break-words">
          {t(note.health)} · <bdi>{note.note}</bdi> · <bdi>{note.next}</bdi> · <bdi>{note.riskOwner} {note.review}</bdi> · <bdi>{note.author}</bdi> · {new Date(note.recorded).toLocaleString(i18n.language)}
        </p>)}
      </section>
    </>}
  </div>;
}
