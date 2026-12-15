/**
 * Restore live SQLite from a backup file.
 *
 * STOP the Next.js server before running this.
 *
 * Usage:
 *   npm run db:restore -- data/backups/fogo-20260310-133000.sqlite
 *   node scripts/restore-db.mjs data/backups/fogo-YYYYMMDD-HHMMSS.sqlite
 *
 * Creates a safety copy of the current DB first:
 *   data/backups/fogo-pre-restore-YYYYMMDD-HHMMSS.sqlite
 */
import fs from "node:fs";
import path from "node:path";

const srcArg = process.argv[2];
if (!srcArg) {
  console.error(
    "Usage: node scripts/restore-db.mjs <path-to-backup.sqlite>",
  );
  process.exit(1);
}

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

const root = dataDir();
const dbPath = path.join(root, "fogo.sqlite");
const backupDir = path.join(root, "backups");
fs.mkdirSync(backupDir, { recursive: true });

const src = path.resolve(srcArg);
if (!fs.existsSync(src)) {
  console.error(`Backup not found: ${src}`);
  process.exit(1);
}

if (fs.existsSync(dbPath)) {
  const safety = path.join(
    backupDir,
    `fogo-pre-restore-${stampLocal()}.sqlite`,
  );
  fs.copyFileSync(dbPath, safety);
  console.log(`Safety copy: ${safety}`);
}

fs.copyFileSync(src, dbPath);
console.log(
  JSON.stringify(
    {
      ok: true,
      restoredFrom: src,
      dbPath: path.resolve(dbPath),
      bytes: fs.statSync(dbPath).size,
    },
    null,
    2,
  ),
);
