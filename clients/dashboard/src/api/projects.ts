import { apiFetch } from "@/lib/api-client";

type Named = { id: string; title: string; owner: string; member?: string; objective?: string };
export type Calendar = Named & { weekdays: number[]; hoursPerDay: number; daysOff: string[] };
export type Load = { resourceId: string; date: string; hours: number; capacity: number; overloaded: boolean; originalHours?: number };
type Estimate = { resourceId?: string; estimateHours?: number };
type Move = { id: string; start: string; due: string; resourceId?: string };
export type ScheduleMove = { id: string; originalStart?: string | null; originalDue: string; start: string; due: string };
export type SchedulePlan = { moves: ScheduleMove[]; problem?: "missing" | "cycle" | "locked" | "calendar" | "capacity" | null };
type Scenario = {
  moves?: Array<{ taskId: string; taskTitle: string; resourceId: string; resourceTitle: string;
    originalResourceId: string; originalResourceTitle: string; originalStart?: string; originalDue: string;
    start: string; due: string; estimateHours: number }>;
  title: string; owner: string; version: number; taskId: string; resourceId: string; estimateHours: number; start: string; due: string;
  originalStart?: string; originalDue: string; baseRevision: number; actor: string; recorded: string; loads: Load[];
};
export type Item = Named & Estimate & {
  projectId: string; due: string; prerequisite: string | null; done: boolean;
  start?: string; active: boolean; phase?: string; milestone: boolean; baseline?: string;
};
type Metric = { baseline: number; current: number; target: number; observed: string };
export type Data = {
  portfolios?: (Named & { parent?: string })[];
  calendars?: Calendar[];
  scenarios?: Scenario[];
  loads?: Load[];
  rollups?: { portfolioId: string; projects: number; total: number; done: number; estimateHours: number }[];
  measurements: (Metric & { initiativeId: string; unit: string; title: string })[];
  initiatives: (Named & { portfolioId?: string })[];
  projects: (Named & { initiativeId: string })[];
  items: Item[];
  notes: { projectId: string; health: "onTrack" | "atRisk"; note: string; next?: string; riskOwner?: string; review?: string; author: string; recorded: string }[];
};
export type Edit =
  | { route: "update"; action: "reschedule"; id: string; approvedMoves: ScheduleMove[] }
  | { route: "manage"; action: "portfolio" | "movePortfolio" | "assignPortfolio"; id?: string; parent?: string; title: string; owner: string }
  | (Omit<Calendar, "id"> & { route: "manage"; action: "calendar"; id?: string })
  | (Pick<Scenario, "title" | "owner" | "version"> & { route: "manage"; action: "scenario"; moves: Move[] })
  | (Pick<Scenario, "title" | "owner" | "start" | "due" | "version"> & { route: "manage"; action: "scenario"; id: string })
  | { route: "manage"; action: "initiative" | "project" | "health"; title: string; owner: string; parent?: string; next?: string; objective?: string; member?: string; riskOwner?: string; review?: string }
  | (Metric & { route: "manage"; action: "measure"; title: string; owner: string; parent: string })
  | (Estimate & { route: "update"; action: "item" | "revise"; milestone?: boolean; phase?: string; start?: string; member?: string; id: string; title: string; owner: string; due: string })
  | { route: "update"; action: "link" | "start" | "complete"; id: string; prerequisite?: string | null };

type ResponseData = { revision: number; data: Data };
const base = "/api/v1/projects";
export const readUnits = () => apiFetch<{ id: string; name: string; arabicName?: string }[]>(base + "/units");
const scope = (unit: string) => unit ? "?unit=" + encodeURIComponent(unit) : "";
export const readWorkspace = (unit: string) => apiFetch<ResponseData>(base + "/workspace" + scope(unit));
export const previewSchedule = (unit: string, revision: number, id: string) =>
  apiFetch<SchedulePlan>(base + "/reschedule-preview" + scope(unit), {
    method: "POST", cache: "no-store", body: JSON.stringify({ revision, id }),
  });

export function saveWorkspace({ unit, revision, edit, operation }: { unit: string; operation: string; revision: number; edit: Edit }) {
  const { route, ...payload } = edit;
  return apiFetch<ResponseData>(base + "/" + route + scope(unit), {
    method: "POST",
    body: JSON.stringify({ revision, operation, ...payload }),
  });
}
