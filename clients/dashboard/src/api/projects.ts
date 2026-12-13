import { apiFetch } from "@/lib/api-client";

type Named = { id: string; title: string; owner: string };
type Data = {
  initiatives: Named[];
  projects: (Named & { initiativeId: string })[];
  items: (Named & { projectId: string; due: string; prerequisite: string | null; done: boolean })[];
  notes: { projectId: string; health: "onTrack" | "atRisk"; note: string; author: string; recorded: string }[];
};
export type Edit =
  | { route: "manage"; action: "initiative" | "project" | "health"; title: string; owner: string; parent?: string }
  | { route: "update"; action: "item"; id: string; title: string; owner: string; due: string }
  | { route: "update"; action: "link" | "complete"; id: string; prerequisite?: string | null };

type ResponseData = { revision: number; data: Data };
const base = "/api/v1/projects";
export const readWorkspace = () => apiFetch<ResponseData>(base + "/workspace");

export function saveWorkspace({ revision, edit }: { revision: number; edit: Edit }) {
  const { route, ...payload } = edit;
  return apiFetch<ResponseData>(base + "/" + route, {
    method: "POST",
    body: JSON.stringify({ revision, ...payload }),
  });
}
