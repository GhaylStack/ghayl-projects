import { useState, type FormEventHandler } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Calendar, Data, Edit, Item, Load } from "@/api/projects";
import { choice, layout, field, panel } from "./fields";

type Props = {
  data: Data; canManage: boolean; blocked: boolean; unit: string;
  submit: (build: (form: FormData) => Edit) => FormEventHandler<HTMLFormElement>;
};

export function EstimateFields({ calendars = [], item }: { calendars?: Calendar[]; item?: Item }) {
  const { t } = useTranslation("projects");
  const [selected, setSelected] = useState(item?.resourceId ?? "");
  if (!calendars.length) return null;
  return <>
    <label>{t("resource")}<select name="resourceId" className={choice} value={selected}
      onChange={event => setSelected(event.target.value)}>
      <option value="">{t("noEstimate")}</option>
      {calendars.map(c => <option key={c.id} value={c.id}>{c.title} · {c.owner}</option>)}
    </select></label>
    <label>{t("estimateHours")}<Input name="estimateHours" type="number" disabled={!selected}
      required={!!selected} min="0.01" step="0.01" max="10000" defaultValue={item?.estimateHours ?? ""} /></label>
  </>;
}

function Distribution({ loads }: { loads: Load[] }) {
  const { t, i18n } = useTranslation("projects");
  const [page, setPage] = useState(0);
  const size = 14;
  const last = Math.max(0, Math.ceil(loads.length / size) - 1);
  const current = Math.min(page, last);
  const number = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 4 });
  if (!loads.length) return <p>{t("noLoad")}</p>;
  const comparison = loads[0].originalHours != null;
  return <div className="overflow-x-auto">
    <table className="w-full text-start tabular-nums text-xs sm:text-sm [&_td]:pe-1 [&_th]:pe-1">
      <thead className="sticky top-0 bg-[var(--color-card)]"><tr>
        {(["day", ...(comparison ? ["beforeHours" as const] : []), "load", "available", "balance"] as const).map(k => <th key={k} className="py-2 text-start">{t(k)}</th>)}
      </tr></thead>
      <tbody>{loads.slice(current * size, (current + 1) * size).map(row => <tr key={row.date} className="border-t border-[var(--color-border)]">
        <td className="whitespace-nowrap py-2"><bdi dir="ltr">{row.date}</bdi></td>
        {comparison && <td>{number.format(row.originalHours ?? 0)}</td>}
        <td>{number.format(row.hours)}</td><td>{number.format(row.capacity)}</td>
        <td className={row.overloaded ? "font-semibold text-[var(--color-destructive)]" : ""}>
          {row.overloaded ? t("overloaded") : t("within")}
        </td>
      </tr>)}</tbody>
    </table>
    {last > 0 && <div className="flex flex-wrap items-center justify-between gap-2">
      <Button variant="outline" disabled={!current} onClick={() => setPage(current - 1)}>{t("previousDays")}</Button>
      <bdi dir="ltr" role="status">{current + 1} / {last + 1}</bdi>
      <Button variant="outline" disabled={current === last} onClick={() => setPage(current + 1)}>{t("moreDays")}</Button>
    </div>}
  </div>;
}

function DailyLoad({ rows, initial }: { rows: Load[]; initial: boolean }) {
  const { t } = useTranslation("projects");
  const [open, setOpen] = useState(initial);
  return <details open={open} onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer">{t("dailyLoad")} · {t("overloadDays")} {rows.filter(l => l.overloaded).length}</summary>
    {open && <Distribution loads={rows} />}
  </details>;
}

function Capacity({ data: { calendars = [], loads = [] }, submit, canManage, blocked, unit }: Props) {
  const { t, i18n } = useTranslation("projects");
  const [selected, select] = useState("");
  const calendar = calendars.find(c => c.id === selected);
  const weekdays = Array.from({ length: 7 }, (_, day) =>
    new Date(Date.UTC(2026, 0, 4 + day)).toLocaleDateString(i18n.language, { weekday: "short", timeZone: "UTC" }));
  return <div data-testid="capacity" className="space-y-3">
    <h2 className="text-base font-semibold">{t("capacity")}</h2>
    <p>{t("capacityHint")}</p>
    {!calendars.length && <p>{t("emptyCalendar")}</p>}
    {calendars.map(c => {
      const rows = loads.filter(l => l.resourceId === c.id);
      return <div className="space-y-1 border-s-2 ps-3" key={c.id}>
        <h3 className="font-semibold"><bdi>{c.title} · {c.owner}</bdi> <bdi>{c.member}</bdi></h3>
        <p>{c.weekdays.map(day => weekdays[day]).join(" · ")} · {t("hoursPerDay")} <bdi>{c.hoursPerDay}</bdi></p>
        {!!c.daysOff.length && <p>{t("daysOff")} · <bdi>{c.daysOff.join(", ")}</bdi></p>}
        <DailyLoad rows={rows} initial={calendars.length === 1} />
      </div>;
    })}
    {canManage && <>
      {!!calendars.length && <label>{t("calendarEdit")}<select className={choice} value={selected} onChange={e => select(e.target.value)}>
        <option value="">{t("newCalendar")}</option>
        {calendars.map(c => <option key={c.id} value={c.id}>{c.title} · {c.owner}</option>)}
      </select></label>}
      <form key={JSON.stringify(calendar)} className={layout} data-testid="calendar-form" onSubmit={submit(f => ({
        route: "manage", action: "calendar", id: calendar?.id, title: field(f, "title"), owner: field(f, "owner"),
        member: field(f, "member") || undefined, weekdays: f.getAll("weekdays").map(Number),
        hoursPerDay: Number(field(f, "hoursPerDay")), daysOff: field(f, "daysOff").split(/[,،\s]+/).filter(Boolean),
      }))}>
        <label>{t("calendarName")}<Input name="title" dir="auto" maxLength={140} required defaultValue={calendar?.title} /></label>
        <label>{t("owner")}<Input name="owner" dir="auto" maxLength={140} required defaultValue={calendar?.owner} /></label>
        {unit && <label>{t("member")}<Input name="member" dir="ltr" defaultValue={calendar?.member ?? ""} /></label>}
        <label>{t("hoursPerDay")}<Input name="hoursPerDay" type="number" min="0.01" max="24" step="0.01" required defaultValue={calendar?.hoursPerDay ?? 8} /></label>
        <fieldset className="col-span-full"><legend>{t("weekdays")}</legend>
          <div className="flex flex-wrap gap-3">{weekdays.map((day, i) => <label key={i} className="flex min-h-9 items-center gap-2">
            <input type="checkbox" name="weekdays" value={i} defaultChecked={calendar ? calendar.weekdays.includes(i) : i < 5} />{day}
          </label>)}</div>
        </fieldset>
        <label className="sm:col-span-2">{t("daysOffHint")}<Input name="daysOff" dir="ltr" placeholder="2026-12-13, 2026-12-14" defaultValue={calendar?.daysOff.join(", ")} /></label>
        <Button disabled={blocked}>{calendar ? t("save") : t("newCalendar")}</Button>
      </form>
    </>}
  </div>;
}

function Scenarios({ data, submit, blocked, canManage }: Props) {
  const { t, i18n } = useTranslation("projects");
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [count, setCount] = useState(1);
  const tasks = data.items.filter(item => item.resourceId && !item.done);
  const scenarios = data.scenarios ?? [];
  const nextVersion = (name: string) => 1 + (scenarios.findLast(s => s.title.toUpperCase() === name.toUpperCase())?.version ?? 0);
  const rows = Math.min(count, tasks.length);
  const projects = new Map(data.projects.map(p => [p.id, p.title]));
  return <div data-testid="scenarios" className="space-y-3 border-t pt-3">
    <h2 className="text-base font-semibold">{t("whatIf")}</h2>
    <p>{t("whatIfHint")}</p>
    {!tasks.length && <p>{t("estimateFirst")}</p>}
    {!!tasks.length && canManage && <form className={layout} data-testid="scenario-form" onSubmit={submit(f => {
      const base = { title: field(f, "title"), owner: field(f, "owner"), version: nextVersion(field(f, "title")) };
      const values = (name: string) => f.getAll(name).map(String);
      const starts = values("start"), ends = values("due"), resources = values("resourceId");
      const moves = values("id").map((id, i) => ({ id, start: starts[i], due: ends[i], resourceId: resources[i] || undefined }));
      return moves.length === 1 && !moves[0].resourceId
        ? { route: "manage", action: "scenario", ...base, ...moves[0] }
        : { route: "manage", action: "scenario", ...base, moves };
    })}>
      <label>{t("scenarioName")}<Input name="title" dir="auto" maxLength={140} required list="scenario-names" /></label>
      <datalist id="scenario-names">{[...new Set(scenarios.map(s => s.title))].map(name => <option key={name} value={name} />)}</datalist>
      <label>{t("owner")}<Input name="owner" dir="auto" maxLength={140} required /></label>
      {Array.from({ length: rows }, (_, index) => <fieldset key={index} className={"col-span-full min-w-0 border-t pt-2 " + layout}>
        <legend className="font-semibold">{t("work")} {index + 1}</legend>
        <label>{t("work")}<select name="id" className={choice} defaultValue={tasks[index].id}>
          {tasks.map(i => <option key={i.id} value={i.id}>{projects.get(i.projectId)} · {i.title} · {i.owner} · {i.due}</option>)}
        </select></label>
        <label>{t("from")}<Input name="start" dir="ltr" type="date" required /></label>
        <label>{t("due")}<Input name="due" dir="ltr" type="date" required /></label>
        <label>{t("resource")}<select name="resourceId" className={choice}>
          <option value="">{t("keepResource")}</option>
          {data.calendars?.map(c => <option key={c.id} value={c.id}>{c.title} · {c.owner}</option>)}
        </select></label>
      </fieldset>)}
      <div className="col-span-full flex flex-wrap gap-2">
        {rows < tasks.length && <Button type="button" variant="outline" onClick={() => setCount(rows + 1)}>{t("addMove")}</Button>}
        {rows > 1 && <Button type="button" variant="outline" onClick={() => setCount(rows - 1)}>{t("removeMove")}</Button>}
        <Button type="submit" disabled={blocked}>{t("simulate")}</Button>
      </div>
    </form>}
    {!scenarios.length && <p>{t("emptyScenario")}</p>}
    {scenarios.slice().reverse().map(s => <details className="space-y-2 border-s-2 ps-3" key={JSON.stringify([s.title, s.version])}
      onToggle={e => {
        const open = e.currentTarget.open;
        setExpanded(previous => {
          const next = new Set(previous);
          if (open) next.add(s.baseRevision);
          else next.delete(s.baseRevision);
          return next;
        });
      }}>
      <summary className="cursor-pointer font-semibold"><bdi>{s.title}</bdi> · {t("version")} {s.version} · <bdi>{s.owner}</bdi> · {t("overloadDays")} {s.loads.filter(l => l.overloaded).length}</summary>
      {(s.moves ?? [{ ...s, taskTitle: data.items.find(i => i.id === s.taskId)?.title,
        resourceTitle: data.calendars?.find(c => c.id === s.resourceId)?.title, originalResourceTitle: undefined }]).map(m =>
        <div key={m.taskId ?? s.baseRevision} className="border-t pt-2">
          <p><bdi>{m.taskTitle}</bdi> · {t("estimateHours")} <bdi>{m.estimateHours}</bdi></p>
          <p>{t("original")} <bdi>{m.originalResourceTitle ?? m.resourceTitle}</bdi> · <bdi>{m.originalStart ?? m.originalDue} – {m.originalDue}</bdi></p>
          <p>{t("proposed")} <bdi>{m.resourceTitle}</bdi> · <bdi>{m.start} – {m.due}</bdi></p>
        </div>)}
      <p>{t("revision")} {s.baseRevision} · <bdi>{s.actor}</bdi> · <bdi>{new Date(s.recorded).toLocaleString(i18n.language)}</bdi></p>
      {expanded.has(s.baseRevision) && (s.moves ? [...new Set(s.loads.map(l => l.resourceId))].map(id =>
        <section key={id} className="space-y-1">
          <h3 className="font-semibold"><bdi>{s.moves?.find(m => m.resourceId === id)?.resourceTitle ??
            s.moves?.find(m => m.originalResourceId === id)?.originalResourceTitle}</bdi></h3>
          <Distribution loads={s.loads.filter(l => l.resourceId === id)} />
        </section>) : <Distribution loads={s.loads} />)}
    </details>)}
  </div>;
}

function Portfolios({ data: { portfolios = [], initiatives, rollups = [] }, submit, blocked, canManage }: Props) {
  const { t } = useTranslation("projects");
  const options = (rows: { id: string; title: string; owner: string }[]) =>
    rows.map(row => <option key={row.id} value={row.id}>{row.title} · {row.owner}</option>);
  const parent = <label>{t("parent")}<select className={choice} name="parent">
    <option value="">{t("topLevel")}</option>{options(portfolios)}
  </select></label>;
  function assign(move: boolean) {
    const rows = move ? portfolios : initiatives;
    if (!rows.length) return null;
    return <form className={layout} data-testid={move ? "move-form" : "assign-form"} onSubmit={submit(f => {
      const row = rows.find(i => i.id === field(f, "id"))!;
      return { route: "manage", action: move ? "movePortfolio" : "assignPortfolio", id: row.id,
        title: row.title, owner: row.owner, parent: field(f, "parent") || undefined };
    })}>
      <label>{move ? t("portfolio") : t("initiative")}<select className={choice} name="id">{options(rows)}</select></label>
      {parent}<Button variant="outline" disabled={blocked}>{move ? t("move") : t("assign")}</Button>
    </form>;
  }
  return <div data-testid="portfolios" className="space-y-3 border-t pt-3">
    <h2 className="text-base font-semibold">{t("portfolios")}</h2>
    {!portfolios.length && <p>{t("emptyPortfolio")}</p>}
    {portfolios.map(p => {
      const total = rollups.find(r => r.portfolioId === p.id);
      return <div key={p.id} className="border-s-2 ps-3">
        <h3 className="font-semibold"><bdi>{p.title} · {p.owner}</bdi></h3>
        <p>{t("parent")} · <bdi>{portfolios.find(row => row.id === p.parent)?.title ?? t("topLevel")}</bdi></p>
        {initiatives.filter(i => i.portfolioId === p.id).map(i => <p key={i.id}>{t("initiative")} · <bdi>{i.title} · {i.owner}</bdi></p>)}
        {total && <p>{t("projectCount")} {total.projects} · {total.total ?
          <>{t("done")} <bdi dir="ltr">{total.done}/{total.total} ({Math.round(100 * total.done / total.total)}%)</bdi></> :
          t("none")} · {t("estimateHours")} <bdi>{total.estimateHours}</bdi></p>}
      </div>;
    })}
    {canManage && <>
      <form className={layout} data-testid="portfolio-form" onSubmit={submit(f => ({
        route: "manage", action: "portfolio", title: field(f, "title"), owner: field(f, "owner"), parent: field(f, "parent") || undefined,
      }))}>
        <label>{t("portfolio")}<Input name="title" dir="auto" maxLength={140} required /></label>
        <label>{t("owner")}<Input name="owner" dir="auto" maxLength={140} required /></label>
        {parent}<Button disabled={blocked}>{t("createPortfolio")}</Button>
      </form>
      {!!portfolios.length && <>{assign(false)}{assign(true)}</>}
    </>}
  </div>;
}

export function Planning(props: Props & { download: () => void }) {
  const { t } = useTranslation("projects");
  const [open, setOpen] = useState(false);
  return <details className={panel} data-testid="planning" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer font-semibold">{t("planning")}</summary>
    {open && <>
      <Button variant="outline" className="h-auto whitespace-normal" data-testid="export-plan" disabled={props.blocked} onClick={props.download}>{t("exportPlan")}</Button>
      <Capacity {...props} />
      <Scenarios {...props} />
      <Portfolios {...props} />
    </>}
  </details>;
}
