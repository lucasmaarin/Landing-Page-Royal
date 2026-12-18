import { test, expect } from '@playwright/test';

const targets = [
    { name: 'quiz', url: '/', card: '.quiz-card', partners: true },
    { name: 'sites', url: '/sites', card: '.feature-card' },
    { name: 'apps', url: '/apps', card: '.feature-card' },
    { name: 'automacoes', url: '/automacoes', card: '.automation-flow', partners: true, automation: true },
    { name: 'independente', url: 'http://127.0.0.1:4174/', card: '.automation-flow', partners: true, automation: true }
];

test.beforeEach(async ({ context }) => {
    await context.addInitScript(() => {
        globalThis.fbq = () => {};
        globalThis.dataLayer = [];
    });
});

for (const target of targets) {
    for (const width of [375, 768, 1024, 1440]) {
        test(`${target.name}: cards completos e paralaxe no conteúdo em ${width}px @cortes`, async ({ page }, info) => {
            await page.setViewportSize({ width, height: 768 });
            await page.emulateMedia({ reducedMotion: 'no-preference' });
            await page.goto(target.url);
            const hero = page.locator('[data-parallax-hero]');
            const content = hero.locator('[data-parallax-content]');
            const backdrop = hero.locator('.hero-parallax-backdrop');
            const sectionPadding = width <= 720 ? 64 : width <= 1100 ? 80 : 96;
            const safeGap = width <= 720 ? 48 : width <= 1100 ? 56 : 64;
            await expect(hero).toHaveCSS('padding-top', `${sectionPadding}px`);
            await expect(hero).toHaveCSS('padding-bottom', `${sectionPadding}px`);
            const crampedSections = await page.locator('.services-overview, .problem-section, .models-section, .stats-section, .automation-section, .features, section.stats, .portfolio')
                .evaluateAll((elements, minimum) => elements.map((element) => ({
                    section: element.className,
                    top: parseFloat(getComputedStyle(element).paddingTop),
                    bottom: parseFloat(getComputedStyle(element).paddingBottom)
                })).filter(({ top, bottom }) => top < minimum || bottom < minimum), sectionPadding);
            expect(crampedSections).toEqual([]);
            const quizCard = page.locator('.quiz-card');
            if (target.name === 'quiz') {
                const quizPadding = width <= 720 ? 32 : width <= 1100 ? 48 : 56;
                await expect(quizCard).toHaveCSS('padding-top', `${quizPadding}px`);
                await expect(quizCard).toHaveCSS('padding-bottom', `${quizPadding}px`);
            }
            await page.screenshot({ path: info.outputPath('ritmo-topo.png'), animations: 'disabled' });
            const initialTop = await hero.evaluate((element) => element.getBoundingClientRect().top + scrollY);
            const title = hero.getByRole('heading', { level: 1 });
            const initialTitleTop = await title.evaluate((element) => element.getBoundingClientRect().top + scrollY);

            await hero.evaluate((element) => window.scrollTo({ top: element.getBoundingClientRect().top + scrollY + 120, behavior: 'instant' }));
            await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(120);
            await expect(hero).toHaveCSS('transform', 'none');
            expect(await hero.evaluate((element) => element.getBoundingClientRect().top + scrollY)).toBeCloseTo(initialTop, 0);
            await expect(page.locator('[data-parallax-boundary]')).toHaveCount(0);
            const contentOffset = () => content.evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42);
            await expect.poll(contentOffset).toBeGreaterThan(0);
            const visibleGap = () => content.evaluate((element) => {
                const next = element.closest('[data-parallax-hero]').nextElementSibling.firstElementChild;
                return next.getBoundingClientRect().top - element.getBoundingClientRect().bottom;
            });
            await expect.poll(visibleGap).toBeGreaterThanOrEqual(safeGap - 1);
            // Confirma movimento do H1 real, não só de uma camada decorativa.
            await expect.poll(() => title.evaluate((element) => element.getBoundingClientRect().top + scrollY)).toBeGreaterThan(initialTitleTop + 1);
            await expect.poll(() => backdrop.evaluate((element) => getComputedStyle(element, '::before').transform)).toBe('none');
            await expect(backdrop).toHaveAttribute('aria-hidden', 'true');
            await expect(backdrop).toHaveCSS('pointer-events', 'none');

            const card = page.locator(target.card).first();
            await card.scrollIntoViewIfNeeded();
            await expect(card).toBeVisible();
            // Não basta estar visível no DOM: nenhum ancestral pode recortar o card.
            const clippingAncestors = await card.evaluate((element) => {
                const bounds = element.getBoundingClientRect();
                const clipped = [];
                for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
                    const style = getComputedStyle(parent);
                    const rect = parent.getBoundingClientRect();
                    if (['clip', 'hidden', 'auto', 'scroll'].includes(style.overflowY) &&
                        (bounds.top < rect.top - 1 || bounds.bottom > rect.bottom + 1)) clipped.push(parent.className);
                }
                return clipped;
            });
            expect(clippingAncestors).toEqual([]);
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

            if (target.automation) {
                await expect(page.locator('.hero-copy-note')).toHaveText('Conte no WhatsApp qual tarefa toma seu tempo para avaliarmos o seu fluxo.');
                await expect(page.locator('.hero-proof')).toHaveCount(0);
                const flowBeforeNextContent = await card.evaluate((element, minimum) => {
                    const rect = element.getBoundingClientRect();
                    const next = element.closest('[data-parallax-hero]').nextElementSibling.firstElementChild.getBoundingClientRect();
                    return rect.bottom <= next.top - minimum + 1;
                }, safeGap);
                expect(flowBeforeNextContent).toBe(true);
                await expect(page.locator('.automation-flow li')).toHaveCount(3);
                for (const item of await page.locator('.automation-flow li').all()) {
                    await item.scrollIntoViewIfNeeded();
                    const unobscured = await item.evaluate((element) => {
                        const rect = element.getBoundingClientRect();
                        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
                        return hit && element.contains(hit);
                    });
                    expect(unobscured).toBe(true);
                }
            }
            if (target.partners) {
                await expect(page.locator('.partner-heading')).toHaveCount(0);
                await expect(page.getByRole('heading', { name: 'Nossos parceiros', exact: true })).toBeVisible();
                await expect(page.locator('[data-partner-toggle]')).toHaveCSS('opacity', '0');
                await expect(page.getByRole('heading', { name: 'Tecnologia construída em parceria.' })).toHaveCount(0);
                await expect(page.locator('.partner-group').first().getByRole('listitem')).toHaveCount(4);
            }
            await page.screenshot({ path: info.outputPath('cards-sem-cortes.png'), animations: 'disabled' });

            await page.emulateMedia({ reducedMotion: 'reduce' });
            await expect(content).toHaveCSS('transform', 'none');
            await expect(hero).toHaveCSS('transform', 'none');
        });
    }
}

for (const target of targets) {
    test(`${target.name}: paralaxe responde a resize, teclado e zoom @responsivo`, async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.goto(target.url);
        const hero = page.locator('[data-parallax-hero]');
        const content = hero.locator('[data-parallax-content]');
        const offset = () => content.evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42);
        const gap = () => content.evaluate((element) => {
            const next = element.closest('[data-parallax-hero]').nextElementSibling.firstElementChild;
            return next.getBoundingClientRect().top - element.getBoundingClientRect().bottom;
        });
        const scrollHero = () => hero.evaluate((element) => window.scrollTo({ top: element.getBoundingClientRect().top + scrollY + 120, behavior: 'instant' }));

        await scrollHero();
        await expect.poll(offset).toBeGreaterThan(0);
        await expect.poll(gap).toBeGreaterThanOrEqual(63);
        await page.setViewportSize({ width: 375, height: 812 });
        await scrollHero();
        await expect.poll(offset).toBeGreaterThan(0);
        await expect.poll(gap).toBeGreaterThanOrEqual(47);

        const cta = content.locator('a, button').first();
        await cta.focus();
        await expect(content).toHaveCSS('transform', 'none');
        await page.evaluate(() => window.scrollBy({ top: 80, behavior: 'instant' }));
        await expect(content).toHaveCSS('transform', 'none');
        await cta.evaluate((element) => element.blur());
        await scrollHero();
        await expect.poll(offset).toBeGreaterThan(0);

        await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
        await scrollHero();
        await expect.poll(gap).toBeGreaterThanOrEqual(95);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.setViewportSize({ width: 1440, height: 900 });
        await scrollHero();
        await expect.poll(offset).toBeGreaterThan(0);
        await expect.poll(gap).toBeGreaterThanOrEqual(127);

        await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
        await page.setViewportSize({ width: 375, height: 812 });
        await expect.poll(gap).toBeGreaterThanOrEqual(95);

        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(content).toHaveCSS('transform', 'none');
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await scrollHero();
        await expect.poll(offset).toBeGreaterThan(0);
    });
}
