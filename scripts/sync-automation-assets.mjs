import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

// A LP independente mantém seu layout. Apenas blocos marcados e assets comuns
// têm origem em public/automacoes, evitando duas cópias divergentes da solução.
const destination = 'versions/automacoes/public';
await mkdir(`${destination}/js`, { recursive: true });
for (const asset of [
    'automation.css', 'automation-standalone.css', 'hero-effects.css', 'layout-spacing.css', 'partners-carousel.css', 'partners-carousel.js',
    'js/service-page.mjs', 'js/automation-effects.mjs', 'js/tracking.mjs', 'js/quiz-storage.mjs',
    'js/quiz-config.mjs', 'js/whatsapp.mjs', 'js/meta-pixel.js'
]) {
    await copyFile(`public/${asset}`, `${destination}/${asset}`);
}
const source = await readFile('public/automacoes/index.html', 'utf8');
let standalone = await readFile(`${destination}/index.html`, 'utf8');
for (const block of ['flow', 'process', 'faq']) {
    const pattern = new RegExp(`<!-- automation:${block} -->[\\s\\S]*?<!-- /automation:${block} -->`);
    const content = source.match(pattern)?.[0];
    if (!content || !pattern.test(standalone)) throw new Error(`Bloco compartilhado ausente: ${block}`);
    standalone = standalone.replace(pattern, () => content);
}
await writeFile(`${destination}/index.html`, standalone);
console.log('Assets e blocos de automações sincronizados entre as duas versões.');
