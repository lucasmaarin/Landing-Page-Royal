import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { PERGUNTAS_QUIZ } from '../../public/js/quiz-config.mjs';

const targets = [
    { name: 'LP após quiz', url: 'http://127.0.0.1:4173/automacoes' },
    { name: 'LP independente', url: 'http://127.0.0.1:4174/' }
];

test.beforeEach(async ({ context }) => {
    // Os testes validam a interface sem enviar visitas/conversões ao Pixel real.
    await context.addInitScript(() => {
        globalThis.dataLayer = [];
        globalThis.fbq = () => {};
    });
    await context.route('https://wa.me/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>WhatsApp de teste</title>' }));
});

for (const target of targets) {
    test.describe(target.name, () => {
        test('paralaxe e ícones originais dos modelos @restauro', async ({ page }, info) => {
            await page.setViewportSize({ width: 1440, height: 900 });
            await page.emulateMedia({ reducedMotion: 'no-preference' });
            await page.goto(target.url);
            const hero = page.locator('[data-parallax-hero]');
            const content = hero.locator('[data-parallax-content]');
            const backdrop = hero.locator('.hero-parallax-backdrop');
            await hero.evaluate((element) => window.scrollTo({ top: element.getBoundingClientRect().top + scrollY + 120, behavior: 'instant' }));
            await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(120);
            await expect.poll(() => content.evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42)).toBeGreaterThan(0);
            await expect(hero).toHaveCSS('transform', 'none');
            await expect(page.locator('[data-parallax-boundary]')).toHaveCount(0);

            await page.emulateMedia({ reducedMotion: 'reduce' });
            await expect(hero).toHaveCSS('transform', 'none');
            await expect(content).toHaveCSS('transform', 'none');
            await expect.poll(() => backdrop.evaluate((element) => getComputedStyle(element, '::before').transform)).toBe('none');
            await page.setViewportSize({ width: 375, height: 812 });
            await page.emulateMedia({ reducedMotion: 'no-preference' });
            await expect(hero).toHaveCSS('transform', 'none');
            await expect.poll(() => content.evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42)).toBeGreaterThan(0);
            await expect.poll(() => backdrop.evaluate((element) => getComputedStyle(element, '::before').transform)).toBe('none');
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

            const icons = page.locator('.model-card .model-icon img');
            await expect(icons).toHaveCount(2);
            await expect(icons.nth(0)).toHaveAttribute('src', /imagens\/coroa\.png$/);
            await expect(icons.nth(1)).toHaveAttribute('src', /imagens\/codigo\.svg$/);
            for (const icon of await icons.all()) {
                await icon.scrollIntoViewIfNeeded();
                await expect(icon).toBeVisible();
                await expect.poll(() => icon.evaluate((element) => element.complete && element.naturalWidth > 0)).toBe(true);
            }

            await page.setViewportSize({ width: 1440, height: 900 });
            await page.locator('#modelos').screenshot({ path: info.outputPath('modelos-restaurados.png'), animations: 'disabled' });
        });

        for (const width of [375, 768, 1440]) {
            test(`layout e acessibilidade em ${width}px`, async ({ page }, info) => {
                const errors = [];
                page.on('pageerror', (error) => errors.push(error.message));
                await page.setViewportSize({ width, height: 900 });
                await page.goto(target.url);
                await expect(page.getByRole('heading', { level: 1 })).toContainText('de tarefas manuais?');
                await expect(page.getByRole('main')).toBeVisible();
                expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
                const tooSmall = await page.locator('a[href], button, summary').evaluateAll((elements) => elements
                    .filter((element) => element.getClientRects().length)
                    .map((element) => ({ text: element.textContent.trim(), rect: element.getBoundingClientRect() }))
                    .filter(({ rect }) => rect.width > 0 && (rect.width < 44 || rect.height < 44))
                    .map(({ text, rect }) => ({ text, width: rect.width, height: rect.height })));
                expect(tooSmall).toEqual([]);
                const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
                await info.attach('axe', { body: JSON.stringify(audit), contentType: 'application/json' });
                expect(audit.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target: selector }) => selector) }))).toEqual([]);
                expect(errors).toEqual([]);
                await page.screenshot({ path: info.outputPath(`${width}.png`), fullPage: true, animations: 'disabled' });
            });
        }

        test('FAQ e link de pular conteúdo funcionam pelo teclado', async ({ page }) => {
            await page.goto(target.url);
            await page.keyboard.press('Tab');
            await expect(page.getByRole('link', { name: 'Ir para o conteúdo' })).toBeFocused();
            await page.keyboard.press('Enter');
            await expect(page.getByRole('main')).toBeFocused();
            const question = page.locator('summary').filter({ hasText: 'Preciso trocar as ferramentas que já uso?' });
            await question.focus();
            await page.keyboard.press('Enter');
            await expect(question.locator('..')).toHaveAttribute('open', '');
            await expect(page.getByText('O primeiro passo é avaliar o que sua empresa já utiliza.', { exact: false })).toBeVisible();
            await page.keyboard.press('Enter');
            await expect(question.locator('..')).not.toHaveAttribute('open');
            await page.keyboard.press('Tab');
            await expect(page.locator('summary').filter({ hasText: 'Posso começar automatizando uma única tarefa?' })).toBeFocused();
        });

        test('WhatsApp abre com mensagem e tracking da posição correta @critical', async ({ page }) => {
            await page.setViewportSize({ width: 375, height: 812 });
            await page.emulateMedia({ reducedMotion: 'no-preference' });
            await page.goto(target.url);
            const hero = page.locator('[data-whatsapp][data-location="hero"]');
            await hero.scrollIntoViewIfNeeded();
            await page.mouse.wheel(0, 48);
            await expect.poll(() => page.locator('[data-parallax-content]').evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42)).toBeGreaterThan(0);
            const popupPromise = page.waitForEvent('popup');
            await hero.click();
            const popup = await popupPromise;
            await expect(popup).toHaveURL(/https:\/\/wa\.me\/5511914910400\?text=/);
            expect(new URL(popup.url()).searchParams.get('text')).toContain('automações e agentes de IA');
            expect(await page.evaluate(() => dataLayer.filter((event) => event.event === 'cta_click_whatsapp'))).toEqual([
                expect.objectContaining({ service: 'automacao', location: 'hero', origem: 'direto' })
            ]);
            await popup.close();
        });

        test('carrossel enxuto mantém pausa pelo teclado e movimento reduzido @parceiros', async ({ page }) => {
            await page.goto(target.url);
            await expect(page.getByRole('heading', { name: 'Nossos parceiros', exact: true })).toBeVisible();
            const pause = page.getByRole('button', { name: 'Pausar carrossel' });
            await expect(pause).toHaveCSS('opacity', '0');
            await pause.focus();
            await expect(pause).toHaveCSS('opacity', '1');
            await page.keyboard.press('Space');
            const resume = page.getByRole('button', { name: 'Retomar carrossel' });
            await expect(resume).toHaveAttribute('aria-pressed', 'true');
            await expect(page.locator('[data-partner-carousel]')).toHaveAttribute('data-paused', 'true');
            await page.keyboard.press('Tab');
            await expect(resume).toHaveCSS('opacity', '0');
            await expect(page.locator('[data-partner-carousel]')).toHaveAttribute('data-paused', 'true');
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await expect(resume).toBeHidden();
            const items = page.locator('.partner-group').first().getByRole('listitem');
            await expect(items).toHaveCount(4);
            for (const item of await items.all()) await expect(item).toBeVisible();
        });

        test('reflow em 320px e texto ampliado a 200%', async ({ page }) => {
            await page.setViewportSize({ width: 320, height: 900 });
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await page.goto(target.url);
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
            await page.setViewportSize({ width: 375, height: 812 });
            await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
            await expect(page.locator('[data-location="hero"]')).toBeVisible();
            await page.setViewportSize({ width: 812, height: 375 });
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        });

        test('WhatsApp, FAQ e parcerias funcionam sem JavaScript', async ({ browser }) => {
            const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
            try {
                const page = await context.newPage();
                await page.goto(target.url);
                await expect(page.locator('[data-location="hero"]')).toHaveAttribute('href', 'https://wa.me/5511914910400');
                await page.locator('summary').filter({ hasText: 'Quanto custa e qual é o prazo?' }).click();
                await expect(page.getByText('O investimento e o prazo dependem do processo', { exact: false })).toBeVisible();
                await expect(page.locator('.partner-group').getByRole('listitem')).toHaveCount(4);
            } finally {
                await context.close();
            }
        });
    });
}

const profiles = [
    { profile: 'site', path: '/sites', answers: ['poucos_clientes_confianca', 'mais_contatos_vendas', 'site_sem_contatos', 'visitantes', ['nenhuma_ainda'], 'rodando_crescer_online', 'escopo_fechado'] },
    { profile: 'app', path: '/apps', answers: ['produto_plataforma_propria', 'validar_ideia_mvp', 'conta_login_painel', 'clientes_com_login', ['nenhuma_ainda'], 'produto_escalar', 'parceria_estrategica'] },
    { profile: 'automacao', path: '/automacoes', answers: ['tarefas_repetitivas', 'ganhar_tempo_retrabalho', 'whatsapp_manual', 'time_interno', ['whatsapp', 'crm'], 'rodando_desorganizado', 'escopo_fechado'] }
];

for (const profile of profiles) {
    test(`quiz recomenda ${profile.profile} e preserva a personalização @critical`, async ({ page }) => {
        await page.goto('/');
        await page.getByRole('button', { name: 'Descobrir Minha Solução', exact: false }).click();
        for (let index = 0; index < PERGUNTAS_QUIZ.length; index++) {
            const question = PERGUNTAS_QUIZ[index];
            const answer = profile.answers[index];
            for (const id of Array.isArray(answer) ? answer : [answer]) {
                const label = question.opcoes.find((option) => option.id === id).label;
                // O input nativo fica visualmente oculto; o alvo de toque é o card/label.
                await page.getByText(label, { exact: true }).click();
            }
            if (Array.isArray(answer)) await page.getByRole('button', { name: 'Continuar', exact: false }).click();
        }
        const destination = page.getByRole('link', { name: 'Ver a solução ideal', exact: false });
        await expect(destination).toHaveAttribute('href', `${profile.path}?origem=quiz&perfil=${profile.profile}`);
        await destination.click();
        await expect(page).toHaveURL(new RegExp(`${profile.path}\\?origem=quiz&perfil=${profile.profile}`));
        await expect(page.getByText('Pelo que você respondeu, o gargalo está em', { exact: false })).toBeVisible();
        const message = await page.locator('[data-whatsapp]').first().getAttribute('href');
        expect(new URL(message).searchParams.get('text')).toContain('Resumo das respostas:');
        if (profile.profile === 'automacao') {
            await expect(page.locator('.model-card.is-featured')).toHaveAttribute('data-model', 'escopo_fechado');
        }
    });
}
