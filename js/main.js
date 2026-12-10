(function () {
    const KEY = 'ieeecs-a11y';
    const FONT_STEPS = [0.85, 1, 1.15, 1.3, 1.5];
    const TOGGLES = {
        contrast: 'a11y-contrast',
        links: 'a11y-links',
        readable: 'a11y-readable',
        spacing: 'a11y-spacing',
        motion: 'a11y-motion',
    };
    const root = document.documentElement;
    const prefs = { font: 1, contrast: false, links: false, readable: false, spacing: false, motion: false };

    try {
        const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
        Object.keys(prefs).forEach(k => {
            if (k === 'font') {
                if (FONT_STEPS.includes(saved.font)) prefs.font = saved.font;
            } else if (typeof saved[k] === 'boolean') {
                prefs[k] = saved[k];
            }
        });
    } catch (e) { /* armazenamento indisponível: segue com os padrões */ }

    const save = () => {
        try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* ignora */ }
    };
    const apply = () => {
        root.style.setProperty('--a11y-font', String(prefs.font));
        Object.keys(TOGGLES).forEach(k => root.classList.toggle(TOGGLES[k], prefs[k]));
    };
    apply();

    document.addEventListener('DOMContentLoaded', () => {
        // ---------- Link "Pular para o conteúdo" ----------
        const main = document.querySelector('main');
        if (main) {
            if (!main.id) main.id = 'conteudo';
            main.setAttribute('tabindex', '-1');
            const skip = document.createElement('a');
            skip.className = 'skip-link';
            skip.href = '#' + main.id;
            skip.textContent = 'Pular para o conteúdo';
            document.body.insertBefore(skip, document.body.firstChild);
        }

        // ---------- Menu de acessibilidade ----------
        const widget = document.createElement('div');
        widget.className = 'a11y-widget';
        widget.innerHTML = `
            <button type="button" class="a11y-toggle" aria-expanded="false" aria-controls="a11y-panel" aria-label="Opções de acessibilidade">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="4.5" r="1.8"></circle>
                    <path d="M5 8.5l7 1.5 7-1.5M12 10v5M9 21l3-6 3 6"></path>
                </svg>
            </button>
            <div id="a11y-panel" class="a11y-panel" role="group" aria-labelledby="a11y-title" hidden>
                <p id="a11y-title" class="a11y-title">Acessibilidade</p>
                <div class="a11y-font-row" role="group" aria-labelledby="a11y-font-label">
                    <span id="a11y-font-label">Tamanho do texto</span>
                    <div class="a11y-font-controls">
                        <button type="button" data-a11y-font="down" aria-label="Diminuir o texto">A&minus;</button>
                        <output id="a11y-font-value" aria-live="polite"></output>
                        <button type="button" data-a11y-font="up" aria-label="Aumentar o texto">A+</button>
                    </div>
                </div>
                <button type="button" class="a11y-option" data-a11y-toggle="contrast" aria-pressed="false">Alto contraste</button>
                <button type="button" class="a11y-option" data-a11y-toggle="links" aria-pressed="false">Destacar links</button>
                <button type="button" class="a11y-option" data-a11y-toggle="readable" aria-pressed="false">Fonte legível</button>
                <button type="button" class="a11y-option" data-a11y-toggle="spacing" aria-pressed="false">Espaçamento do texto</button>
                <button type="button" class="a11y-option" data-a11y-toggle="motion" aria-pressed="false">Reduzir animações</button>
                <button type="button" class="a11y-reset">Restaurar padrões</button>
            </div>`;
        document.body.appendChild(widget);

        const toggle = widget.querySelector('.a11y-toggle');
        const panel = widget.querySelector('#a11y-panel');
        const fontValue = widget.querySelector('#a11y-font-value');
        const fontDown = widget.querySelector('[data-a11y-font="down"]');
        const fontUp = widget.querySelector('[data-a11y-font="up"]');

        const render = () => {
            fontValue.textContent = Math.round(prefs.font * 100) + '%';
            const idx = FONT_STEPS.indexOf(prefs.font);
            fontDown.disabled = idx <= 0;
            fontUp.disabled = idx >= FONT_STEPS.length - 1;
            widget.querySelectorAll('[data-a11y-toggle]').forEach(btn => {
                btn.setAttribute('aria-pressed', String(prefs[btn.dataset.a11yToggle]));
            });
        };
        const update = () => { apply(); save(); render(); };

        const setPanel = (open) => {
            panel.hidden = !open;
            toggle.setAttribute('aria-expanded', String(open));
        };

        toggle.addEventListener('click', () => setPanel(panel.hidden));
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !panel.hidden) {
                setPanel(false);
                toggle.focus();
            }
        });
        document.addEventListener('click', (e) => {
            if (!panel.hidden && !widget.contains(e.target)) setPanel(false);
        });

        fontDown.addEventListener('click', () => {
            const i = FONT_STEPS.indexOf(prefs.font);
            if (i > 0) { prefs.font = FONT_STEPS[i - 1]; update(); }
        });
        fontUp.addEventListener('click', () => {
            const i = FONT_STEPS.indexOf(prefs.font);
            if (i < FONT_STEPS.length - 1) { prefs.font = FONT_STEPS[i + 1]; update(); }
        });
        widget.querySelectorAll('[data-a11y-toggle]').forEach(btn => {
            btn.addEventListener('click', () => {
                const k = btn.dataset.a11yToggle;
                prefs[k] = !prefs[k];
                update();
            });
        });
        widget.querySelector('.a11y-reset').addEventListener('click', () => {
            prefs.font = 1;
            Object.keys(TOGGLES).forEach(k => { prefs[k] = false; });
            update();
        });

        render();
    });
})();

// contadores, carrossel e menu mobile
document.addEventListener('DOMContentLoaded', () => {
    // ---------- Contador de estatísticas ----------
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        || document.documentElement.classList.contains('a11y-motion');
    document.querySelectorAll('.stats-count').forEach(counter => {
        const target = parseInt(counter.getAttribute('num'), 10) || 0;
        if (reduceMotion || target === 0) {
            counter.textContent = `+${target}`;
            return;
        }
        let count = 0;
        const duration = 1500;
        const stepTime = Math.max(20, Math.floor(duration / target));
        const timer = setInterval(() => {
            count += 1;
            counter.textContent = `+${Math.min(count, target)}`;
            if (count >= target) clearInterval(timer);
        }, stepTime);
    });

    // ---------- Carrossel de eventos ----------
    document.querySelectorAll('[data-carousel]').forEach(carousel => {
        const track = carousel.querySelector('[data-carousel-track]');
        const prev = carousel.querySelector('[data-carousel-prev]');
        const next = carousel.querySelector('[data-carousel-next]');
        if (!track || !prev || !next) return;

        const slideStep = () => {
            const slide = track.querySelector('.carousel-slide');
            if (!slide) return track.clientWidth;
            const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
            return slide.getBoundingClientRect().width + gap;
        };
        const updateButtons = () => {
            prev.disabled = track.scrollLeft <= 1;
            next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
        };
        const behavior = () => (reduceMotion || document.documentElement.classList.contains('a11y-motion')) ? 'auto' : 'smooth';

        prev.addEventListener('click', () => track.scrollBy({ left: -slideStep(), behavior: behavior() }));
        next.addEventListener('click', () => track.scrollBy({ left: slideStep(), behavior: behavior() }));
        track.addEventListener('scroll', () => requestAnimationFrame(updateButtons), { passive: true });
        window.addEventListener('resize', updateButtons);
        updateButtons();
    });

    // ---------- Altura real da navbar (usada pelas seções em tela cheia) ----------
    const docEl = document.documentElement;
    const navEl = document.getElementById('nav');
    if (navEl) {
        const setNavHeight = () => docEl.style.setProperty('--nav-h', navEl.offsetHeight + 'px');
        setNavHeight();
        if ('ResizeObserver' in window) new ResizeObserver(setNavHeight).observe(navEl);
        else window.addEventListener('resize', setNavHeight);
    }

    // ---------- Alternar tema (escuro padrão / claro) ----------
    const themeBtn = document.getElementById('theme-toggle');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    const syncThemeUi = () => {
        const dark = docEl.getAttribute('data-theme') !== 'light';
        if (themeBtn) themeBtn.setAttribute('aria-label', dark ? 'Mudar para o tema claro' : 'Mudar para o tema escuro');
        if (themeMeta) themeMeta.setAttribute('content', dark ? '#121316' : '#ffffff');
    };
    if (themeBtn) {
        syncThemeUi();
        themeBtn.addEventListener('click', () => {
            const next = docEl.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
            docEl.setAttribute('data-theme', next);
            try { localStorage.setItem('ieeecs-theme', next); } catch (e) { /* ignora */ }
            syncThemeUi();
        });
    }

    // ---------- Transição de entrada (elementos .reveal) ----------
    const reveals = document.querySelectorAll('.reveal');
    if (reveals.length) {
        if (reduceMotion || !('IntersectionObserver' in window)) {
            reveals.forEach(el => el.classList.add('is-visible'));
        } else {
            const io = new IntersectionObserver((entries, obs) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        obs.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.2 });
            reveals.forEach(el => io.observe(el));
        }
    }

    // ---------- Menu hambúrguer (mobile) ----------
    const menuToggle = document.getElementById('menu-toggle');
    const menu = document.getElementById('menu');
    const iconOpen = document.getElementById('menu-icon-open');
    const iconClose = document.getElementById('menu-icon-close');
    if (!menuToggle || !menu) return;

    const setMenu = (open) => {
        menu.classList.toggle('hidden', !open);
        iconOpen.classList.toggle('hidden', open);
        iconClose.classList.toggle('hidden', !open);
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    };

    menuToggle.addEventListener('click', () => setMenu(menu.classList.contains('hidden')));

    // Fecha com Esc (devolvendo o foco ao botão)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !menu.classList.contains('hidden')) {
            setMenu(false);
            menuToggle.focus();
        }
    });

    // Fecha ao clicar fora do menu
    document.addEventListener('click', (e) => {
        if (!menu.classList.contains('hidden') && !menu.contains(e.target) && !menuToggle.contains(e.target)) {
            setMenu(false);
        }
    });

    // Garante estado consistente ao passar do mobile para o desktop
    const desktopQuery = window.matchMedia('(min-width: 768px)');
    const onDesktopChange = (e) => { if (e.matches) setMenu(false); };
    if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', onDesktopChange);
    else if (desktopQuery.addListener) desktopQuery.addListener(onDesktopChange);   // Safari < 14
});