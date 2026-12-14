export const panel = "min-w-0 space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4";
export const choice = "block min-h-9 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-card)] px-2";
export const layout = "grid [&>label]:min-w-0 items-end gap-3 sm:grid-cols-2 lg:grid-cols-3";
export const field = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
