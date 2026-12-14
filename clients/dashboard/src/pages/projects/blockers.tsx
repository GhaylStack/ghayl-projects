import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { Data, Item } from "@/api/projects";
import { panel } from "./fields";

// Follow unfinished prerequisites once per task. Incomplete or cyclic snapshots
// never become an actionable recommendation.
function trace(items: Item[]) {
  const tasks = new Map(items.map(task => [task.id, task]));
  const roots = new Map<string, Item | null>();
  const groups = new Map<Item, Item[]>();
  let unresolved = 0;
  for (const task of items) {
    if (task.done || !task.prerequisite) continue;
    let current: Item | undefined = task;
    let root: Item | null = null;
    const path = new Set<string>();
    while (current && !path.has(current.id)) {
      const cached = roots.get(current.id);
      if (cached !== undefined) {
        root = cached;
        break;
      }
      path.add(current.id);
      const prior: Item | undefined = current.prerequisite ? tasks.get(current.prerequisite) : undefined;
      if (!current.prerequisite || prior?.done) {
        root = current;
        break;
      }
      current = prior;
    }
    for (const id of path) roots.set(id, root);
    if (!root) { unresolved++; continue; }
    if (root === task) continue;
    const affected = groups.get(root) ?? [];
    affected.push(task);
    groups.set(root, affected);
  }
  const ranked = [...groups].sort(([a, left], [b, right]) =>
    right.length - left.length || a.due.localeCompare(b.due));
  return { ranked, unresolved };
}

export function Blockers({ data, today, focusTask }: { data: Data; today: string; focusTask: (task: Item) => void }) {
  const { t } = useTranslation("projects");
  const { ranked, unresolved } = useMemo(() => trace(data.items), [data.items]);
  const projects = new Map(data.projects.map(project => [project.id, project.title]));
  const link = (task: Item) => <button type="button" className="text-start underline" onClick={() => focusTask(task)}>
    <bdi>{task.title}</bdi> · <bdi>{task.owner}</bdi> · <bdi>{projects.get(task.projectId)}</bdi> ·{" "}
    <time dir="ltr" dateTime={task.due}>{task.due}</time> {task.due < today && t("late")}
  </button>;
  return <details className={panel} data-testid="blockers">
    <summary className="cursor-pointer font-semibold">{t("blockerReview")}</summary>
    <p className="text-muted-foreground">{t("blockerHelp")}</p>
    {!ranked.length && !unresolved && <p>{t("noBlockers")}</p>}
    {!!unresolved && <p role="status">{t("unresolvedChains", { number: unresolved })}</p>}
    <ol className="divide-y">
      {ranked.map(([root, affected]) => <li className="space-y-1 py-2" key={root.id}>
        {link(root)}
        <details>
          <summary className="cursor-pointer">{t("affectedTasks", { number: affected.length })}</summary>
          <ul className="space-y-2 border-s-2 ps-3">
            {affected.map(task => <li key={task.id}>{link(task)}</li>)}
          </ul>
        </details>
      </li>)}
    </ol>
  </details>;
}
