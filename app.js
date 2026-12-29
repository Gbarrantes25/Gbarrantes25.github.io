/* ═══════════════════════════════════════════════════════════════════════════
   GIANCARLO BARRANTES — BI OPERATIONS · app.js
   JavaScript vanilla (ES6+) · sin dependencias en carga inicial

   ÍNDICE DE MÓDULOS
   ─────────────────────────────────────────────────────────────────────────
   00. Helpers y entorno
   01. fitSelect      — <select> con ancho a la medida de su opción activa
   02. Disponibilidad — estado en vivo según hora de Lima y feriados
   03. Partículas     — red de datos en el canvas del hero
   04. Motor rAF      — aro del logo + ticker (a prueba de Android)
   05. Auto-counts    — KPIs y gráfico leídos del propio HTML
   06. Consola SQL    — efecto de tipeo + resultados
   07. Contadores     — animación numérica
   08. Reveal         — aparición reversible al hacer scroll
   09. Navbar         — scrolled, menú móvil y scrollspy
   10. Smooth scroll  — scroll suave por rAF + limpieza de hash
   11. Servicios      — selector de modalidad + acordeones
   12. Proyectos      — filtro por dificultad
   13. Contacto       — validación en tiempo real + EmailJS + toasts
   14. Volver arriba  — botón flotante
   15. Varios         — año del footer, protección del logo

   NOTA DE REPARACIÓN: el scripts.js original contenía errores de sintaxis
   (selectores malformados como 'aref^="#"]', 'MOD_LABELod]' y un índice
   perdido en '[mensaje.length') que impedían parsear TODO el archivo: el
   sitio quedaba sin JavaScript y, al no añadirse la clase .in, el contenido
   con .reveal permanecía invisible. Este archivo reconstruye la lógica
   completa con esos defectos corregidos.
   ═══════════════════════════════════════════════════════════════════════════ */
(() => {
    'use strict';

    /* ════════════════════════════════════════════════════════════════════
       00 · HELPERS Y ENTORNO
       ════════════════════════════════════════════════════════════════════ */
    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

    /* Android activa prefers-reduced-motion con el ahorro de batería o con
       "Quitar animaciones". Apagar TODO dejaba la web "muerta"; esta marca
       activa un MODO LIGERO: menos nodos, velocidad menor y fundidos suaves. */
    const liteMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasIO = 'IntersectionObserver' in window;

    /* Ejecuta un init aislado: un módulo roto no debe tumbar el resto. */
    const safe = (name, fn) => {
        try {
            fn();
        } catch (err) {
            console.warn('[app.js] Módulo con error:', name, err);
        }
    };

    /* ════════════════════════════════════════════════════════════════════
       01 · SELECTS A LA MEDIDA DE SU CONTENIDO
       Un <select> nativo ocupa el ancho de su opción MÁS LARGA. fitSelect()
       mide el texto de la opción ACTIVA con la misma tipografía (canvas
       invisible) y ajusta el ancho justo: el control se estrecha o ensancha
       al cambiar de opción, con tope en el contenedor y suelo de 96px.
       ════════════════════════════════════════════════════════════════════ */
    function fitSelect(sel) {
        if (!sel || !sel.options.length) return;
        const shell = sel.closest('.select-shell');
        const label = shell ? shell.querySelector('.sel-label') : null;
        const opt = sel.options[sel.selectedIndex];
        const cs = getComputedStyle(sel);

        const cvs = fitSelect._c || (fitSelect._c = document.createElement('canvas'));
        const ctx = cvs.getContext('2d');
        ctx.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
        let w = ctx.measureText(opt.textContent).width;

        /* canvas no aplica letter-spacing: se suma a mano. */
        const ls = parseFloat(cs.letterSpacing);
        if (ls) w += ls * Math.max(0, opt.textContent.length - 1);
        w += parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) +
            parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth) + 5;

        /* Tope: ancho interior del bloque contenedor, descontando la palabra
           guía solo si cabe en la misma línea. */
        const zone = (shell || sel).parentElement;
        if (zone) {
            const zc = getComputedStyle(zone);
            let avail = zone.clientWidth - parseFloat(zc.paddingLeft) - parseFloat(zc.paddingRight);
            if (avail > 0) {
                if (label) {
                    const lw = label.getBoundingClientRect().width;
                    const gap = parseFloat(getComputedStyle(shell).columnGap) || 0;
                    if (w + lw + gap <= avail) avail -= lw + gap;
                }
                w = Math.min(w, avail);
            }
        }
        sel.style.width = Math.max(w, 96) + 'px';
    }

    const selects = $$('.select-shell select');
    const fitAllSelects = () => selects.forEach(fitSelect);
    selects.forEach(sel => sel.addEventListener('change', () => fitSelect(sel)));
    addEventListener('resize', () => {
        cancelAnimationFrame(fitAllSelects._raf);
        fitAllSelects._raf = requestAnimationFrame(fitAllSelects);
    }, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAllSelects);
    fitAllSelects();

    /* ════════════════════════════════════════════════════════════════════
       02 · DISPONIBILIDAD (hora de Lima, UTC-5)
       ════════════════════════════════════════════════════════════════════ */
    const FERIADOS = ['01-01', '03-25', '03-26','05-01', '06-07','06-29', '07-23','07-28', '07-29', '08-06', '08-30', '10-08','11-01', '12-08', '12-09','12-25'];

    function horaLima() {
        return new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Lima' }));
    }

    function consultorDisponible() {
        const ahora = horaLima();
        const dia = ahora.getDay();            // 0=Dom, 6=Sáb
        const hora = ahora.getHours();
        const mmdd = String(ahora.getMonth() + 1).padStart(2, '0') + '-' + String(ahora.getDate()).padStart(2, '0');
        return dia !== 0 && dia !== 6 && !FERIADOS.includes(mmdd) && hora >= 9 && hora < 18;
    }

    function pintarDisponibilidad() {
        const pill = $('#statusPill');
        const txt = $('#statusText');
        if (!pill || !txt) return;
        if (consultorDisponible()) {
            pill.classList.remove('off');
            txt.textContent = 'Disponible';
        } else {
            pill.classList.add('off');
            txt.textContent = 'Fuera de horario · respondo pronto';
        }
    }
    pintarDisponibilidad();
    setInterval(pintarDisponibilidad, 60000);

    /* ════════════════════════════════════════════════════════════════════
       03 · PARTÍCULAS DE DATOS (canvas del hero)
       Solo se dibuja mientras el hero está en pantalla y la pestaña visible.
       DPR contenido (≤2, ≤1.5 en modo ligero): en gama baja un DPR de 3
       multiplica por 9 los píxeles a pintar por frame.
       ════════════════════════════════════════════════════════════════════ */
    function initParticles() {
        const canvas = $('#net');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const COLORS = ['#4c8dff', '#2ee6c8', '#a78bfa', '#ff5cad'];
        const DPR = Math.min(window.devicePixelRatio || 1, liteMotion ? 1.5 : 2);
        const SPEED = liteMotion ? .5 : 1;
        let nodes = [];
        let raf = null;
        let lastW = 0, lastH = 0;
        const mouse = { x: -9999, y: -9999 };

        function resize() {
            const rect = canvas.parentElement.getBoundingClientRect();
            const w = Math.round(rect.width), h = Math.round(rect.height);
            /* La barra de URL de Android dispara resize al mostrar/ocultar:
               si el tamaño no cambió de verdad, no se regenera nada. */
            if (!w || !h || (w === lastW && h === lastH)) return;
            lastW = w; lastH = h;
            canvas.width = w * DPR;
            canvas.height = h * DPR;
            canvas.style.width = w + 'px';
            canvas.style.height = h + 'px';
            ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

            const target = Math.max(16, Math.min(liteMotion ? 46 : 72, Math.floor(w / (liteMotion ? 22 : 16))));
            nodes = Array.from({ length: target }, () => ({
                x: Math.random() * w,
                y: Math.random() * h,
                vx: (Math.random() - .5) * .35 * SPEED,
                vy: (Math.random() - .5) * .35 * SPEED,
                r: Math.random() * 1.8 + .8,
                c: COLORS[Math.floor(Math.random() * COLORS.length)]
            }));
        }

        function frame() {
            const w = canvas.width / DPR;
            const h = canvas.height / DPR;
            ctx.clearRect(0, 0, w, h);

            /* Enlaces entre nodos cercanos */
            for (let i = 0; i < nodes.length; i++) {
                const a = nodes[i];
                for (let j = i + 1; j < nodes.length; j++) {
                    const b = nodes[j];
                    const dx = a.x - b.x, dy = a.y - b.y;
                    const d2 = dx * dx + dy * dy;
                    if (d2 < 130 * 130) {
                        const alpha = (1 - Math.sqrt(d2) / 130) * .17;
                        ctx.strokeStyle = 'rgba(139, 160, 225,' + alpha.toFixed(3) + ')';
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(b.x, b.y);
                        ctx.stroke();
                    }
                }
            }

            /* Nodos (con repulsión suave del puntero) */
            for (const n of nodes) {
                const dx = n.x - mouse.x, dy = n.y - mouse.y;
                const d2 = dx * dx + dy * dy;
                if (d2 < 90 * 90 && d2 > 0.01) {
                    const d = Math.sqrt(d2);
                    n.x += (dx / d) * .55;
                    n.y += (dy / d) * .55;
                }

                n.x += n.vx;
                n.y += n.vy;

                if (n.x < -8) n.x = w + 8; else if (n.x > w + 8) n.x = -8;
                if (n.y < -8) n.y = h + 8; else if (n.y > h + 8) n.y = -8;

                ctx.fillStyle = n.c;
                ctx.globalAlpha = .72;
                ctx.beginPath();
                ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
            }

            raf = requestAnimationFrame(frame);
        }

        canvas.parentElement.addEventListener('pointermove', (e) => {
            const rect = canvas.getBoundingClientRect();
            mouse.x = e.clientX - rect.left;
            mouse.y = e.clientY - rect.top;
        }, { passive: true });
        canvas.parentElement.addEventListener('pointerleave', () => {
            mouse.x = mouse.y = -9999;
        });

        /* resize con rebote: evita regenerar las partículas varias veces
           seguidas al girar el teléfono o al mostrar/ocultar la barra de URL */
        let resizeT = null;
        addEventListener('resize', () => {
            clearTimeout(resizeT);
            resizeT = setTimeout(resize, 150);
        }, { passive: true });
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                cancelAnimationFrame(raf);
                raf = null;
            } else if (!raf) {
                raf = requestAnimationFrame(frame);
            }
        });

        resize();

        /* Dibujar solo mientras el hero está en pantalla */
        if (hasIO) {
            const heroIO = new IntersectionObserver((entries) => {
                if (entries.some(e => e.isIntersecting)) {
                    if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
                } else if (raf) {
                    cancelAnimationFrame(raf);
                    raf = null;
                }
            }, { threshold: 0 });
            heroIO.observe(canvas);
        } else if (!document.hidden) {
            raf = requestAnimationFrame(frame);
        }
    }
    safe('particles', initParticles);

    /* ════════════════════════════════════════════════════════════════════
       04 · MOTOR DE MOVIMIENTO: aro del logo + ticker
       En Android con animaciones congeladas por el sistema, las animaciones
       CSS mueren pero un bucle rAF sigue vivo. Este motor mueve ambos
       efectos, se detiene fuera de pantalla o con la pestaña oculta y va
       más despacio en modo ligero.
       ════════════════════════════════════════════════════════════════════ */
    function initMotionEngine() {
        const ring = $('.b-logo .ring');
        const ringImg = ring ? $('img', ring) : null;
        const ticker = $('.ticker');
        const track = $('.ticker-track');
        if (!ring && !track) return;

        const RING_MS = liteMotion ? 28000 : 14000;   // ms por vuelta del aro
        const TICK_MS = liteMotion ? 76000 : 38000;   // ms por ciclo del marquee
        let raf = null;
        let last = 0;
        let p = 0;               // progreso del ticker [0..1)
        let paused = false;      // puntero sobre el ticker
        const vis = { ring: !hasIO, ticker: !hasIO };

        function frame(now) {
            raf = requestAnimationFrame(frame);
            const dt = last ? Math.min(now - last, 100) : 16.7;
            last = now;

            if (ring && vis.ring) {
                const deg = (now % RING_MS) / RING_MS * 360;
                ring.style.transform = 'rotate(' + deg + 'deg)';
                if (ringImg) ringImg.style.transform = 'rotate(' + (-deg) + 'deg)';
            }

            if (track && vis.ticker && !paused) {
                p = (p + dt / TICK_MS) % 1;
                track.style.transform = 'translateX(' + (-50 * p).toFixed(3) + '%)';
            }
        }

        function start() {
            if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
        }
        function stop() {
            if (raf) { cancelAnimationFrame(raf); raf = null; }
        }

        if (ticker) {
            ticker.addEventListener('pointerenter', () => { paused = true; });
            ticker.addEventListener('pointerleave', () => { paused = false; });
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) stop(); else start();
        });

        if (hasIO) {
            const io = new IntersectionObserver((entries) => {
                entries.forEach(e => {
                    if (e.target === ring) vis.ring = e.isIntersecting;
                    if (e.target === ticker) vis.ticker = e.isIntersecting;
                });
                if (vis.ring || vis.ticker) start(); else stop();
            }, { threshold: 0 });
            if (ring) io.observe(ring);
            if (ticker) io.observe(ticker);
        } else {
            start();
        }
    }
    safe('motion-engine', initMotionEngine);

    /* ════════════════════════════════════════════════════════════════════
       05 · AUTO-COUNTS: totales leídos del propio HTML
       El HTML conserva valores estáticos como respaldo sin-JS; con JS se
       recalculan desde las tarjetas de #proyectos. Añadir una portfolio-card
       nueva actualiza automáticamente todos los contadores.
       ════════════════════════════════════════════════════════════════════ */
    function initAutoCounts() {
        const cards = $$('.portfolio-card');
        if (!cards.length) return;

        const TECH_LABEL = {
            'POWER BI': 'Power BI', 'PYTHON': 'Python', 'EXCEL': 'Excel',
            'DATA STUDIO': 'Data Studio', 'SQL': 'SQL', 'POSTGRESQL': 'PostgreSQL','BIGQUERY': 'BigQuery',
            'DAX': 'DAX', 'POWER QUERY': 'Power Query', 'STREAMLIT': 'Streamlit',
            'MARIMO': 'Marimo', 'PLOTLY': 'Plotly', 'PARÁMETROS': 'Parámetros'
        };

        /* Total por tecnología PRINCIPAL de cada proyecto (primer span de
           .portfolio-stack), igual que "GROUP BY herramienta" en la consola. */
        const techCount = {};
        cards.forEach(card => {
            const primary = $('.portfolio-stack span', card);
            if (!primary) return;
            const t = primary.textContent.trim().toUpperCase();
            techCount[t] = (techCount[t] || 0) + 1;
        });
        const ranking = Object.entries(techCount)
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
        const techLabel = t => TECH_LABEL[t] || t.charAt(0) + t.slice(1).toLowerCase();

        /* KPI "Proyectos" del hero: total real de tarjetas */
        const kpiTotal = $('.kpi b[data-auto="total"]');
        if (kpiTotal) {
            kpiTotal.dataset.count = String(cards.length);
            kpiTotal.textContent = String(cards.length);
        }

        /* KPIs de tecnología: top 2 del ranking
        $$('b[data-auto-tech]').forEach((b, i) => {
            const entry = ranking[i];
            const kpiBox = b.closest('.kpi');
            if (!entry) {
                if (kpiBox) kpiBox.style.display = 'none';
                return;
            }
            b.dataset.count = String(entry[1]);
            b.textContent = String(entry[1]);
            const lbl = kpiBox && kpiBox.querySelector('span');
            if (lbl) lbl.textContent = techLabel(entry[0]);
        });*/

        /* Gráfico de barras: top 6 de tecnologías */
        const bars = $('#barsChart');
        if (bars && ranking.length) {
            const top = ranking.slice(0, 6);
            const max = top[0][1];
            bars.innerHTML = top.map(([t, n]) =>
                '<div class="bar-row"><span class="bar-label">' + t + '</span>' +
                '<span class="bar-track"><span class="bar" style="--w:' + Math.max(6, Math.round(n / max * 100)) + '%"></span>' +
                '<span class="bar-val">' + n + '</span></span></div>'
            ).join('');
            bars.setAttribute('aria-label', 'Proyectos por herramienta: ' +
                top.map(([t, n]) => techLabel(t) + ' ' + n).join(', '));
        }

        /* Etiquetas del filtro (Todos · 13 / Básico · 1 …) con el total real */
        const filterSel = $('#filterSelect');
        if (filterSel) {
            const FILTER_LABEL = {
                todos: 'Todos', basico: 'Básico',
                intermedio: 'Intermedio', avanzado: 'Avanzado'
            };
            Array.from(filterSel.options).forEach(opt => {
                const f = opt.value;
                const n = f === 'todos'
                    ? cards.length
                    : cards.filter(card => card.dataset.difficulty === f).length;
                opt.textContent = (FILTER_LABEL[f] || f) + ' · ' + n;
            });
            /* La opción activa acaba de cambiar de texto: se re-mide el ancho. */
            fitSelect(filterSel);
        }
    }
    safe('auto-counts', initAutoCounts);

    /* ════════════════════════════════════════════════════════════════════
       06 · CONSOLA SQL: tipeo + barras + KPIs
       ════════════════════════════════════════════════════════════════════ */
    function initConsole() {
        const code = $('#sqlCode');
        const bars = $('#barsChart');
        if (!code || !bars) return;
        const consoleBox = bars.closest('.console');
        if (!consoleBox) return;

        /* El HTML estático muestra la consulta completa como respaldo sin-JS;
           con JS activo se limpia al inicio para tipearla desde cero. */
        code.textContent = '';

        const TOKENS = [
            ['SELECT ', 'kw'],
            ['herramienta,', ''],
            [' COUNT(*)', 'fn'],
            [' AS ', 'kw'],
            ['proyectos\n', ''],
            ['FROM ', 'kw'],
            ['portafolio.gb\n', 'str'],
            ['GROUP BY ', 'kw'],
            ['herramienta\n', ''],
            ['ORDER BY ', 'kw'],
            ['proyectos ', ''],
            ['DESC', 'kw'],
            [';', '']
        ];

        function renderFull() {
            code.innerHTML = '';
            for (const [t, c] of TOKENS) {
                const s = document.createElement('span');
                if (c) s.className = c;
                s.textContent = t;
                code.appendChild(s);
            }
            bars.classList.add('done');
            animarContadores(consoleBox);
        }

        /* La consola solo se re-escribe mientras está en pantalla. */
        let consoleVisible = true;
        if (hasIO) {
            new IntersectionObserver((entries) => {
                consoleVisible = entries.some(e => e.isIntersecting);
            }, { threshold: 0 }).observe(consoleBox);
        }

        function typeLoop() {
            let ti = 0, ci = 0;
            let span = null;
            bars.classList.remove('done');
            code.innerHTML = '';

            function step() {
                if (ti >= TOKENS.length) {
                    /* Consulta ejecutada: mostrar resultados y reiniciar. */
                    setTimeout(() => {
                        bars.classList.add('done');
                        animarContadores(consoleBox);
                        const restart = () => (consoleVisible ? typeLoop() : setTimeout(restart, 1500));
                        setTimeout(restart, 7000);
                    }, 500);
                    return;
                }
                const [text, cls] = TOKENS[ti];
                if (ci === 0) {
                    span = document.createElement('span');
                    if (cls) span.className = cls;
                    code.appendChild(span);
                }
                span.textContent += text[ci];
                ci++;
                if (ci >= text.length) { ti++; ci = 0; }
                /* En modo ligero el tipeo es más rápido, pero sigue visible */
                setTimeout(step, liteMotion ? 14 + Math.random() * 26 : 26 + Math.random() * 40);
            }
            step();
        }

        /* Sin IntersectionObserver: mostrar todo de una vez. */
        if (!hasIO) { renderFull(); return; }

        const io = new IntersectionObserver((entries) => {
            if (entries.some(e => e.isIntersecting)) {
                io.disconnect();
                typeLoop();
            }
        }, { threshold: .3 });
        io.observe(consoleBox);
    }
    safe('console', initConsole);

    /* ════════════════════════════════════════════════════════════════════
       07 · CONTADORES ANIMADOS
       ════════════════════════════════════════════════════════════════════ */
    function animarContadores(scope) {
        $$('[data-count]', scope || document).forEach(el => {
            if (el.dataset.done) return;
            el.dataset.done = '1';
            const target = parseInt(el.dataset.count, 10);
            const suffix = el.dataset.suffix || '';

            const t0 = performance.now();
            const dur = liteMotion ? 700 : 1300;
            (function tick(now) {
                const p = Math.min((now - t0) / dur, 1);
                const eased = 1 - Math.pow(1 - p, 3);
                el.textContent = Math.round(eased * target) + suffix;
                if (p < 1) requestAnimationFrame(tick);
            })(t0);
        });
    }

    if (hasIO) {
        const countersIO = new IntersectionObserver((entries) => {
            entries.forEach(e => {
                if (e.isIntersecting) {
                    animarContadores(e.target);
                    countersIO.unobserve(e.target);
                }
            });
        }, { threshold: .5 });
        $$('.b-kpi').forEach(el => countersIO.observe(el));
    } else {
        animarContadores(document);
    }

    /* ════════════════════════════════════════════════════════════════════
       08 · REVEAL AL HACER SCROLL (reversible: al bajar y al subir)
       El observer se mantiene activo y conmuta .in cada vez que el elemento
       entra o sale del viewport AMPLIADO (rootMargin +12%). El escalonado
       (--d) se calcula por lote: los elementos que entran juntos reparten
       60 ms entre sí, con tope de 4 elementos; los --d escritos a mano en el
       HTML se respetan y no se sobreescriben.
       ════════════════════════════════════════════════════════════════════ */
    if (hasIO) {
        const revealIO = new IntersectionObserver((entries) => {
            let idx = 0; // índice dentro del lote que entra en este frame
            entries.forEach(e => {
                const el = e.target;
                if (e.isIntersecting) {
                    if (!el.classList.contains('in')) {
                        if (!el.style.getPropertyValue('--d') && idx < 4) {
                            el.style.setProperty('--d', (idx * .06).toFixed(2) + 's');
                            el.dataset.stg = '1';      // marca: --d puesto por JS
                        }
                        el.classList.add('in');
                        idx++;
                    }
                } else if (el.classList.contains('in')) {
                    el.classList.remove('in');
                    if (el.dataset.stg) {            // el stagger se recalcula
                        el.style.removeProperty('--d');
                        delete el.dataset.stg;
                    }
                }
            });
        }, { threshold: 0, rootMargin: '12% 0px 12% 0px' });
        $$('.reveal').forEach(el => revealIO.observe(el));
    } else {
        /* Sin IntersectionObserver el contenido no puede quedar oculto */
        $$('.reveal').forEach(el => el.classList.add('in'));
        animarContadores(document);
    }

    /* ════════════════════════════════════════════════════════════════════
       09 · NAVBAR: scrolled, menú móvil y scrollspy
       ════════════════════════════════════════════════════════════════════ */
    const nav = $('#navbar');
    /* Las páginas legales traen el navbar fijo "scrolled": allí no se alterna. */
    if (nav && !nav.classList.contains('scrolled')) {
        addEventListener('scroll', () => {
            nav.classList.toggle('scrolled', scrollY > 30);
        }, { passive: true });
    }

    const burger = $('#navBurger');
    const navLinks = $('#navLinks');

    function cerrarMenu() {
        if (!burger || !navLinks) return;
        navLinks.classList.remove('open');
        burger.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
        burger.setAttribute('aria-label', 'Abrir menú');
        document.documentElement.classList.remove('menu-open');
    }

    if (burger && navLinks) {
        burger.addEventListener('click', () => {
            const open = navLinks.classList.toggle('open');
            burger.classList.toggle('open', open);
            burger.setAttribute('aria-expanded', String(open));
            burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
            document.documentElement.classList.toggle('menu-open', open);
        });

        /* Cerrar al pulsar un enlace del menú */
        $$('#navLinks a').forEach(a => a.addEventListener('click', cerrarMenu));

        /* Cerrar con Escape (accesibilidad de teclado) */
        addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && navLinks.classList.contains('open')) {
                cerrarMenu();
                burger.focus();
            }
        });

        /* Cerrar al tocar fuera del panel */
        document.addEventListener('click', (e) => {
            if (navLinks.classList.contains('open') &&
                !navLinks.contains(e.target) &&
                !burger.contains(e.target)) {
                cerrarMenu();
            }
        });
    }

    /* Scrollspy: enlaces activos en la navegación + aria-current */
    if (hasIO) {
        const spyIO = new IntersectionObserver((entries) => {
            entries.forEach(e => {
                if (!e.isIntersecting) return;
                const id = e.target.id;
                $$('#navLinks a').forEach(a => {
                    const active = a.getAttribute('href') === '#' + id;
                    a.classList.toggle('active', active);
                    if (active) a.setAttribute('aria-current', 'true');
                    else a.removeAttribute('aria-current');
                });
            });
        }, { rootMargin: '-38% 0px -55% 0px' });
        $$('main section[id]').forEach(s => spyIO.observe(s));
    }

    /* ════════════════════════════════════════════════════════════════════
       10 · SCROLL SUAVE GARANTIZADO (rAF) + LIMPIEZA DE HASH
       Chrome/Edge ignoran scroll-behavior:smooth cuando el sistema pide
       movimiento reducido: este bucle interpola la posición con easing en
       cualquier navegador, compensa la altura del navbar y acorta el tiempo
       en modo ligero. Al entrar con un hash (#seccion) en la URL, navega
       hasta la sección y limpia la URL sin recargar.
       ════════════════════════════════════════════════════════════════════ */
    (function initSmoothScroll() {
        let scrollRaf = 0;

        function scrollToY(endY) {
            cancelAnimationFrame(scrollRaf);
            const startY = window.scrollY;
            const dist = endY - startY;
            if (Math.abs(dist) < 2) { window.scrollTo(0, endY); return; }
            const dur = Math.min(liteMotion ? 320 : 640,
                Math.max(220, Math.abs(dist) * .22));
            const t0 = performance.now();
            const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

            /* behavior:'instant' a propósito: si html tiene
               scroll-behavior:smooth, cada scrollTo lanzaría su propia
               animación y se sumarían dos transiciones. */
            (function step(now) {
                const t = Math.min((now - t0) / dur, 1);
                window.scrollTo({ left: 0, top: Math.round(startY + dist * ease(t)), behavior: 'instant' });
                if (t < 1) scrollRaf = requestAnimationFrame(step);
            })(t0);
        }

        function scrollToTarget(target) {
            const offset = (nav ? nav.offsetHeight : 0) + 8;
            const endY = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
            scrollToY(endY);
        }

        /* Si el usuario toma el control (rueda o dedo), se corta la
           animación para no pelear con su gesto. */
        addEventListener('wheel', () => cancelAnimationFrame(scrollRaf), { passive: true });
        addEventListener('touchstart', () => cancelAnimationFrame(scrollRaf), { passive: true });

        document.addEventListener('click', (e) => {
            if (e.defaultPrevented || e.button !== 0 ||
                e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            if (!(e.target instanceof Element)) return;

            /* FIX: selector reparado — antes era 'aref^="#"]' y lanzaba
               SyntaxError en cada clic, rompiendo el scroll suave. */
            const a = e.target.closest('a[href^="#"]');
            if (!a || !a.hash) return;
            const target = document.getElementById(decodeURIComponent(a.hash.slice(1)));
            if (!target) return;             // ancla inexistente: navegación por defecto
            e.preventDefault();
            scrollToTarget(target);
            history.replaceState(null, '', a.hash);
        }, false);

        /* Entrada directa con hash en la URL (#seccion): bajar hasta la
           sección y limpiar la URL sin recargar la página. */
        function irAHashInicial() {
            if (!window.location.hash) return;
            const seccion = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
            if (seccion) {
                /* Pequeña espera: el layout (fuentes/imágenes) aún puede
                   estar asentándose y desplazaría el ancla. */
                setTimeout(() => scrollToTarget(seccion), 120);
            }
            history.replaceState(null, '', window.location.pathname + window.location.search);
        }
        if (document.readyState === 'loading') {
            addEventListener('DOMContentLoaded', irAHashInicial, { once: true });
        } else {
            irAHashInicial();
        }
    })();

    /* ════════════════════════════════════════════════════════════════════
       11 · SERVICIOS: modalidad + acordeones
       ════════════════════════════════════════════════════════════════════ */
    const MOD_LABEL = {
        excel: 'Excel',
        powerbi: 'Power BI',
        hibrida: 'Excel + Power BI',
        python: 'Python'
    };
    const dashLabel = $('#dashModLabel');

    /* Select de modalidad: actualiza la etiqueta del grupo de dashboards y
       muestra solo las listas de alcance de la modalidad elegida. */
    /* FIX: el original escribía 'MOD_LABELod]' (índice corrupto), un error
       de sintaxis que impedía parsear TODO el archivo. */
    const modSelect = $('#modSelect');
    if (modSelect) {
        modSelect.addEventListener('change', () => {
            const mod = modSelect.value;
            if (dashLabel) dashLabel.textContent = 'Soluciones de análisis y visualización desarrolladas con ' + MOD_LABEL[mod]+'.';
            $$('.plan-acc ul[data-mod]').forEach(ul => {
                ul.hidden = ul.dataset.mod !== mod;
            });
        });
        // 1. Establecer "powerbi" como opción seleccionada por defecto
        modSelect.value = 'powerbi';
        
        // 2. Disparar el evento 'change' para aplicar el filtro inmediatamente
        modSelect.dispatchEvent(new Event('change'));
    }

    /* Acordeones de servicios: APERTURA EXCLUSIVA. Al abrir un servicio
       se colapsa cualquier otro acordeón abierto; solo puede verse el
       detalle de un servicio a la vez. */
    const acordeones = $$('.plan-acc-btn');

    function cerrarAcordeon(btn) {
        btn.closest('.plan-acc').classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
    }

    acordeones.forEach(btn => {
        btn.addEventListener('click', () => {
            const acc = btn.closest('.plan-acc');
            const abrir = !acc.classList.contains('open');
            if (abrir) acordeones.forEach(otro => { if (otro !== btn) cerrarAcordeon(otro); });
            acc.classList.toggle('open', abrir);
            btn.setAttribute('aria-expanded', String(abrir));
        });
    });

    /* ════════════════════════════════════════════════════════════════════
       12 · FILTRO DE PROYECTOS POR DIFICULTAD
       Con fundido de salida, región aria-live que anuncia cuántos proyectos
       quedan visibles y re-medición del selector.
       ════════════════════════════════════════════════════════════════════ */
    const cards = $$('.portfolio-card');
    const filterSel = $('#filterSelect');
    const filterStatus = $('#filterStatus');

    if (filterSel) {
        filterSel.addEventListener('change', () => {
            const f = filterSel.value;
            let visibles = 0;
            cards.forEach(card => {
                const match = f === 'todos' || card.dataset.difficulty === f;
                if (match) {
                    visibles++;
                    card.classList.remove('hide');
                    requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('fading')));
                } else {
                    card.classList.add('fading');
                    setTimeout(() => card.classList.add('hide'), 400);
                }
            });
            if (filterStatus) {
                filterStatus.textContent = 'Mostrando ' + visibles +
                    (visibles === 1 ? ' proyecto' : ' proyectos') + ' del filtro seleccionado.';
            }
        });
        // 1. Establecer "avanzado" como opción seleccionada por defecto
        filterSel.value = 'avanzado';
        
        // 2. Disparar el evento 'change' para aplicar el filtro inmediatamente
        filterSel.dispatchEvent(new Event('change'));
    }

    /* ════════════════════════════════════════════════════════════════════
       13 · FORMULARIO DE CONTACTO
       · Validación EN TIEMPO REAL con mensajes inline vinculados por
         aria-describedby + aria-invalid (antes solo cambiaba el borde).
       · EmailJS se carga BAJO DEMANDA con el primer foco del formulario:
         el primer render y el scroll quedan libres de terceros.
       · Notificaciones toast de éxito/error.
       ════════════════════════════════════════════════════════════════════ */
    const form = $('#contactForm');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    /* Reglas de validación por campo: devuelven null si es válido o el
       mensaje de error si no lo es. */
    const REGLAS = {
        nombre: v => v.length < 3 ? 'El nombre debe tener al menos 3 caracteres.' : null,
        email: v => !emailRegex.test(v) ? 'Ingresa un correo electrónico válido.' : null,
        asunto: v => v.length < 5 ? 'El asunto debe tener al menos 5 caracteres.' : null,
        mensaje: v => v.length < 10 ? 'Cuéntame un poco más: el mensaje necesita 10 caracteres o más.' : null
    };

    const EMAILJS_KEY = '0hVsecDal2VpJNCxz';
    let emailjsPromise = null;

    function cargarEmailJS() {
        if (window.emailjs) return Promise.resolve();
        if (!emailjsPromise) {
            emailjsPromise = new Promise((resolve, reject) => {
                const s = document.createElement('script');
                s.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';
                s.async = true;
                s.onload = () => {
                    try { window.emailjs.init(EMAILJS_KEY); resolve(); }
                    catch (err) { reject(err); }
                };
                s.onerror = () => { emailjsPromise = null; reject(new Error('cdn')); };
                document.head.appendChild(s);
            });
        }
        return emailjsPromise;
    }

    function toast(tipo, titulo, msg) {
        const zone = $('#toastZone');
        if (!zone) return;
        const t = document.createElement('div');
        t.className = 'toast ' + tipo;
        t.setAttribute('role', 'status');
        t.innerHTML =
            '<span class="t-ico"><svg width="16" height="16"><use href="#ico-' +
            (tipo === 'success' ? 'check' : 'x') + '"/></svg></span>' +
            '<span><b></b><p></p></span>';
        t.querySelector('b').textContent = titulo;
        t.querySelector('p').textContent = msg;
        zone.appendChild(t);
        const kill = () => {
            if (!t.isConnected) return;
            t.classList.add('out');
            setTimeout(() => t.remove(), 300);
        };
        t.addEventListener('click', kill);
        setTimeout(kill, 5200);
    }

    /* Pinta el estado de un campo: clase del wrapper, aria-invalid y
       mensaje de error visible. */
    function setEstadoCampo(el, estado, msg) {
        const field = el.closest('.field');
        if (!field) return;
        field.classList.toggle('invalid', estado === 'invalid');
        field.classList.toggle('valid', estado === 'valid');
        el.setAttribute('aria-invalid', estado === 'invalid' ? 'true' : 'false');
        const err = field.querySelector('.field-error');
        if (err) err.textContent = estado === 'invalid' ? (msg || '') : '';
    }

    if (form) {
        /* Precarga silenciosa del SDK + preconnect al CDN con el primer foco */
        form.addEventListener('focusin', () => {
            const link = document.createElement('link');
            link.rel = 'preconnect';
            link.href = 'https://cdn.jsdelivr.net';
            document.head.appendChild(link);
            cargarEmailJS().catch(() => { });
        }, { once: true });

        const touched = {};

        Object.keys(REGLAS).forEach(id => {
            const el = $('#' + id);
            if (!el) return;

            /* Tiempo real: tras el primer desenfoque (touched), cada tecla
               re-valida y el mensaje desaparece en cuanto el dato es válido. */
            el.addEventListener('input', () => {
                if (!touched[id]) return;
                const msg = REGLAS[id](el.value.trim());
                setEstadoCampo(el, msg ? 'invalid' : 'valid', msg);
            });

            el.addEventListener('blur', () => {
                touched[id] = true;
                const v = el.value.trim();
                /* Vacío al desenfocar: neutro (aún no molesta al usuario) */
                if (!v) { setEstadoCampo(el, 'neutral'); return; }
                const msg = REGLAS[id](v);
                setEstadoCampo(el, msg ? 'invalid' : 'valid', msg);
            });
        });

        const politicas = $('#politicas');
        if (politicas) {
            politicas.addEventListener('change', () => {
                if (politicas.checked) setEstadoCampo(politicas, 'valid');
            });
        }

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            // Honeypot: si un bot lo llenó, fingimos éxito y no enviamos nada
            if (form.elements.hp_trap && form.elements.hp_trap.value) {
                toast('success', 'Mensaje enviado', 'Gracias por escribir. Te contactaré muy pronto.');
                form.reset();
                return;
            }

            const nombre = $('#nombre').value.trim();
            const email = $('#email').value.trim();
            const asunto = $('#asunto').value.trim();
            const mensaje = $('#mensaje').value.trim();
            const politicasAceptadas = $('#politicas').checked;

            /* FIX: el array original perdía el '[' de la fila del mensaje
               ('ensaje.length < 10'), otro error de sintaxis global. */
            const fallos = [
                [REGLAS.nombre(nombre), $('#nombre')],
                [REGLAS.email(email), $('#email')],
                [REGLAS.asunto(asunto), $('#asunto')],
                [REGLAS.mensaje(mensaje), $('#mensaje')],
                [!politicasAceptadas ? 'Debes aceptar las políticas de privacidad.' : null, $('#politicas')]
            ];

            const primerError = fallos.find(([msg]) => msg);
            if (primerError) {
                fallos.forEach(([msg, el]) => setEstadoCampo(el, msg ? 'invalid' : 'valid', msg));
                primerError[1].focus();
                toast('error', 'Revisa el formulario', primerError[0]);
                return;
            }

            const btn = $('#submitBtn');
            const textoOriginal = btn.textContent;
            btn.disabled = true;
            btn.classList.add('loading');
            btn.textContent = 'Enviando…';

            cargarEmailJS()
                .then(() => window.emailjs.send('service_f8d2f3f', 'template_g45tgz8', { nombre, email, asunto, mensaje }))
                .then(() => {
                    toast('success', 'Mensaje enviado', 'Gracias por escribir. Te contactaré muy pronto.');
                    form.reset();
                    Object.keys(touched).forEach(k => touched[k] = false);
                    $$('.field', form).forEach(f => {
                        f.classList.remove('invalid', 'valid');
                        const err = f.querySelector('.field-error');
                        if (err) err.textContent = '';
                        const input = f.querySelector('input, textarea');
                        if (input) input.removeAttribute('aria-invalid');
                    });
                })
                .catch(() => {
                    toast('error', 'No se pudo enviar', 'Ocurrió un error. Inténtalo de nuevo o escríbeme por email.');
                })
                .finally(() => {
                    btn.disabled = false;
                    btn.classList.remove('loading');
                    btn.textContent = textoOriginal;
                });
        });
    }

    /* ════════════════════════════════════════════════════════════════════
       14 · BOTÓN VOLVER ARRIBA
       ════════════════════════════════════════════════════════════════════ */
    (function initToTop() {
        const btn = $('#toTop');
        if (!btn) return;

        let ticking = false;
        addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                btn.classList.toggle('show', scrollY > 600);
                ticking = false;
            });
        }, { passive: true });
        btn.classList.toggle('show', scrollY > 600);

        btn.addEventListener('click', () => {
            const dur = liteMotion ? 300 : 600;
            const startY = window.scrollY;
            if (startY < 2) return;
            const t0 = performance.now();
            const ease = t => 1 - Math.pow(1 - t, 3);
            (function step(now) {
                const t = Math.min((now - t0) / dur, 1);
                window.scrollTo({ left: 0, top: Math.round(startY * (1 - ease(t))), behavior: 'instant' });
                if (t < 1) requestAnimationFrame(step);
            })(t0);
        });
    })();

    /* ════════════════════════════════════════════════════════════════════
       15 · WIDGET DE CHAT FLOTANTE
       · Burbuja fija abajo a la derecha que despliega un panel con el
         MISMO formulario de Contacto (ids con prefijo ch-).
       · Reutiliza REGLAS / setEstadoCampo / toast / cargarEmailJS y el
         estado en vivo consultorDisponible() para la cabecera.
       · Apertura con foco gestionado; cierre con ×, Escape, clic fuera
         o pulsando de nuevo la burbuja. Panel no modal: inert/aria-hidden
         cuando está cerrado para sacarlo del orden de tabulación.
       ════════════════════════════════════════════════════════════════════ */
    const chatFab = $('#chatFab');
    const chatPanel = $('#chatWidget');

    if (chatFab && chatPanel) {
        const chatClose = $('#chatClose');
        const chatBody = $('#chatBody');
        const chatForm = $('#chatForm');
        const chatOk = $('#chatOk');
        const chatStatusEl = $('.chat-w-status');
        const chatStatusTxt = $('#chatStatusTxt');
        const chatAbierto = () => document.documentElement.classList.contains('chat-open');
        const chatPunto = $('.chat-fab-dot');

        /* Estado en vivo de la cabecera (misma regla que el hero: hora de
           Lima, lunes a viernes 9–18, feriados aparte). */
        function pintarChatStatus() {
            if (!chatStatusEl) return;
            const disp = consultorDisponible();
            chatStatusEl.classList.toggle('off', !disp);
            chatPunto.classList.toggle('off', !disp);
            if (chatStatusTxt) chatStatusTxt.textContent = disp ? 'En línea · responde hoy' : 'Respondo en menos de 24 h';
            if (chatPunto) chatPunto.style.backgroundColor = disp ? 'var(--turq)' : 'var(--faint)';
        }
        pintarChatStatus();
        setInterval(pintarChatStatus, 60000);

        function abrirChat() {
            if (chatAbierto()) return;
            document.documentElement.classList.add('chat-open');
            chatFab.classList.add('seen');              /* el punto deja de latir */
            chatFab.setAttribute('aria-expanded', 'true');
            chatFab.setAttribute('aria-label', 'Cerrar chat');
            chatPanel.removeAttribute('inert');
            chatPanel.setAttribute('aria-hidden', 'false');
            /* Foco suave: al botón de cerrar (ancla del dialog) sin disparar
               el teclado móvil; Tab entra directo al primer campo. */
            const destino = chatClose || chatFab;
            setTimeout(() => destino && destino.focus({ preventScroll: true }), liteMotion ? 60 : 230);
        }

        function cerrarChat(devolverFoco = true) {
            if (!chatAbierto()) return;
            document.documentElement.classList.remove('chat-open');
            chatFab.classList.remove('seen');
            chatFab.setAttribute('aria-expanded', 'false');
            chatFab.setAttribute('aria-label', 'Abrir chat');
            /* inert tras la animación de cierre para no cortarla a medias */
            setTimeout(() => {
                if (!chatAbierto()) {
                    chatPanel.setAttribute('inert', '');
                    chatPanel.setAttribute('aria-hidden', 'true');
                }
            }, liteMotion ? 200 : 380);
            if (devolverFoco) chatFab.focus();
        }

        /* Apertura/cierre con la propia burbuja */
        chatFab.addEventListener('click', () => chatAbierto() ? cerrarChat(false) : abrirChat());

        if (chatClose) chatClose.addEventListener('click', () => cerrarChat());

        /* Escape cierra el chat (independiente del menú, que tiene su handler) */
        addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && chatAbierto()) cerrarChat();
        });

        /* Clic fuera del panel (y fuera de la burbuja) también cierra */
        document.addEventListener('click', (e) => {
            if (!chatAbierto()) return;
            if (chatPanel.contains(e.target) || chatFab.contains(e.target)) return;
            cerrarChat(false);
        });

        /* Si se abre el menú móvil, el chat se recoge (el CSS ya lo oculta
           bajo .menu-open; así además se evita que reaparezca abierto). */
        const chatBurger = $('#navBurger');
        if (chatBurger) chatBurger.addEventListener('click', () => {
            if (document.documentElement.classList.contains('menu-open')) cerrarChat(false);
        });

        /* — Formulario del chat: mismas REGLAS y envío EmailJS que el
             formulario grande, replicadas para los ids ch-. — */
        if (chatForm) {
            /* Precarga silenciosa del SDK con el primer foco */
            chatForm.addEventListener('focusin', () => {
                const link = document.createElement('link');
                link.rel = 'preconnect';
                link.href = 'https://cdn.jsdelivr.net';
                document.head.appendChild(link);
                cargarEmailJS().catch(() => { });
            }, { once: true });

            const tocados = {};
            const CAMPOS_CHAT = {
                'ch-nombre': 'nombre',
                'ch-email': 'email',
                'ch-asunto': 'asunto',
                'ch-mensaje': 'mensaje'
            };

            Object.keys(CAMPOS_CHAT).forEach(id => {
                const el = $('#' + id);
                if (!el) return;
                el.addEventListener('input', () => {
                    if (!tocados[id]) return;
                    const msg = REGLAS[CAMPOS_CHAT[id]](el.value.trim());
                    setEstadoCampo(el, msg ? 'invalid' : 'valid', msg);
                });
                el.addEventListener('blur', () => {
                    tocados[id] = true;
                    const v = el.value.trim();
                    if (!v) { setEstadoCampo(el, 'neutral'); return; }
                    const msg = REGLAS[CAMPOS_CHAT[id]](v);
                    setEstadoCampo(el, msg ? 'invalid' : 'valid', msg);
                });
            });

            const chatPoliticas = $('#ch-politicas');
            if (chatPoliticas) {
                chatPoliticas.addEventListener('change', () => {
                    if (chatPoliticas.checked) setEstadoCampo(chatPoliticas, 'valid');
                });
            }

            chatForm.addEventListener('submit', (e) => {
                e.preventDefault();

                if (chatForm.elements.hp_trap && chatForm.elements.hp_trap.value) {
                    chatForm.reset();
                    return;
                }
                
                const nombre = $('#ch-nombre').value.trim();
                const email = $('#ch-email').value.trim();
                const asunto = $('#ch-asunto').value.trim();
                const mensaje = $('#ch-mensaje').value.trim();
                const okPoliticas = chatPoliticas ? chatPoliticas.checked : false;

                const fallos = [
                    [REGLAS.nombre(nombre), $('#ch-nombre')],
                    [REGLAS.email(email), $('#ch-email')],
                    [REGLAS.asunto(asunto), $('#ch-asunto')],
                    [REGLAS.mensaje(mensaje), $('#ch-mensaje')],
                    [!okPoliticas ? 'Debes aceptar las políticas de privacidad.' : null, chatPoliticas]
                ];

                const primerError = fallos.find(([msg]) => msg);
                if (primerError) {
                    fallos.forEach(([msg, el]) => setEstadoCampo(el, msg ? 'invalid' : 'valid', msg));
                    /* El campo con error queda a la vista dentro del panel */
                    const field = primerError[1] && primerError[1].closest('.field');
                    if (field) field.scrollIntoView({ behavior: liteMotion ? 'auto' : 'smooth', block: 'nearest' });
                    if (primerError[1]) primerError[1].focus({ preventScroll: true });
                    toast('error', 'Revisa el formulario', primerError[0]);
                    return;
                }

                const btn = $('#chatSubmit');
                const textoOriginal = btn.textContent;
                btn.disabled = true;
                btn.classList.add('loading');
                btn.textContent = 'Enviando…';

                cargarEmailJS()
                    .then(() => window.emailjs.send('service_f8d2f3f', 'template_g45tgz8', { nombre, email, asunto, mensaje }))
                    .then(() => {
                        toast('success', 'Mensaje enviado', 'Gracias por escribir. Te contactaré muy pronto.');
                        if (chatOk) {
                            chatOk.classList.add('show');
                            chatOk.scrollIntoView({ behavior: liteMotion ? 'auto' : 'smooth', block: 'nearest' });
                        }
                        chatForm.reset();
                        Object.keys(tocados).forEach(k => tocados[k] = false);
                        $$('.field', chatForm).forEach(f => {
                            f.classList.remove('invalid', 'valid');
                            const err = f.querySelector('.field-error');
                            if (err) err.textContent = '';
                            const input = f.querySelector('input, textarea');
                            if (input) input.removeAttribute('aria-invalid');
                        });
                    })
                    .catch(() => {
                        toast('error', 'No se pudo enviar', 'Ocurrió un error. Inténtalo de nuevo o escríbeme por email.');
                    })
                    .finally(() => {
                        btn.disabled = false;
                        btn.classList.remove('loading');
                        btn.textContent = textoOriginal;
                    });
            });
        }
    }    

    /* ════════════════════════════════════════════════════════════════════
       15 · VARIOS: año del footer y protección del logo
       ════════════════════════════════════════════════════════════════════ */
    const yearEl = $('#year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    document.addEventListener('contextmenu', (e) => {
        if (e.target.closest('.brand-logo, .b-logo')) e.preventDefault();
    });
})();
