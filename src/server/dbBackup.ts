import fs from "node:fs";
import path from "node:path";
import { getDbPath, resolveDataDir } from "./db";

export const BACKUP_KEEP = 14;
/** Minimum gap between automatic backups (gestao login). */
export const AUTO_BACKUP_MIN_MS = 24 * 60 * 60 * 1000;

export type BackupResult = {
  ok: true;
  backupPath: string;
  dbPath: string;
  pruned: number;
  skipped?: boolean;
  reason?: string;
};

function stampLocal(d = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
    `-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  );
}

export function resolveBackupDir() {
  const dir = path.join(resolveDataDir(), "backups");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function listBackupFiles(dir: string) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => /^fogo-\d{8}-\d{6}\.sqlite$/i.test(name))
    .map((name) => {
      const full = path.join(dir, name);
      const st = fs.statSync(full);
      return { name, full, mtimeMs: st.mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);
}

export function pruneOldBackups(keep = BACKUP_KEEP) {
  const dir = resolveBackupDir();
  const files = listBackupFiles(dir);
  let pruned = 0;
  for (const file of files.slice(Math.max(0, keep))) {
    try {
      fs.unlinkSync(file.full);
      pruned += 1;
    } catch {
      /* ignore */
    }
  }
  return pruned;
}

/**
 * Copy live DB into data/backups/fogo-YYYYMMDD-HHMMSS.sqlite
 * Safe with journal_mode=DELETE + synchronous=FULL used by getDb().
 */
export function backupSqliteDb(opts?: { keep?: number }): BackupResult {
  const dbPath = getDbPath();
  if (!fs.existsSync(dbPath)) {
    throw new Error(`Banco não encontrado: ${dbPath}`);
  }

  const dir = resolveBackupDir();
  const backupPath = path.join(dir, `fogo-${stampLocal()}.sqlite`);
  fs.copyFileSync(dbPath, backupPath);

  const pruned = pruneOldBackups(opts?.keep ?? BACKUP_KEEP);
  return { ok: true, backupPath, dbPath, pruned };
}

function lastAutoMarkerPath() {
  return path.join(resolveBackupDir(), ".last-auto-backup");
}

/** At most one automatic backup per 24h (called after successful gestao login). */
export function maybeAutoBackupOnGestaoLogin(): BackupResult {
  const marker = lastAutoMarkerPath();
  let last = 0;
  try {
    last = Number(fs.readFileSync(marker, "utf8").trim()) || 0;
  } catch {
    last = 0;
  }
  const now = Date.now();
  if (last && now - last < AUTO_BACKUP_MIN_MS) {
    return {
      ok: true,
      backupPath: "",
      dbPath: getDbPath(),
      pruned: 0,
      skipped: true,
      reason: "throttled",
    };
  }

  const result = backupSqliteDb();
  try {
    fs.writeFileSync(marker, String(now), "utf8");
  } catch {
    /* ignore */
  }
  return result;
}
