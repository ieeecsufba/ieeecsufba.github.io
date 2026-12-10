#!/usr/bin/env node
/* Organiza por data as páginas Eventos e Calendário (e, opcionalmente, o carrossel da página inicial).
 *
 *   npm run calendar                    ordena os eventos (página Eventos) e os marcos (página Calendário)
 *   npm run calendar -- --carrossel     ordena também o carrossel "Eventos em destaque" pela mesma ordem
 *   npm run calendar -- --simular       só mostra a ordem, sem alterar os arquivos
 *
 * Como funciona:
 *  - A data vem de <time datetime="AAAA-MM-DD"> (ou "AAAA-MM" / "AAAA"), que o script de placeholders cria
 *    quando você informa a data. Itens com data ficam do mais antigo para o mais novo; sem data ficam no final.
 *  - Página Eventos: cada cartão <article id="evento-N"> é reposicionado na grade.
 *  - Página Calendário (marcos da história): os itens <li id="marco-N"> são agrupados por ano e os títulos de ano
 *    são criados automaticamente (você não precisa criar nem editar). Sem data: "Data a definir".
 *  - Os ids (evento-1, marco-2...) não mudam, então os links "Saiba mais" continuam certos.
 * O script de placeholders já roda este organizador sozinho depois de cada alteração.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(ROOT, f), s, 'utf8');

const dateSort = (a, b) => {
    if (a.date && b.date) return a.date.localeCompare(b.date) || a.order - b.order;
    if (a.date) return -1;
    if (b.date) return 1;
    return a.order - b.order;
};

// ---------------------------------------------------------------- página Eventos
function organizeEvents(simulate) {
    const file = 'events/index.html';
    const html = read(file);
    const main = html.match(/<main\b[\s\S]*?<\/main>/);
    if (!main) return { changed: false, order: [] };
    const re = /<article\b[\s\S]*?<\/article>/g;
    const cards = [];
    let m, first = -1, last = -1, order = 0;
    while ((m = re.exec(main[0]))) {
        if (first < 0) first = m.index;
        last = m.index + m[0].length;
        const d = m[0].match(/<p class="event-date"><time[^>]*datetime="([\d-]+)"/);
        const id = (m[0].match(/<article\b[^>]*\bid="(evento-\d+)"/) || [])[1];
        cards.push({ raw: m[0], date: d ? d[1] : null, id, order: order++, title: (m[0].match(/<h2[^>]*>([\s\S]*?)<\/h2>/) || [, ''])[1].trim() });
    }
    if (!cards.length) return { changed: false, order: [] };
    const sorted = [...cards].sort(dateSort);
    const rebuilt = sorted.map(c => c.raw).join('\n                ');
    const before = main[0].slice(first, last);
    let changed = false;
    if (rebuilt !== before) {
        changed = true;
        if (!simulate) write(file, html.replace(main[0], main[0].slice(0, first) + rebuilt + main[0].slice(last)));
    }
    return { changed, order: sorted.map(c => `${c.date || 'sem data'}  ${c.id || '(sem id)'}  ${c.title.length > 48 ? c.title.slice(0, 45) + '...' : c.title}`), ids: sorted.map(c => c.id) };
}

// ---------------------------------------------------------------- página Calendário (marcos)
function organizeMilestones(simulate) {
    const file = 'calendar/index.html';
    const html = read(file);
    const m = html.match(/(<ol class="timeline">)([\s\S]*?)(<\/ol>)/);
    if (!m) return { changed: false, order: [] };
    const inner = m[2];
    const items = [];
    const re = /<li id="(marco-\d+)" class="timeline-item">[\s\S]*?<\/li>/g;
    let x, order = 0;
    while ((x = re.exec(inner))) {
        const d = x[0].match(/<p class="timeline-date">[\s\S]*?<time[^>]*datetime="([\d-]+)"/);
        items.push({ id: x[1], raw: x[0], order: order++, date: d ? d[1] : null, title: (x[0].match(/<h3[^>]*>([\s\S]*?)<\/h3>/) || [, ''])[1].replace(/<[^>]+>/g, '').trim() });
    }
    if (!items.length) return { changed: false, order: [] };
    const sorted = [...items].sort(dateSort);
    const comment = (inner.match(/^\s*<!--[\s\S]*?-->/) || [''])[0].trim();
    const IND = '                ';
    const parts = [];
    let current = '__none__';
    for (const it of sorted) {
        const group = it.date ? it.date.slice(0, 4) : 'tbd';
        if (group !== current) {
            current = group;
            parts.push(`<li class="timeline-month"><h2>${it.date ? group : 'Data a definir'}</h2></li>`);
        }
        parts.push(it.raw);
    }
    const rebuilt = `\n${IND}${comment ? comment + '\n' + IND : ''}${parts.join('\n' + IND)}\n            `;
    let changed = false;
    if (rebuilt !== inner) {
        changed = true;
        if (!simulate) write(file, html.replace(m[0], m[1] + rebuilt + m[3]));
    }
    return { changed, order: sorted.map(c => `${c.date || 'sem data'}  ${c.id}  ${c.title.length > 48 ? c.title.slice(0, 45) + '...' : c.title}`) };
}

// ---------------------------------------------------------------- carrossel
function organizeCarousel(eventIds, simulate) {
    const idx = read('index.html');
    const cm = idx.match(/(<ul class="carousel-track"[^>]*>)([\s\S]*?)(<\/ul>)/);
    if (!cm) return false;
    const slides = [...cm[2].matchAll(/<li class="carousel-slide">[\s\S]*?<\/li>/g)].map(x => x[0]);
    const keyed = slides.map((s, i) => {
        const h = s.match(/events\/#(evento-\d+)/);
        const p = h ? eventIds.indexOf(h[1]) : -1;
        return { s, i, p: p < 0 ? 999 : p };
    }).sort((a, b) => a.p - b.p || a.i - b.i);
    const total = keyed.length;
    const out = keyed.map((k, i) => k.s.replace(/aria-label="Evento \d+ de \d+"/, `aria-label="Evento ${i + 1} de ${total}"`));
    const rebuilt = `\n                    ${out.join('\n\n                    ')}\n                `;
    if (rebuilt === cm[2]) return false;
    if (!simulate) write('index.html', idx.replace(cm[0], cm[1] + rebuilt + cm[3]));
    return true;
}

function organize({ carousel = false, simulate = false, quiet = false } = {}) {
    const ev = organizeEvents(simulate);
    const ms = organizeMilestones(simulate);
    let changed = ev.changed || ms.changed;
    if (carousel && ev.ids) changed = organizeCarousel(ev.ids, simulate) || changed;
    if (!quiet) {
        const head = simulate ? 'SIMULAÇÃO (nada foi alterado)' : changed ? 'Reorganizado' : 'Já estava organizado';
        console.log(`${head}.\n\nPágina Eventos (por data):`);
        ev.order.forEach((o, i) => console.log(`  ${i + 1}. ${o}`));
        console.log('\nPágina Calendário (marcos, por data):');
        ms.order.forEach((o, i) => console.log(`  ${i + 1}. ${o}`));
    }
    return { changed, events: ev.order, milestones: ms.order };
}

module.exports = { organize };

if (require.main === module) {
    const args = process.argv.slice(2);
    try { organize({ carousel: args.includes('--carrossel'), simulate: args.includes('--simular') }); }
    catch (e) { console.error('Erro:', e.message); process.exit(1); }
}
