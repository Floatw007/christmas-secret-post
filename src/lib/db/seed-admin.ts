import { createDatabase, ensureInitialAdmin } from '@/lib/db';

function main() {
  const dbPath = process.env.DATABASE_PATH?.trim() || './data/xmas-post.db';
  const db = createDatabase(dbPath);
  try {
    const created = ensureInitialAdmin(db, {
      username: process.env.ADMIN_INIT_USERNAME || 'postmaster',
      password: process.env.ADMIN_INIT_PASSWORD || 'xmas-admin-2026',
      realName: process.env.ADMIN_INIT_REAL_NAME || '邮局长',
      codename: process.env.ADMIN_INIT_CODENAME || '圣诞邮局长',
    });

    if (created) {
      console.log('Initialized postmaster admin account.');
    } else {
      console.log('Admin account already exists or username/codename is already in use.');
    }
  } finally {
    db.close();
  }
}

main();
