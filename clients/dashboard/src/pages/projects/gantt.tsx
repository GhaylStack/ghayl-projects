import { useRef, useState, type FormEventHandler } from "react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { ApiRequestError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Data, Edit, Item, SchedulePlan } from "@/api/projects";
import { choice, field, layout } from "./fields";

type Props = {
  today: string;
  rows: Item[]; data: Data; revision: number; blocked: boolean; canUpdate: boolean;
  focusTask: (task: Item) => void;
  preview: (id: string) => Promise<SchedulePlan>;
  submit: (build: (form: FormData) => Edit) => FormEventHandler<HTMLFormElement>;
};

// Parse ISO calendar days at UTC midnight. Date.UTC treats years 1–99 as 1901–1999.
const day = (date: string) => Date.parse(date + "T00:00:00Z") / 86400000;
const iso = (ordinal: number) => new Date(ordinal * 86400000).toISOString().slice(0, 10);
const rowHeight = 64;

export function Gantt(props: Props) {
  const { t } = useTranslation("projects");
  const [open, setOpen] = useState(false);
  return <details data-testid="gantt" className="space-y-3" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer font-semibold">{t("gantt")}</summary>
    {open && (props.rows.length ? <Schedule {...props} /> : <p>{t("noMatch")}</p>)}
  </details>;
}

function Schedule({ rows, today, data, revision, blocked, canUpdate, focusTask, submit, preview }: Props) {
  const { t, i18n } = useTranslation("projects");
  const [selected, select] = useState("");
  const [zoom, setZoom] = useState(1);
  const viewport = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const item = rows.find(r => r.id === selected);
  const prior = data.items.find(r => r.id === item?.prerequisite);
  const first = Math.min(...rows.map(r => day(r.start ?? r.due)));
  const last = Math.max(...rows.map(r => day(r.due)));
  const span = last - first + 1;
  const offset = day(today) - first;
  const inRange = offset >= 0 && offset < span;
  const showToday = () => {
    const box = viewport.current;
    if (!box || !marker.current) return;
    const x = marker.current.getBoundingClientRect().left - box.getBoundingClientRect().left;
    // Centre the marker on the dated axis beside the fixed task labels.
    box.scrollLeft += x - (box.clientWidth + 198) / 2;
  };
  const bars = rows.map((task, index) => {
    const start = day(task.start ?? task.due);
    const length = day(task.due) - start + 1;
    return { task, index, length, x: (start - first) / span, width: length / span };
  });
  const byId = new Map(bars.map(b => [b.task.id, b]));
  const dates = Array.from({ length: Math.min(5, span) }, (_, i) =>
    iso(first + Math.round(i * (span - 1) / Math.max(1, Math.min(4, span - 1)))));
  return <>
    <p>{t("ganttHint")}</p>
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex items-center gap-2">{t("ganttZoom")}
        <select className={choice} dir="ltr" value={zoom} onChange={event => setZoom(Number(event.target.value))}>
          {[1, 1.5, 2, 4].map(value => <option key={value} value={value}>{value * 100}%</option>)}
        </select>
      </label>
      <p role="status" className="text-sm">{t("ganttToday")} <time dir="ltr" dateTime={today}>{today}</time>
        {!inRange && <> · {t(offset < 0 ? "ganttBefore" : "ganttAfter")}</>}
      </p>
      {inRange && <Button type="button" variant="outline" onClick={showToday}>{t("ganttJump")}</Button>}
    </div>
    <div ref={viewport} dir="ltr" className="max-h-[28rem] overflow-auto rounded-lg border" role="region" aria-label={t("gantt")}>
      <div style={{ minWidth: 206 + 514 * zoom, width: `calc(${zoom * 100}% - ${206 * (zoom - 1)}px)` }}>
        <div className="sticky top-0 z-20 flex items-center border-b bg-[var(--color-card)] px-2 py-2 text-xs font-medium">
          <span className="sticky left-0 z-10 w-[190px] shrink-0 bg-[var(--color-card)]" dir={i18n.dir()}>{t("work")}</span>
          <div className="relative h-4 grow tabular-nums">{dates.map(date =>
            <time key={date} className="absolute whitespace-nowrap" style={{
              left: "clamp(38px, " + ((day(date) - first + 0.5) / span * 100) + "%, calc(100% - 38px))",
              transform: "translateX(-50%)",
            }}>{date}</time>)}</div>
        </div>
        <div className="relative">
          {inRange && <div className="pointer-events-none absolute inset-y-0 left-[198px] right-2 z-[1]" aria-hidden="true">
            <span ref={marker} data-testid="gantt-today" className="absolute inset-y-0 border-l-2 border-rose-700 ring-1 ring-white dark:border-rose-300 dark:ring-black"
              style={{ left: ((offset + 0.5) / span * 100) + "%" }} />
          </div>}
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-[198px] right-2">
            {dates.map(date => <span key={date} className="absolute inset-y-0 border-s border-dashed opacity-60"
              style={{ left: ((day(date) - first + 0.5) / span * 100) + "%" }} />)}
            <svg className="absolute inset-0 h-full w-full" viewBox={"0 0 1000 " + rows.length * rowHeight} preserveAspectRatio="none">
              {bars.map(({ task, index, x }) => {
                const parent = byId.get(task.prerequisite ?? "");
                if (!parent) return null;
                const from = (parent.x + parent.width) * 1000;
                const to = x * 1000;
                const y = (parent.index + 0.5) * rowHeight;
                const end = (index + 0.5) * rowHeight;
                const elbow = Math.max(8, Math.min(992, (from + to) / 2));
                return <path key={task.id} d={["M", from, y, "H", elbow, "V", end, "H", to].join(" ")}
                  vectorEffect="non-scaling-stroke" stroke="currentColor" strokeWidth="1.5" fill="none"
                  opacity={item?.id === task.id ? 1 : 0.5} />;
              })}
            </svg>
          </div>
          {bars.map(({ task, x, width, length }) => {
            const active = task.id === item?.id;
            const label = [task.title, task.start ?? task.due, task.due, length, t("calendarDays"),
              task.milestone ? t("milestone") : "", task.done ? t("done") : task.active ? t("active") : t("open")].join(" ");
            return <button type="button" key={task.id} aria-label={label} title={label} aria-pressed={active}
              onClick={() => select(task.id)} style={{ height: rowHeight }}
              className="relative flex w-full items-center gap-2 border-b px-2 text-start hover:bg-primary/5 focus-visible:outline-2 focus-visible:-outline-offset-2 aria-pressed:bg-primary/10">
              <span className="sticky left-0 z-10 w-[182px] shrink-0 bg-[var(--color-card)] p-1" dir={i18n.dir()}>
                <bdi className="block truncate font-semibold">{task.title}</bdi>
                <bdi className="block truncate text-xs">{task.milestone && "◆ "}{task.owner} · {length} {t("calendarDays")}</bdi>
              </span>
              <span className="relative h-6 grow" aria-hidden="true">
                <span className={"absolute inset-y-0 rounded-sm " + (task.done ? "bg-emerald-600" : "bg-primary")}
                  style={{ left: (x * 100) + "%", width: (width * 100) + "%", minWidth: 2 }} />
                {task.milestone && <span className="absolute top-1.5 size-3 -translate-x-1/2 rotate-45 border bg-amber-400"
                  style={{ left: ((x + width / 2) * 100) + "%" }} />}
              </span>
            </button>;
          })}
        </div>
      </div>
    </div>
    {item && <div key={item.id + revision} className="space-y-3 rounded-lg border p-3" data-testid="gantt-editor">
      <p role="status"><bdi className="font-semibold">{item.title}</bdi> · {item.done ? t("done") : item.active ? t("active") : t("open")}
        {" · "}<bdi>{item.start ?? item.due} – {item.due}</bdi>
        {item.baseline && <> · {t("baseline")} <bdi>{item.baseline}</bdi> · {t("variance")} <bdi>{day(item.due) - day(item.baseline)}</bdi></>}
      </p>
      <button type="button" className="underline" onClick={() => focusTask(item)}>{t("openTask")}</button>
      {prior ? <button type="button" className="ms-3 underline" onClick={() => focusTask(prior)}>
        {prior.done ? t("dependency") : t("blocked")} · <bdi>{prior.title} — {prior.owner}</bdi>
      </button> : item.prerequisite && <p>{t("restricted")}</p>}
      {canUpdate && <TaskEdits item={item} data={data} blocked={blocked} preview={preview} submit={submit} />}
    </div>}
  </>;
}

type EditingProps = Pick<Props, "data" | "blocked" | "preview" | "submit">;

function TaskEdits({ item, data, blocked, preview, submit }: EditingProps & { item: Item }) {
  const { t } = useTranslation("projects");
  const [datesChanged, setDatesChanged] = useState(false);
  const [linkChanged, setLinkChanged] = useState(false);
  const projectNames = new Map(data.projects.map(p => [p.id, p.title]));
  const dependent = data.items.some(r => r.prerequisite === item.id);
  return <fieldset className="min-w-0 space-y-3" disabled={blocked}>
      {dependent && (datesChanged || linkChanged
        ? <p role="status">{t("shiftDirty")}</p>
        : <Reschedule anchor={item.id} data={data} blocked={blocked} preview={preview} submit={submit} />)}
      {!item.done && <>
        <form className={layout} onInput={event => {
          const form = event.currentTarget;
          const dates = new FormData(form);
          setDatesChanged(!!form.querySelector(":invalid") ||
            dates.get("start") !== (item.start ?? "") || dates.get("due") !== item.due);
        }} onSubmit={submit(f => ({
          route: "update", action: "revise", id: item.id, title: item.title, owner: item.owner, phase: item.phase,
          member: item.member, start: field(f, "start") || undefined, due: field(f, "due"),
          resourceId: item.resourceId, estimateHours: item.estimateHours,
        }))}>
          <label>{t("from")}<Input type="date" dir="ltr" name="start" defaultValue={item.start ?? ""} /></label>
          <label>{t("due")}<Input type="date" dir="ltr" name="due" defaultValue={item.due} required /></label>
          <Button type="submit" disabled={blocked}>{t("saveDates")}</Button>
        </form>
        <form className={layout} onSubmit={submit(f => ({
          route: "update", action: "link", id: item.id, prerequisite: field(f, "prerequisite") || null,
        }))}>
          <label className="sm:col-span-2">{t("dependency")}
            <select name="prerequisite" className={choice} defaultValue={item.prerequisite ?? ""}
              onChange={event => setLinkChanged(event.target.value !== (item.prerequisite ?? ""))}>
              <option value="">{t("independent")}</option>
              {data.items.filter(r => r.id !== item.id && (!item.active || r.done || r.id === item.prerequisite)).map(r =>
                <option key={r.id} value={r.id}>{projectNames.get(r.projectId)} · {r.title} · {r.owner}</option>)}
            </select>
          </label>
          <Button type="submit" disabled={blocked}>{t("saveDependency")}</Button>
        </form>
      </>}
  </fieldset>;
}

function Reschedule({ anchor, data, blocked, preview, submit }: EditingProps & { anchor: string }) {
  const { t } = useTranslation("projects");
  const check = useMutation({ mutationFn: () => preview(anchor), gcTime: 0, retry: false });
  const plan = check.data;
  const items = new Map(data.items.map(item => [item.id, item]));
  const projects = new Map(data.projects.map(project => [project.id, project.title]));
  const problem = plan?.problem ?? (plan?.moves.some(move => {
    const item = items.get(move.id);
    return !item || !projects.has(item.projectId) || item.due !== move.originalDue ||
      (item.start ?? null) !== (move.originalStart ?? null);
  }) ? "missing" : null);
  const messages = { missing: "restricted", cycle: "shiftCycle", locked: "shiftLocked", calendar: "shiftCalendar", capacity: "shiftCapacity" } as const;
  const status = check.error instanceof ApiRequestError ? check.error.status : 0;
  return <div className="grid min-w-0 gap-2 rounded-md border p-3">
    <p className="text-sm">{t("shiftHint")}</p>
    <Button type="button" variant="outline" className="justify-self-start"
      disabled={blocked || check.isPending} onClick={() => check.mutate()}>{t("shiftPreview")}</Button>
    {check.isPending && <p role="status">{t("loading")}</p>}
    {check.isError && <p role="alert">{t(status === 409 ? "conflict" : status === 403 ? "denied" : "loadFailed")}</p>}
    {problem && <p role="alert">{t(messages[problem])}</p>}
    {plan && !problem && (!plan.moves.length ? <p role="status">{t("shiftNone")}</p> :
      <form className="grid min-w-0 gap-2" onSubmit={submit(() => ({
        route: "update", action: "reschedule", id: anchor, approvedMoves: plan.moves,
      }))}>
        <p role="status">{t("shiftCount")} · {plan.moves.length}</p>
        <ol className="list-decimal space-y-2 ps-5">
          {plan.moves.map(move => {
            const task = items.get(move.id)!;
            return <li key={move.id}>
              <bdi>{projects.get(task.projectId)}</bdi> · <strong><bdi>{task.title}</bdi></strong> · <bdi>{task.owner}</bdi>
              <p>{t("shiftBefore")} <bdi dir="ltr">{move.originalStart ?? move.originalDue} – {move.originalDue}</bdi></p>
              <p>{t("shiftAfter")} <bdi dir="ltr">{move.start} – {move.due}</bdi></p>
            </li>;
          })}
        </ol>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={blocked}>{t("shiftApply")}</Button>
          <Button type="button" variant="outline" onClick={() => check.reset()}>{t("shiftDiscard")}</Button>
        </div>
      </form>)}
  </div>;
}
