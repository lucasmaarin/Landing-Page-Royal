// Sem JavaScript a lista permanece estática, completa e legível.
const motionPreference = globalThis.matchMedia('(prefers-reduced-motion: reduce)');

for (const section of document.querySelectorAll('[data-partner-carousel]')) {
    const viewport = section.querySelector('.partner-viewport');
    const track = section.querySelector('.partner-track');
    const group = section.querySelector('.partner-group');
    const toggle = section.querySelector('[data-partner-toggle]');
    const label = toggle?.querySelector('[data-partner-toggle-label]');
    if (!viewport || !track || !group || !toggle || !label) continue;

    const clone = group.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.inert = true;
    track.append(clone);

    let manuallyPaused = false;
    let hovered = false;
    let inView = !('IntersectionObserver' in globalThis);

    function updateState() {
        const reduced = motionPreference.matches;
        const focused = viewport.contains(document.activeElement);
        section.dataset.paused = String(reduced || manuallyPaused || hovered || focused || document.hidden || !inView);
        toggle.hidden = reduced;
        toggle.setAttribute('aria-pressed', String(manuallyPaused));
        label.textContent = manuallyPaused ? 'Retomar carrossel' : 'Pausar carrossel';
        if (reduced) viewport.removeAttribute('tabindex');
        else viewport.tabIndex = 0;
    }

    toggle.addEventListener('click', () => {
        manuallyPaused = !manuallyPaused;
        updateState();
    });
    viewport.addEventListener('mouseenter', () => { hovered = true; updateState(); });
    viewport.addEventListener('mouseleave', () => { hovered = false; updateState(); });
    viewport.addEventListener('focusin', updateState);
    viewport.addEventListener('focusout', () => queueMicrotask(updateState));
    document.addEventListener('visibilitychange', updateState);
    motionPreference.addEventListener('change', updateState);

    if ('IntersectionObserver' in globalThis) {
        const observer = new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            updateState();
        }, {threshold: 0});
        observer.observe(viewport);
    }

    section.classList.add('is-ready');
    updateState();
}