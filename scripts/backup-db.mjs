/**
 * Manual SQLite backup for the store owner.
 *
 * Usage (from project root):
 *   npm run db:backup
 *   node scripts/backup-db.mjs
 *   node scripts/backup-db.mjs --keep 14
 *
 * Env:
 *   FOGO_DATA_DIR  — optional absolute data directory (default: <cwd>/data)
 */
import fs from "node:fs";
import path from "node:path";

const KEEP = Number(
  process.argv.includes("--keep")
    ? process.argv[process.argv.indexOf("--keep") + 1]
    : process.env.FOGO_BACKUP_KEEP || 14,
);

function dataDir() {
  const fromEnv = process.env.FOGO_DATA_DIR?.trim();
  return fromEnv
    ? path.resolve(fromEnv)
    : path.join(process.cwd(), "data");
}

function stampLocal(d = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
    `-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  );
}

function prune(dir, keep) {
  const files = fs
    .readdirSync(dir)
    .filter((name) => /^fogo-\d{8}-\d{6}\.sqlite$/i.test(name))
    .map((name) => {
      const full = path.join(dir, name);
      return { full, mtimeMs: fs.statSync(full).mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);
  let pruned = 0;
  for (const file of files.slice(Math.max(0, keep))) {
    fs.unlinkSync(file.full);
    pruned += 1;
  }
  return pruned;
}

const root = dataDir();
const dbPath = path.join(root, "fogo.sqlite");
const backupDir = path.join(root, "backups");
fs.mkdirSync(backupDir, { recursive: true });

if (!fs.existsSync(dbPath)) {
  console.error(`DB not found: ${dbPath}`);
  process.exit(1);
}

const backupPath = path.join(backupDir, `fogo-${stampLocal()}.sqlite`);
fs.copyFileSync(dbPath, backupPath);
const pruned = prune(backupDir, Number.isFinite(KEEP) ? KEEP : 14);

console.log(
  JSON.stringify(
    {
      ok: true,
      dbPath: path.resolve(dbPath),
      backupPath: path.resolve(backupPath),
      keep: Number.isFinite(KEEP) ? KEEP : 14,
      pruned,
      bytes: fs.statSync(backupPath).size,
    },
    null,
    2,
  ),
);
