// Last good hader catalogue and sync health, kept in files on the server. Server-only.
//
// When a sync fails the site serves this snapshot instead of falling back to the
// old built-in catalogue, so customers keep seeing the client's latest prices and stock.
//
// The folder is outside the app, which every deploy replaces: ~/organoli-data, or DATA_DIR.
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import type { RawProduct } from "./normalize";

export interface Snapshot {
  raws: RawProduct[];
  imageUrls: [string, string][];
  count: number;
  hash: string;
  savedAt: string;
}

export interface SyncStatus {
  ok: boolean;
  lastOkAt: string | null;
  lastFailAt: string | null;
  lastError: string | null;
  lastAlertAt: string | null;
  lastCheckAt: string | null;
  products: number | null;
}

const file = (name: string) => path.join(/* turbopackIgnore: true */ process.env.DATA_DIR ?? path.join(homedir(), "organoli-data"), name);

/** null when the file doesn't exist yet or can't be parsed; other errors throw. */
async function readJson<T>(name: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(file(name), "utf8")) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT" || e instanceof SyntaxError) return null;
    throw e;
  }
}

/** Written beside the target then renamed, so another app process never reads half a file. */
async function writeJson(name: string, value: unknown) {
  const target = file(name);
  const tmp = `${target}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(tmp, JSON.stringify(value));
  await rename(tmp, target);
}

export const readSnapshot = () => readJson<Snapshot>("catalog-snapshot.json");

export const writeSnapshot = (s: Omit<Snapshot, "savedAt">) => writeJson("catalog-snapshot.json", { ...s, savedAt: new Date().toISOString() });

export async function readStatus(): Promise<SyncStatus> {
  return (await readJson<SyncStatus>("sync-status.json")) ?? { ok: true, lastOkAt: null, lastFailAt: null, lastError: null, lastAlertAt: null, lastCheckAt: null, products: null };
}

export async function recordCheck(result: { ok: true; products: number } | { ok: false; error: string }, alerted: boolean) {
  const prev = await readStatus();
  const now = new Date().toISOString();
  await writeJson("sync-status.json", {
    ...prev,
    ok: result.ok,
    lastCheckAt: now,
    ...(result.ok ? { lastOkAt: now, products: result.products } : { lastFailAt: now, lastError: result.error }),
    ...(alerted ? { lastAlertAt: now } : {}),
  } satisfies SyncStatus);
}
