const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');

function loadRootEnv() {
  const result = {};
  const envFile = ['.env', '.env.local']
    .map((name) => path.join(rootDir, name))
    .find((filePath) => fs.existsSync(filePath));

  if (!envFile) {
    return result;
  }

  const lines = fs.readFileSync(envFile, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const line = trimmed.startsWith('export ') ? trimmed.slice(7).trim() : trimmed;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key) {
      result[key] = value;
    }
  }
  return result;
}

const fileEnv = loadRootEnv();
const rawDbPath = fileEnv.DATABASE_PATH || process.env.DATABASE_PATH || './data/xmas-post.db';
const resolvedDbPath = path.isAbsolute(rawDbPath)
  ? rawDbPath
  : path.resolve(rootDir, rawDbPath);
const appPort = fileEnv.APP_PORT || fileEnv.PORT || process.env.APP_PORT || process.env.PORT || '3000';

module.exports = {
  apps: [
    {
      name: 'christmas-secret-post',
      script: path.join(rootDir, '.next/standalone/server.js'),
      cwd: rootDir,
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',
      env: {
        ...fileEnv,
        NODE_ENV: 'production',
        HOSTNAME: '0.0.0.0',
        PORT: appPort,
        DATABASE_PATH: resolvedDbPath,
      },
    },
  ],
};
