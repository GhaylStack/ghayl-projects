import { apiFetch } from "@/lib/api-client";

type Named = { id: string; title: string; owner: string; member?: string; objective?: string };
export type Item = Named & {
  projectId: string; due: string; prerequisite: string | null; done: boolean;
  start?: string; active: boolean; phase?: string; milestone: boolean; baseline?: string;
};
type Metric = { baseline: number; current: number; target: number; observed: string };
type Data = {
  measurements: (Metric & { initiativeId: string; unit: string; title: string })[];
  initiatives: Named[];
  projects: (Named & { initiativeId: string })[];
  items: Item[];
  notes: { projectId: string; health: "onTrack" | "atRisk"; note: string; next?: string; riskOwner?: string; review?: string; author: string; recorded: string }[];
};
export type Edit =
  | { route: "manage"; action: "initiative" | "project" | "health"; title: string; owner: string; parent?: string; next?: string; objective?: string; member?: string; riskOwner?: string; review?: string }
  | (Metric & { route: "manage"; action: "measure"; title: string; owner: string; parent: string })
  | { route: "update"; action: "item" | "revise"; milestone?: boolean; phase?: string; start?: string; member?: string; id: string; title: string; owner: string; due: string }
  | { route: "update"; action: "link" | "start" | "complete"; id: string; prerequisite?: string | null };

type ResponseData = { revision: number; data: Data };
const base = "/api/v1/projects";
export const readUnits = () => apiFetch<{ id: string; name: string; arabicName?: string }[]>(base + "/units");
const scope = (unit: string) => unit ? "?unit=" + encodeURIComponent(unit) : "";
export const readWorkspace = (unit: string) => apiFetch<ResponseData>(base + "/workspace" + scope(unit));

export function saveWorkspace({ unit, revision, edit, operation }: { unit: string; operation: string; revision: number; edit: Edit }) {
  const { route, ...payload } = edit;
  return apiFetch<ResponseData>(base + "/" + route + scope(unit), {
    method: "POST",
    body: JSON.stringify({ revision, operation, ...payload }),
  });
}
