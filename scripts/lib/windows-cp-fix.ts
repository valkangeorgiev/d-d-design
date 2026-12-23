import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';

/**
 * fs.cpSync на Node 22 за Windows срива процеса без съобщение, когато в пътя има кирилица
 * (тук „WEB Проекти“). С filter Node минава през своя JavaScript вариант, който работи.
 * Във Vercel (Linux) нищо не се променя.
 */
if (process.platform === 'win32' && /[^\x00-\x7f]/.test(process.cwd())) {
  const original = fs.cpSync;
  fs.cpSync = (from, to, options) => original(from, to, { filter: () => true, ...options });
  syncBuiltinESMExports();
}
