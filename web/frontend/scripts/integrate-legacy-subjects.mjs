import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const legacyRoot = path.join(frontendRoot, 'public', 'legacy');
const themePath = path.join(legacyRoot, 'css', 'nerdlyy-current.css');
let updated = 0;

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(fullPath);
      continue;
    }
    if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.html')) continue;

    let html = await readFile(fullPath, 'utf8');
    const relativeTheme = path.relative(path.dirname(fullPath), themePath).split(path.sep).join('/');
    const href = relativeTheme.startsWith('.') ? relativeTheme : './' + relativeTheme;
    const marker = 'nerdlyy-current.css';

    if (!html.includes(marker)) {
      const link = '<link rel="stylesheet" href="' + href + '" data-nerdlyy-current-theme>';
      if (/<\/head>/i.test(html)) html = html.replace(/<\/head>/i, link + '\n</head>');
      else html = link + '\n' + html;
    }

    /* In the original root deployment an empty data-root meant /. The imported
       app lives below /legacy/, so map only root pages to that base. Deep pages
       already declare ../ and must retain their relative depth. */
    html = html.replace(/data-root=""/g, 'data-root="/legacy/"');

    html = html.replace(
      /(<meta\s+name=["']theme-color["']\s+content=["'])#[0-9a-f]{3,8}(["'][^>]*>)/gi,
      '$1#192D4F$2',
    );

    await writeFile(fullPath, html);
    updated += 1;
  }
}

await walk(legacyRoot);
const aiPath = path.join(legacyRoot, 'js', 'core', 'ai-teacher.js');
let ai = await readFile(aiPath, 'utf8');
const oldApi = "function api(path) { return root() + path; }";
if (ai.includes(oldApi)) {
  ai = ai.replace(oldApi, "function api(path) { return '/api/ai-teacher'; }");
  await writeFile(aiPath, ai);
}
console.log('Applied Nerdlyy current theme to ' + updated + ' imported HTML pages.');
