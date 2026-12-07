import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

function readEnvDatabasePath() {
  if (process.env.DATABASE_PATH?.trim()) {
    return process.env.DATABASE_PATH.trim();
  }
  for (const filename of ['.env.local', '.env']) {
    const filePath = path.resolve(filename);
    if (!fs.existsSync(filePath)) continue;
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      if (line.startsWith('DATABASE_PATH=')) {
        const val = line.slice('DATABASE_PATH='.length).trim().replace(/^['"]|['"]$/g, '');
        if (val) return val;
      }
    }
  }
  return './data/xmas-post.db';
}

function formatTimestamp(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-` +
    `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  );
}

async function main() {
  const sourcePath = path.resolve(process.argv[2] || readEnvDatabasePath());
  const outputDir = path.resolve(process.argv[3] || './backups');

  if (!fs.existsSync(sourcePath)) {
    console.error(`[backup:db] Source database not found: ${sourcePath}`);
    process.exit(1);
  }

  fs.mkdirSync(outputDir, { recursive: true });
  const targetPath = path.join(outputDir, `xmas-post-${formatTimestamp(new Date())}.db`);

  const db = new Database(sourcePath, { readonly: true, fileMustExist: true });
  try {
    await db.backup(targetPath);
  } finally {
    db.close();
  }

  const stat = fs.statSync(targetPath);
  console.log(`[backup:db] Hot backup created: ${targetPath} (${stat.size} bytes)`);
}

main().catch((err) => {
  console.error('[backup:db] Backup failed:', err);
  process.exit(1);
});
