import lighthouse from 'lighthouse';
import { launch } from 'chrome-launcher';
import { mkdir, writeFile } from 'node:fs/promises';

const stage = process.argv[2] || 'after';
const count = Number(process.argv[3] || 1);
const directory = '.qa-artifacts';
await mkdir(directory, { recursive: true });
const chrome = await launch({ chromeFlags: ['--headless=new', '--disable-dev-shm-usage'], logLevel: 'silent' });
try {
    for (const [name, url] of [
        ['quiz-service', 'http://127.0.0.1:4173/automacoes'],
        ['standalone', 'http://127.0.0.1:4174/']
    ]) {
        for (let run = 1; run <= count; run++) {
            const { lhr } = await lighthouse(url, {
                port: chrome.port, logLevel: 'error', output: 'json',
                onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo']
            });
            await writeFile(`${directory}/${stage}-${name}-${run}.json`, JSON.stringify(lhr, null, 2));
            console.log(JSON.stringify({
                stage, name, run,
                scores: Object.fromEntries(Object.entries(lhr.categories).map(([key, value]) => [key, Math.round(value.score * 100)])),
                lcp: lhr.audits['largest-contentful-paint'].numericValue,
                cls: lhr.audits['cumulative-layout-shift'].numericValue,
                findings: Object.values(lhr.audits).filter((audit) => audit.score === 0).map(({ id, title }) => ({ id, title }))
            }));
        }
    }
} finally {
    await chrome.kill();
}
