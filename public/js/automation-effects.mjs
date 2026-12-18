// O conteúdo acompanha a rolagem, com limite pela folga REAL até a próxima seção.
// Nenhum wrapper recorta os cards e nenhum espaço artificial é acrescentado.
const heroes = [...document.querySelectorAll('[data-parallax-hero]')]
    .map((hero) => ({
        hero,
        content: hero.querySelector('[data-parallax-content]'),
        next: hero.nextElementSibling?.firstElementChild || hero.nextElementSibling,
        offset: 0,
        limit: 0,
        rate: .3
    }))
    .filter(({ content }) => content);

if (heroes.length) {
    const preference = matchMedia('(prefers-reduced-motion: no-preference)');
    let pendingFrame = 0;
    let needsMeasurement = true;

    function setOffset(entry, offset) {
        if (entry.offset === offset) return;
        entry.offset = offset;
        if (offset === 0) entry.content.style.removeProperty('--hero-parallax-offset');
        else entry.content.style.setProperty('--hero-parallax-offset', `${offset.toFixed(2)}px`);
    }

    function measure() {
        const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        for (const entry of heroes) {
            const style = getComputedStyle(entry.hero);
            const gapToken = style.getPropertyValue('--hero-parallax-gap').trim();
            // Os tokens do projeto usam rem; aceita px e preserva o fallback.
            const tokenSize = parseFloat(gapToken) * (gapToken.endsWith('rem') ? rootSize : 1);
            const gap = Math.max(rootSize, Number.isFinite(tokenSize) ? tokenSize : rootSize);
            const rect = entry.hero.getBoundingClientRect();
            const contentRect = entry.content.getBoundingClientRect();
            const transform = getComputedStyle(entry.content).transform;
            // Desconta o deslocamento já aplicado para não criar realimentação.
            const actualOffset = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
            const nextTop = entry.next?.getBoundingClientRect().top ?? rect.bottom;
            entry.limit = Math.max(0, Math.min(innerHeight * .2, nextTop - (contentRect.bottom - actualOffset) - gap));
            entry.rate = parseFloat(style.getPropertyValue('--hero-parallax-rate')) || .3;
        }
        needsMeasurement = false;
    }

    function render() {
        pendingFrame = 0;
        if (!preference.matches) {
            for (const entry of heroes) setOffset(entry, 0);
            return;
        }
        if (needsMeasurement) measure();
        const scroll = Math.max(0, scrollY);
        for (const entry of heroes) {
            if (entry.content.querySelector(':focus-visible')) {
                setOffset(entry, 0);
                continue;
            }
            // Revalida também fora da tela ao usar âncoras ou mudar o breakpoint.
            // setOffset evita escritas repetidas quando o limite já foi atingido.
            setOffset(entry, Math.min(scroll * entry.rate, entry.limit));
        }
    }

    function update() {
        if (!pendingFrame) pendingFrame = requestAnimationFrame(render);
    }

    function invalidate() {
        needsMeasurement = true;
        update();
    }

    preference.addEventListener('change', () => {
        for (const entry of heroes) setOffset(entry, 0);
        invalidate();
    });
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', invalidate, { passive: true });
    for (const entry of heroes) {
        entry.content.addEventListener('focusin', (event) => {
            // Não desloca o alvo entre pointerdown e click; estabiliza só teclado.
            if (event.target.matches(':focus-visible')) setOffset(entry, 0);
        });
        entry.content.addEventListener('focusout', () => queueMicrotask(update));
    }
    if ('ResizeObserver' in globalThis) {
        const observer = new ResizeObserver(invalidate);
        for (const { hero, content, next } of heroes) {
            // Inclui padding: o hero do quiz o anima ao recolher/redimensionar.
            observer.observe(hero, { box: 'border-box' });
            observer.observe(content, { box: 'border-box' });
            if (next) observer.observe(next, { box: 'border-box' });
        }
    }
    document.fonts?.ready.then(invalidate);
    document.fonts?.addEventListener('loadingdone', invalidate);
    update();
}
