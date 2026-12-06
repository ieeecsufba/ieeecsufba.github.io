#!/usr/bin/env node
/* ============================================================
 * Substitui os placeholders do site aos poucos.
 *
 *   npm run placeholders                       modo interativo (pergunta um por vez; Enter pula)
 *   npm run placeholders -- --list             mostra o que ainda falta
 *   npm run placeholders -- --only evento-1    interativo, só as chaves que contêm "evento-1"
 *   npm run placeholders -- --set missao "Texto da missão"
 *   npm run placeholders -- --set evento-1-foto "C:\fotos\palestra.jpg" --alt "Palestra no auditório"
 *   npm run placeholders -- --export           cria content/conteudo.json para ir preenchendo
 *   npm run placeholders -- --apply content/conteudo.json --simular    só mostra o que seria feito (não altera nada)
 *   npm run placeholders -- --apply content/conteudo.json              aplica os campos preenchidos
 *   npm run placeholders -- --desfazer         restaura os HTML do último backup (feito automaticamente antes de cada alteração)
 *   npm run placeholders:check                 falha (código 1) se ainda houver placeholders
 *
 * Cada placeholder do HTML tem uma chave: <span data-placeholder="evento-1-nome">[...]</span>.
 * A mesma chave vale em todas as páginas (ex.: o nome do evento 1 é trocado no carrossel e no calendário).
 *
 * No texto você pode usar:
 *   **negrito**                      -> <strong>negrito</strong>
 *   https://site.com                 -> link (abre em nova aba)
 *   Texto do link | https://site.com -> link com texto
 *   nome@dominio.com                 -> link de e-mail
 *   25/03/2026                       -> <time datetime="2026-03-25">25/03/2026</time>
 * Fotos: informe o caminho do arquivo; com "sharp" instalado (npm install) ela é convertida para
 * WebP (máx. 1600 px) e salva em img/. Sem "sharp", o arquivo é só copiado.
 * ============================================================ */
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const ROOT = path.join(__dirname, '..');
let sharp = null, sharpError = '';
try { sharp = require('sharp'); } catch (e) { sharpError = String(e.message || e).split('\n')[0]; }

// ---------------------------------------------------------------- arquivos e varredura
const SKIP = new Set(['node_modules', '.git', '.vscode', 'src', 'scripts', 'content']);
function listHtml(dir = ROOT, out = []) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (SKIP.has(e.name)) continue;
        const full = path.join(dir, e.name);
        if (e.isDirectory()) listHtml(full, out);
        else if (e.name.endsWith('.html')) out.push(path.relative(ROOT, full).split(path.sep).join('/'));
    }
    const rank = f => (f === 'index.html' ? 0 : f === '404.html' ? 99 : 1);
    return out.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(ROOT, f), s, 'utf8');

const SPAN_RE = () => /<span data-placeholder(?:="([^"]*)")?>([\s\S]*?)<\/span>/g;
const IMG_RE = () => /<img\b[^>]*?\bdata-placeholder(?:="([^"]*)")?(?=[\s>\/])[^>]*>/g;

// garante que todo placeholder tenha chave (placeholders antigos, sem chave, ganham "sem-chave-N")
function normalizeKeys(files) {
    let n = 0;
    for (const f of files) {
        let s = read(f), changed = false;
        s = s.replace(/<span data-placeholder>/g, () => { changed = true; return `<span data-placeholder="sem-chave-${++n}">`; });
        s = s.replace(/(<img\b[^>]*?\bdata-placeholder)(?=[\s>\/])(?!=)/g, (m) => { changed = true; return `${m}="sem-chave-${++n}"`; });
        if (changed) write(f, s);
    }
}

const stripTags = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const isGuide = s => /^\[[\s\S]*\]$/.test(s.trim());

function collect(files) {
    const groups = new Map();
    for (const f of files) {
        const s = read(f);
        const add = (key, type, current) => {
            if (!groups.has(key)) groups.set(key, { key, type, files: new Set(), current, order: groups.size });
            groups.get(key).files.add(f);
        };
        let m;
        const sre = SPAN_RE(); while ((m = sre.exec(s))) add(m[1], 'text', stripTags(m[2]));
        const ire = IMG_RE(); while ((m = ire.exec(s))) {
            const alt = (m[0].match(/\balt="([^"]*)"/) || [, ''])[1];
            add(m[1], 'image', alt);
        }
    }
    return [...groups.values()];
}

// ---------------------------------------------------------------- rótulos amigáveis
const FIELD = { foto: 'foto', nome: 'nome', local: 'local', data: 'data (DD/MM/AAAA)', horario: 'horário',
    formato: 'formato (Presencial / Online / Híbrido)', descricao: 'descrição' };
const MARCO_FIELD = { data: 'data (AAAA, MM/AAAA ou DD/MM/AAAA)', titulo: 'título', descricao: 'descrição', foto: 'foto' };
const STATIC = {
    missao: 'Início › Missão e visão › Nossa missão', visao: 'Início › Missão e visão › Nossa visão',
    'identificacao-capitulo': 'Início › Identificação institucional › Capítulo (ano de fundação, nº no vTools)',
    'identificacao-ramo': 'Início › Identificação institucional › Ramo (descrição e link)',
    'identificacao-secao': 'Início › Identificação institucional › Seção (descrição e link)',
    'calendario-intro': 'Início › Eventos em destaque › texto de apresentação',
    'calendario-pagina-intro': 'Página Calendário › texto de apresentação dos marcos',
    'membresia-intro': 'Início › Venha fazer parte do IEEE! › texto de apresentação',
    'link-filiacao-cs': 'Início › Benefícios › Computer Society › link de filiação (aceita link)',
    'advisor-nome': 'Início › Diretoria › nome do Advisor', 'advisor-foto': 'Início › Diretoria › foto do Advisor',
};
function label(key) {
    if (STATIC[key]) return STATIC[key];
    let m;
    if ((m = key.match(/^evento-(\d+)-(.+)$/))) return `Evento ${m[1]} › ${FIELD[m[2]] || m[2]}`;
    if ((m = key.match(/^marco-(\d+)-(.+)$/))) return `Calendário › Marco ${m[1]} › ${MARCO_FIELD[m[2]] || m[2]}`;
    if ((m = key.match(/^beneficio-(ieee|cs|capitulo)-(\d+)$/))) return `Início › Benefícios › ${{ ieee: 'IEEE', cs: 'Computer Society', capitulo: 'Capítulo CS UFBA' }[m[1]]} › benefício ${m[2]}`;
    return key;
}

// ---------------------------------------------------------------- backup / desfazer
const BACKUPS = path.join(ROOT, 'content', 'backups');
let backedUp = false;
function backupHtml() {
    if (backedUp) return;
    backedUp = true;
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const dir = path.join(BACKUPS, stamp);
    for (const f of listHtml()) {
        fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
        fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
    }
    const all = fs.readdirSync(BACKUPS).sort();
    for (const old of all.slice(0, Math.max(0, all.length - 15))) fs.rmSync(path.join(BACKUPS, old), { recursive: true, force: true });
    console.log(`(backup dos HTML em content/backups/${stamp})`);
}
function restoreBackup(name) {
    if (!fs.existsSync(BACKUPS)) { console.error('Nenhum backup encontrado.'); process.exit(1); }
    const all = fs.readdirSync(BACKUPS).sort();
    const pick = name || all[all.length - 1];
    if (!pick || !all.includes(pick)) { console.error(`Backup não encontrado. Disponíveis:\n  ${all.join('\n  ') || '(nenhum)'}`); process.exit(1); }
    const dir = path.join(BACKUPS, pick);
    const walk = (d, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); e.isDirectory() ? walk(f, out) : out.push(f); } return out; };
    let n = 0;
    for (const f of walk(dir)) { fs.copyFileSync(f, path.join(ROOT, path.relative(dir, f))); n++; }
    console.log(`Restaurado: ${n} arquivo(s) HTML do backup ${pick}.\nObs.: fotos já convertidas continuam em img/ (não atrapalham).`);
}

// ---------------------------------------------------------------- texto -> HTML
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
function toHtml(value) {
    const v = value.trim();
    const timeTag = (dd, mm, yyyy) => {
        const d = new Date(`${yyyy}-${mm}-${dd}T12:00:00`);
        return !isNaN(d) && d.getDate() === +dd ? `<time datetime="${yyyy}-${mm}-${dd}">${dd}/${mm}/${yyyy}</time>` : null;
    };
    const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    let m = v.match(/^(\d{4})$/);                                   // só o ano: 2019
    if (m) return `<time datetime="${m[1]}">${m[1]}</time>`;
    m = v.match(/^(\d{2})\/(\d{4})$/);                             // mês/ano: 03/2019
    if (m && +m[1] >= 1 && +m[1] <= 12) return `<time datetime="${m[2]}-${m[1]}">${MESES[+m[1] - 1]} de ${m[2]}</time>`;
    m = v.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (m && timeTag(m[1], m[2], m[3])) return timeTag(m[1], m[2], m[3]);
    m = v.match(/^(\d{2})\/(\d{2})\/(\d{4})\s*(?:a|à|até|-|–)\s*(\d{2})\/(\d{2})\/(\d{4})$/);   // intervalo: 25/03/2026 a 27/03/2026
    if (m && timeTag(m[1], m[2], m[3]) && timeTag(m[4], m[5], m[6])) return `${timeTag(m[1], m[2], m[3])} a ${timeTag(m[4], m[5], m[6])}`;
    m = v.match(/^(?:(.+?)\s*\|\s*)?(https?:\/\/\S+)$/);
    if (m) return `<a href="${esc(m[2])}" target="_blank" rel="noopener">${m[1] ? inline(m[1]) : esc(m[2])}<span class="sr-only"> (abre em nova aba)</span></a>`;
    m = v.match(/^(?:(.+?)\s*\|\s*)?([^\s@|]+@[^\s@|]+\.[^\s@|]+)$/);
    if (m) return `<a href="mailto:${esc(m[2])}">${m[1] ? inline(m[1]) : esc(m[2])}</a>`;
    return inline(v);
}

// ---------------------------------------------------------------- aplicar
function applyText(files, key, html /* null = manter o texto atual */) {
    let n = 0;
    for (const f of files) {
        const s = read(f);
        const out = s.replace(SPAN_RE(), (full, k, inner) => { if (k !== key) return full; n++; return html === null ? inner : html; });
        if (out !== s) write(f, out);
    }
    return n;
}
const prefixFor = f => (f === '404.html' ? '/' : '../'.repeat(f.split('/').length - 1));
function setAttr(tag, name, value) {
    const re = new RegExp(`\\s${name}="[^"]*"`);
    if (value === null) return tag.replace(re, '');
    if (re.test(tag)) return tag.replace(re, ` ${name}="${value}"`);
    return tag.replace(/\s*\/?>$/, m => ` ${name}="${value}"${m.trim() === '/>' ? ' />' : '>'}`);
}
function destFor(key) {
    let m;
    if ((m = key.match(/^evento-(\d+)-foto$/))) return `img/eventos/evento-${m[1]}`;
    if ((m = key.match(/^marco-(\d+)-foto$/))) return `img/marcos/marco-${m[1]}`;
    if (key === 'advisor-foto') return 'img/diretoria/advisor';
    return `img/${key}`;
}
async function applyImage(files, key, srcPath, alt) {
    const abs = path.resolve(srcPath.replace(/^["']|["']$/g, '').trim());
    const found = [abs, path.join(ROOT, srcPath), path.join(ROOT, 'img', srcPath)].find(p => fs.existsSync(p) && fs.statSync(p).isFile());
    if (!found) throw new Error(`Arquivo não encontrado: ${srcPath}`);
    let destRel = destFor(key), w = null, h = null;
    if (/\.hei[cf]$/i.test(found)) throw new Error('Formato HEIC/HEIF não é suportado pelo navegador nem pelo script. Converta a foto para JPG antes (no Windows: abra no app Fotos > "Salvar como" JPG).');
    if (!sharp) throw new Error('Para fotos é preciso o pacote "sharp" (converte para WebP e reduz o tamanho). Rode "npm install" na pasta do projeto e tente de novo.' + (sharpError ? ` Motivo do erro ao carregar: ${sharpError}` : ''));
    fs.mkdirSync(path.join(ROOT, path.dirname(destRel)), { recursive: true });
    if (!found.toLowerCase().endsWith('.svg')) {
        destRel += '.webp';
        await sharp(found).rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(ROOT, destRel));
        const meta = await sharp(path.join(ROOT, destRel)).metadata(); w = meta.width; h = meta.height;
    } else {
        destRel += '.svg';
        fs.copyFileSync(found, path.join(ROOT, destRel));
    }
    for (const f of files) {
        const s = read(f), pre = prefixFor(f);
        const out = s.replace(IMG_RE(), tag => {
            if (!new RegExp(`data-placeholder="${key}"`).test(tag)) return tag;
            tag = setAttr(tag, 'src', pre + destRel);
            tag = setAttr(tag, 'alt', esc(alt));
            tag = setAttr(tag, 'width', w ? String(w) : null);
            tag = setAttr(tag, 'height', h ? String(h) : null);
            return tag.replace(/\sdata-placeholder="[^"]*"/, '');
        });
        if (out !== s) write(f, out);
    }
    return destRel;
}

// ---------------------------------------------------------------- entrada interativa
let rl, queue = [], waiting = null, closed = false;
function openInput() {
    rl = readline.createInterface({ input: process.stdin });
    rl.on('line', l => { if (waiting) { const w = waiting; waiting = null; w(l); } else queue.push(l); });
    rl.on('close', () => { closed = true; if (waiting) { const w = waiting; waiting = null; w(null); } });
}
function ask(q) {
    process.stdout.write(q);
    const echo = v => { if (!process.stdin.isTTY && v !== null) process.stdout.write(v + '\n'); return v; };
    if (queue.length) return Promise.resolve(echo(queue.shift()));
    if (closed) return Promise.resolve(null);
    return new Promise(res => { waiting = v => res(echo(v)); });
}

// reorganiza o calendário por data depois de qualquer alteração (ver scripts/calendar.js)
function reorganizeCalendar() {
    try {
        const r = require('./calendar').organize({ quiet: true });
        if (r.changed) console.log('(calendário reorganizado por data; veja a ordem com "npm run calendar")');
    } catch (e) { console.log(`Aviso: não consegui reorganizar o calendário: ${e.message}`); }
}

// ---------------------------------------------------------------- comandos
const args = process.argv.slice(2);
const has = f => args.includes(f);
const opt = f => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };

const FIELD_ORDER = {
    evento: ['nome', 'data', 'local', 'horario', 'formato', 'descricao', 'foto'],
    marco: ['data', 'titulo', 'descricao', 'foto'],
};
function sortGroups(groups) {
    const re = /^(evento|marco)-(\d+)-(.+)$/;
    const base = {};
    for (const g of groups) { const m = g.key.match(re); if (m) base[m[1]] = Math.min(base[m[1]] ?? Infinity, g.order); }
    const pos = g => {
        const m = g.key.match(re);
        if (!m) return g.order;
        const r = FIELD_ORDER[m[1]].indexOf(m[3]);
        return base[m[1]] + (+m[2]) * 0.01 + (r < 0 ? 99 : r) * 0.0001;
    };
    return [...groups].sort((x, y) => pos(x) - pos(y));
}

function pendingGroups(only) {
    const files = listHtml();
    normalizeKeys(files);
    let groups = collect(files);
    if (only) {
        const exact = groups.filter(g => g.key === only || g.key.startsWith(only.endsWith('-') ? only : only + '-'));
        groups = exact.length ? exact : groups.filter(g => g.key.includes(only));
    }
    return sortGroups(groups);
}

async function applyGroup(g, value, alt) {
    const files = [...g.files];
    if (g.type === 'image') {
        const dest = await applyImage(files, g.key, value, alt);
        return `foto salva em ${dest}`;
    }
    const n = applyText(files, g.key, value === null ? null : toHtml(value));
    return `${n} ocorrência(s) em ${files.join(', ')}`;
}

function printList(groups) {
    if (!groups.length) { console.log('Nenhum placeholder pendente.'); return; }
    console.log(`Placeholders pendentes: ${groups.length}\n`);
    for (const g of groups) {
        const hint = g.type === 'image' ? '(foto)' : (g.current.length > 60 ? g.current.slice(0, 57) + '...' : g.current);
        console.log(`  • ${g.key.padEnd(26)} ${label(g.key)}`);
        console.log(`      ${hint}  [${[...g.files].join(', ')}]`);
    }
}

async function main() {
    if (has('--help') || has('-h')) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 28).map(l => l.replace(/^ ?\* ?/, '')).join('\n')); return; }

    const only = opt('--only');
    const groups = pendingGroups(only);

    if (has('--desfazer')) { restoreBackup(opt('--desfazer')); return; }

    if (has('--check')) {
        if (groups.length) { console.error(`Ainda há ${groups.length} placeholder(s) pendente(s). Rode: npm run placeholders:list`); process.exit(1); }
        console.log('OK: nenhum placeholder pendente.'); return;
    }
    if (has('--list') || has('-l')) { printList(groups); return; }

    if (has('--export')) {
        const outFile = path.join(ROOT, opt('--export') && !opt('--export').startsWith('--') ? opt('--export') : 'content/conteudo.json');
        fs.mkdirSync(path.dirname(outFile), { recursive: true });
        const obj = {};
        for (const g of groups) obj[g.key] = g.type === 'image'
            ? { onde: label(g.key), valor: '', alt: '', dica: 'valor = caminho da foto (use / no Windows: C:/fotos/a.jpg); alt = descrição da foto (obrigatória)' }
            : { onde: label(g.key), valor: '', dica: g.current };
        fs.writeFileSync(outFile, JSON.stringify(obj, null, 2) + '\n', 'utf8');
        console.log(`Arquivo criado: ${path.relative(ROOT, outFile)} (${groups.length} itens). Preencha "valor" aos poucos e rode:\n  npm run placeholders -- --apply ${path.relative(ROOT, outFile)}`);
        return;
    }

    if (has('--set')) {
        const key = opt('--set'), value = args[args.indexOf('--set') + 2];
        const g = groups.find(x => x.key === key);
        if (!g) { console.error(`Chave não encontrada (ou já preenchida): ${key}\nRode "npm run placeholders:list" para ver as pendentes.`); process.exit(1); }
        if (g.type === 'image' && !opt('--alt')) { console.error('Para fotos, informe também --alt "descrição da foto".'); process.exit(1); }
        backupHtml();
        console.log(`✔ ${key}: ${await applyGroup(g, value, opt('--alt'))}`);
        reorganizeCalendar(); return;
    }

    if (has('--apply')) {
        const file = path.resolve(opt('--apply'));
        let data;
        try { data = JSON.parse(fs.readFileSync(file, 'utf8')); }
        catch (e) {
            console.error(`Não consegui ler ${opt('--apply')}: ${e.message}\n` +
                'Dicas: use aspas duplas; não deixe vírgula depois do último item; em caminhos do Windows use / (C:/fotos/a.jpg) ou \\\\ (dobrada).');
            process.exit(1);
        }
        const dry = has('--simular');
        if (!dry) backupHtml();
        let done = 0, skipped = 0, errors = 0;
        for (const [key, raw] of Object.entries(data)) {
            const value = typeof raw === 'string' ? raw : raw.valor;
            const g = groups.find(x => x.key === key);
            if (!value || !String(value).trim()) { skipped++; continue; }
            if (!g) { console.log(`- ${key}: já preenchido ou inexistente (ignorado)`); continue; }
            const v = String(value);
            if (g.type === 'image') {
                const bad = /[\x00-\x1f]/.test(v);
                const alt = (raw.alt || '').trim();
                const exists = !bad && [path.resolve(v), path.join(ROOT, v), path.join(ROOT, 'img', v)].some(p => fs.existsSync(p) && fs.statSync(p).isFile());
                const problem = bad ? 'o caminho tem caracteres inválidos (barras invertidas? use / ou \\\\ no JSON)' : !exists ? 'arquivo não encontrado'
                    : /\.hei[cf]$/i.test(v) ? 'HEIC não é suportado: converta a foto para JPG antes'
                    : !sharp ? `o pacote sharp não carregou (rode "npm install"${sharpError ? '; erro: ' + sharpError : ''})` : !alt ? 'falta o campo "alt" (descrição da foto)' : null;
                if (problem) { console.log(`✖ ${key}: ${problem}`); errors++; continue; }
            }
            if (dry) { console.log(`• ${key}: ${g.type === 'image' ? 'foto ' + v : v === '@manter' ? '(manter texto atual)' : '"' + (v.length > 70 ? v.slice(0, 67) + '...' : v) + '"'}`); done++; continue; }
            try {
                const text = v.replace(/\s*[\r\n]+\s*/g, ' ');
                const msg = g.type === 'image' ? await applyGroup(g, v, raw.alt)
                    : v.trim() === '@manter' ? await applyGroup(g, null) : await applyGroup(g, text);
                console.log(`✔ ${key}: ${msg}`); done++;
            } catch (e) { console.log(`✖ ${key}: ${e.message}`); errors++; }
        }
        console.log(`\n${dry ? 'SIMULAÇÃO (nada foi alterado): seriam aplicados' : 'Aplicados'}: ${done} | com erro: ${errors} | em branco: ${skipped}`);
        if (!dry && done) reorganizeCalendar();
        if (errors) console.log('Corrija os itens com ✖ no JSON e rode de novo (os já aplicados não são repetidos).');
        return;
    }

    // ---- interativo
    if (!groups.length) { console.log('Nenhum placeholder pendente. 🎉'); return; }
    backupHtml();
    openInput();
    console.log(`\nPlaceholders pendentes: ${groups.length}`);
    console.log('Enter = pular | "sair" = encerrar | "ok" = aceitar o texto atual (quando já foi escrito à mão)');
    console.log('Texto aceita **negrito**, links ("Texto | https://...") e datas (DD/MM/AAAA).\n');
    let applied = 0, i = 0;
    for (const g of groups) {
        i++;
        console.log(`[${i}/${groups.length}] ${label(g.key)}   (${g.key})`);
        console.log(`   aparece em: ${[...g.files].join(', ')}`);
        const written = g.type === 'text' && g.current && !isGuide(g.current);
        if (g.type === 'image') {
            const file = await ask('   Arquivo da foto (arraste o arquivo aqui ou digite o caminho): ');
            if (file === null || /^(sair|q|exit)$/i.test(file.trim())) break;
            if (!file.trim()) { console.log('   → pulado\n'); continue; }
            const alt = await ask('   Descrição da foto (texto alternativo, obrigatório): ');
            if (alt === null) break;
            if (!alt.trim()) { console.log('   → sem descrição, pulado\n'); continue; }
            try { console.log(`   ✔ ${await applyGroup(g, file, alt.trim())}\n`); applied++; }
            catch (e) { console.log(`   ✖ ${e.message}\n`); }
            continue;
        }
        console.log(written ? `   texto atual: ${g.current.length > 110 ? g.current.slice(0, 107) + '...' : g.current}` : `   modelo: ${g.current}`);
        const v = await ask('   Novo texto: ');
        if (v === null || /^(sair|q|exit)$/i.test(v.trim())) break;
        if (!v.trim()) { console.log('   → pulado\n'); continue; }
        if (/^ok$/i.test(v.trim())) {
            if (!written) { console.log('   → "ok" só vale para texto já escrito; pulado\n'); continue; }
            console.log(`   ✔ ${await applyGroup(g, null)}\n`); applied++; continue;
        }
        console.log(`   ✔ ${await applyGroup(g, v)}\n`); applied++;
    }
    if (rl) rl.close();
    if (applied) reorganizeCalendar();
    const left = pendingGroups(only).length;
    console.log(`\nAplicados nesta sessão: ${applied} | ainda pendentes: ${left}`);
    console.log('Dica: rode "npm run stamp" para atualizar a data de "Última atualização" e "npm run placeholders:check" antes do envio.');
}

main().catch(e => { console.error('Erro:', e.message); process.exit(1); });
