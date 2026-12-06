#!/usr/bin/env node
/* Converte uma foto para WebP (leve) e mostra a tag <img> pronta para colar no HTML.
 *
 *   npm run img -- "C:\fotos\palestra.jpg" eventos/palestra          -> img/eventos/palestra.webp (máx. 1600 px)
 *   npm run img -- foto.jpg diretoria/maria --quadrada 480           -> recorta em quadrado 480x480 (fotos da diretoria)
 *   npm run img -- foto.png equipe-cs --max 1600                     -> troca a foto do banner (mesmo nome, sobrescreve)
 *
 * Precisa do "sharp" (npm install).
 */
const fs = require('fs');
const path = require('path');

let sharp;
try { sharp = require('sharp'); } catch (e) { console.error('O pacote sharp não carregou. Rode "npm install" na pasta do projeto.\nErro: ' + String(e.message).split('\n')[0]); process.exit(1); }

const args = process.argv.slice(2);
const opt = (f, d) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : d; };
const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
if (!pos.length) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 10).map(l => l.replace(/^ ?\* ?/, '')).join('\n')); process.exit(0); }

const input = path.resolve(pos[0].replace(/^["']|["']$/g, ''));
if (!fs.existsSync(input)) { console.error(`Arquivo não encontrado: ${input}`); process.exit(1); }
if (/\.hei[cf]$/i.test(input)) { console.error('HEIC/HEIF não é suportado. Converta a foto para JPG antes (no Windows: app Fotos > Salvar como).'); process.exit(1); }
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9/_-]+/g, '-').replace(/^-+|-+$/g, '');
const name = slug(pos[1] || path.parse(input).name);
const dest = path.join(__dirname, '..', 'img', name + '.webp');
fs.mkdirSync(path.dirname(dest), { recursive: true });

(async () => {
    let img = sharp(input).rotate();
    const square = opt('--quadrada');
    if (square) img = img.resize({ width: +square, height: +square, fit: 'cover', position: 'attention' });
    else { const max = +opt('--max', 1600); img = img.resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true }); }
    await img.webp({ quality: 80 }).toFile(dest);
    const meta = await sharp(dest).metadata();
    const kb = Math.round(fs.statSync(dest).size / 1024);
    const rel = path.relative(path.join(__dirname, '..'), dest).split(path.sep).join('/');
    console.log(`✔ ${rel}  (${meta.width}x${meta.height}, ${kb} KB)\n`);
    console.log('Cole no HTML (em páginas dentro de pastas, como events/ ou calendar/, use ../ antes do caminho):');
    console.log(`<img src="${rel}" alt="DESCREVA A FOTO" width="${meta.width}" height="${meta.height}" loading="lazy" decoding="async">`);
})().catch(e => { console.error('Erro:', e.message); process.exit(1); });
