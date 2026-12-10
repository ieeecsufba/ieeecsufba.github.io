/* Atualiza a "Última atualização" do rodapé (todas as páginas) e o <lastmod> do sitemap.
 * Uso:  npm run stamp                 -> usa a data de hoje (fuso America/Bahia)
 *       npm run stamp -- 2026-12-09   -> usa a data informada (AAAA-MM-DD)
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const arg = process.argv[2];
const iso = arg && /^\d{4}-\d{2}-\d{2}$/.test(arg)
    ? arg
    : new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bahia' });
const [y, m, d] = iso.split('-');
const br = `${d}/${m}/${y}`;

const SKIP = new Set(['node_modules', '.git', '.vscode']);
let changed = 0;

const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (SKIP.has(entry.name)) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) { walk(full); continue; }
        const isHtml = entry.name.endsWith('.html');
        if (!isHtml && entry.name !== 'sitemap.xml') continue;
        const before = fs.readFileSync(full, 'utf8');
        const after = isHtml
            ? before.replace(/<time class="last-update" datetime="[^"]*">[^<]*<\/time>/g,
                `<time class="last-update" datetime="${iso}">${br}</time>`)
            : before.replace(/<lastmod>[^<]*<\/lastmod>/g, `<lastmod>${iso}</lastmod>`);
        if (after !== before) {
            fs.writeFileSync(full, after);
            changed += 1;
            console.log('atualizado:', path.relative(root, full));
        }
    }
};
walk(root);
console.log(`Data aplicada: ${br} (${changed} arquivo(s) alterado(s))`);
