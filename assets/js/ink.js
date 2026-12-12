// The theme switch's ink wash, shared by the portfolio and the résumé: the new theme spreads out from the button like
// a drop of ink soaking into paper. Each drop is drawn ahead of time into a small image (a round core, lobes around its
// edge, and a fringe of small ones at the front, like ink creeping along the paper's fibers), turned at random so no
// two spread alike. During the switch only that one image grows, as a mask on the new view (with --ink-spread, see
// styles.css), so every frame stays cheap. Browsers without @property get a plain circle instead.
window.spreadTheme = (() => {
    const root = document.documentElement;
    const inky = !!window.CSSPropertyRule;
    const SIZE = 768; // the drop's image, in pixels
    const REACH = 1.15; // how far its widest lobes reach, as a share of the drop's size
    const rule = document.createElement('style');
    document.head.append(rule);
    let next = null; // the next drop, drawn and ready
    let current = null; // the switch that's running

    const draw = () => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = SIZE;
        const g = canvas.getContext('2d');
        const unit = SIZE / 2 / REACH;
        const lobes = [[0, 0, 0.9]];
        const turn = Math.random() * Math.PI * 2;
        for (let k = 0; k < 11; k++) {
            const a = turn + (k + (Math.random() - 0.5) * 0.6) * ((Math.PI * 2) / 11);
            const d = 0.42 + Math.random() * 0.28;
            lobes.push([Math.cos(a) * d, Math.sin(a) * d, 0.3 + Math.random() * 0.16]);
        }
        for (let k = 0; k < 14; k++) {
            const a = Math.random() * Math.PI * 2;
            const d = 0.8 + Math.random() * 0.14;
            lobes.push([Math.cos(a) * d, Math.sin(a) * d, 0.06 + Math.random() * 0.07]);
        }
        // Each lobe solid in the middle with a soft edge
        lobes.forEach(([dx, dy, r]) => {
            const x = SIZE / 2 + dx * unit;
            const y = SIZE / 2 + dy * unit;
            const radius = r * unit;
            const fill = g.createRadialGradient(x, y, 0, x, y, radius);
            fill.addColorStop(0, '#000');
            fill.addColorStop(Math.max(0, 1 - (unit * 0.035) / radius), '#000');
            fill.addColorStop(1, 'rgba(0, 0, 0, 0)');
            g.fillStyle = fill;
            g.beginPath();
            g.arc(x, y, radius, 0, Math.PI * 2);
            g.fill();
        });
        return canvas;
    };
    // Draws the next drop while nothing else is going on, and has the browser decode it, so a switch starts at once
    const prepare = () => {
        if (!inky || next) return;
        draw().toBlob((blob) => {
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            const img = new Image();
            img.src = url;
            img.decode().catch(() => {}).then(() => { next = url; });
        });
    };
    if (inky) window.addEventListener('load', () => setTimeout(prepare, 600), { once: true });

    // Runs update() as a theme switch spreading out from origin ({ x, y }, on screen), and returns the transition
    return (update, origin) => {
        const vt = document.startViewTransition(update);
        current = vt;
        const { x, y } = origin;
        const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); // the farthest corner
        let url = null;
        if (inky) {
            url = next || draw().toDataURL(); // not drawn yet (a switch right as the page opens): draw it now
            next = null;
            const size = `calc(var(--ink-spread) * ${REACH * 2})`;
            const place = `calc(${x}px - var(--ink-spread) * ${REACH}) calc(${y}px - var(--ink-spread) * ${REACH})`;
            rule.textContent = `::view-transition-new(root) { -webkit-mask: url("${url}") no-repeat; mask: url("${url}") no-repeat;`
                + ` -webkit-mask-size: ${size} ${size}; mask-size: ${size} ${size}; -webkit-mask-position: ${place}; mask-position: ${place}; }`;
        }
        let spread = null;
        vt.ready.then(() => {
            if (inky) {
                // Grown until even the core covers the farthest corner, and held there until the switch is over (letting
                // go any sooner would show the old theme again for a frame)
                spread = root.animate(
                    { '--ink-spread': ['0px', `${(far + 30) / 0.865}px`] },
                    { duration: 1100, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)', fill: 'forwards', pseudoElement: '::view-transition-new(root)' }
                );
            } else {
                root.animate(
                    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
                    { duration: 650, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' }
                );
            }
        }).catch(() => {});
        vt.finished.finally(() => {
            if (spread) spread.cancel(); // the hold isn't needed once the switch is over
            if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
            // Pressed again mid-switch: the newer switch has put its own drop in place
            if (current !== vt) return;
            rule.textContent = '';
            setTimeout(prepare, 300); // the next drop, once this one is done
        }).catch(() => {});
        return vt;
    };
})();
// Link underlines written with a dry brush, on all three pages. On hover (or keyboard focus), a stroke is drawn left to
// right under the link's text: pressed where the brush lands, drifting up a little the way a hand pulls, and breaking
// into bristles as it runs dry at the end. Each one is a small SVG made fresh for the link's width, so it's never
// stretched and no two are alike, revealed behind a mask the way the brush travels, and it fades when the pointer
// leaves. Touch screens and links that wrap onto two lines keep the plain line (.lk-t in styles.css).
(() => {
    const root = document.documentElement;
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    const TAU = Math.PI * 2;
    const rand = (a, b) => a + Math.random() * (b - a);
    const f = (n) => n.toFixed(2);
    let made = 0;

    // The stroke's outline from its centerline and half-widths: along one side, back along the other, and round where
    // the brush landed
    const outline = (pts, half, to) => {
        const left = [];
        const right = [];
        for (let i = 0; i <= to; i++) {
            const p = pts[i];
            const a = pts[Math.max(i - 1, 0)];
            const b = pts[i + 1];
            const len = Math.hypot(b.x - a.x, b.y - a.y);
            const nx = -(b.y - a.y) / len;
            const ny = (b.x - a.x) / len;
            const w = half(p.u);
            left.push(`${f(p.x + nx * w)} ${f(p.y + ny * w)}`);
            right.push(`${f(p.x - nx * w)} ${f(p.y - ny * w)}`);
        }
        const r = f(half(0));
        return `M${left[0]} L${left.join(' L')} L${right.reverse().join(' L')} A${r} ${r} 0 0 1 ${left[0]} Z`;
    };

    const stroke = (width, fontSize) => {
        const T = Math.max(1.6, Math.min(3.6, fontSize * 0.14)); // its thickness
        const H = Math.ceil(T * 5 + 6);
        const y0 = H / 2;
        const x0 = -Math.min(4, width * 0.03); // lands a touch before the first letter
        const x1 = width + Math.min(7, width * 0.05); // and lifts a touch after the last
        const rise = -T * rand(0.3, 0.9);
        const [wave, waves, wavePhase] = [T * rand(0.1, 0.28), rand(0.4, 1), rand(0, TAU)];
        const [push, pushes, pushPhase] = [rand(0.04, 0.1), rand(1.5, 3), rand(0, TAU)];
        const N = Math.max(30, Math.round((x1 - x0) / 2.5));
        const pts = [];
        for (let i = 0; i <= N; i++) {
            const u = i / N;
            pts.push({ u, x: x0 + (x1 - x0) * u, y: y0 + rise * u + wave * Math.sin(TAU * waves * u + wavePhase) });
        }
        // Half the stroke's width along it: pressed at the start, the pressure wavering, lightening toward the end
        const half = (u) => (T / 2) * (u < 0.06 ? 1.4 - 0.4 * (u / 0.06) : 1) * (1 + push * Math.sin(TAU * pushes * u + pushPhase)) * (u > 0.6 ? 1 - ((u - 0.6) / 0.4) * 0.7 : 1);
        let ink = `<path d="${outline(pts, half, Math.round(N * 0.72))}"/>`;
        // The bristles that carry on once the brush runs dry, each skipping where it lifts off the paper
        for (let j = 0; j < 5; j++) {
            const spread = (j / 4 - 0.5) * 1.5;
            const line = [];
            for (let i = Math.round(N * 0.6), end = Math.round(N * rand(0.84, 1)); i <= end; i++) {
                line.push(`${f(pts[i].x)} ${f(pts[i].y + spread * half(pts[i].u))}`);
            }
            const dash = [];
            for (let k = 0, run = rand(4, 10); k < 8; k++, run = Math.max(1.2, run * rand(0.45, 0.8))) dash.push(f(run), f(rand(0.8, 2.5) + k * 0.4));
            ink += `<path d="M${line.join(' L')}" fill="none" stroke="currentColor" stroke-width="${f(rand(0.45, 0.7) * T * 0.45)}" stroke-linecap="round" stroke-dasharray="${dash.join(' ')}" opacity="${f(rand(0.7, 1))}"/>`;
        }
        const pad = 2;
        const left = x0 - pad;
        const L = x1 - x0 + pad * 2;
        const id = `brush-line-${++made}`;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'brush-line');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('viewBox', `${f(left)} 0 ${f(L)} ${H}`);
        // Its size and place set right on it, so icon rules on the link (the résumé's 15px arrows, say) leave it alone
        svg.style.width = `${f(L)}px`;
        svg.style.height = `${H}px`;
        svg.style.left = `${f(left)}px`;
        svg.innerHTML = `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="${f(left)}" y="0" width="${f(L)}" height="${H}">`
            + `<path d="M${f(left)} ${f(y0)} H${f(left + L)}" stroke="#fff" stroke-width="${H * 2}" fill="none" stroke-dasharray="${f(L)} ${f(L)}" stroke-dashoffset="${f(L)}"/></mask></defs>`
            + `<g fill="currentColor" stroke="none" mask="url(#${id})">${ink}</g>`;
        return { svg, T, H, L, reveal: svg.querySelector('mask path') };
    };

    const showing = new Map();
    const draw = (lk) => {
        if (lk.getClientRects().length !== 1) return; // wrapped onto two lines: the plain line handles that
        const old = showing.get(lk);
        if (old) old.remove();
        // Layout sizes, not on-screen ones, so a tilted card doesn't skew the stroke
        const s = stroke(lk.offsetWidth, parseFloat(getComputedStyle(lk).fontSize));
        s.svg.style.top = `${f(lk.offsetHeight - s.T * 0.5 - s.H / 2)}px`;
        lk.classList.add('brushing');
        lk.append(s.svg);
        showing.set(lk, s.svg);
        if (root.classList.contains('motion')) {
            s.reveal.animate(
                [{ strokeDashoffset: `${f(s.L)}px` }, { strokeDashoffset: '0px' }],
                { duration: Math.min(620, 240 + lk.offsetWidth * 1.6), easing: 'cubic-bezier(0.35, 0.1, 0.25, 1)', fill: 'forwards' }
            );
        } else {
            s.reveal.setAttribute('stroke-dashoffset', '0');
        }
    };
    const lift = (lk) => {
        const svg = showing.get(lk);
        if (!svg) return;
        showing.delete(lk);
        const done = () => {
            svg.remove();
            if (!showing.has(lk)) lk.classList.remove('brushing');
        };
        if (!root.classList.contains('motion')) return done();
        svg.animate({ opacity: [1, 0] }, { duration: 280, easing: 'ease-out' }).finished.then(done, done);
    };

    // A link's underlined text, the way the hover rules in styles.css find it: anywhere in a link, or right inside a button
    const lineOf = (el) => {
        const host = el instanceof Element ? el.closest('a, button') : null;
        const lk = host && host.querySelector(host.tagName === 'A' ? '.lk-t' : ':scope > .lk-t');
        return lk ? { host, lk } : null;
    };
    document.addEventListener('pointerover', (e) => {
        if (e.pointerType !== 'mouse' || !fine.matches) return;
        const it = lineOf(e.target);
        if (it && !it.host.contains(e.relatedTarget)) draw(it.lk);
    });
    document.addEventListener('pointerout', (e) => {
        const it = lineOf(e.target);
        if (it && !it.host.contains(e.relatedTarget)) lift(it.lk);
    });
    document.addEventListener('focusin', (e) => {
        const it = lineOf(e.target);
        if (it && it.host === e.target && it.host.matches(':focus-visible')) draw(it.lk);
    });
    document.addEventListener('focusout', (e) => {
        const it = lineOf(e.target);
        if (it && it.host === e.target) lift(it.lk);
    });
})();
// The progress lines (the tab track on desktop, the line under the top bar on phones, the project row's bar, a
// write-up's line, and the résumé's), the short rule over "Outside of work" and the longer one its stamps stand on,
// and the line through the proverb's story,
// painted as one long dry-brush stroke: a slanted press where it starts, like the first stroke of 一, a solid core that
// narrows as the brush dries, and bristles around it that skip more and more, so streaks of paper show through toward
// the end. Each line's stroke is drawn once for its width (and again if that changes) as a mask, --brush, and styles.css
// shows it up to the reading position with a soft front edge. Until it's drawn, or where masks can't be combined, they
// stay plain lines.
(() => {
    const TAU = Math.PI * 2;
    const rand = (a, b) => a + Math.random() * (b - a);
    const f = (n) => n.toFixed(1);
    // Each line, with its stroke's box height and thickness in px, and for a line that isn't straight, how far it sits
    // below center along the way (0 to 1). The story's line dips at each misfortune and rises at each blessing.
    const lines = [
        ['.nav-track > span', 10, 3.2],
        ['.nav-progress > span', 11, 4],
        ['.gallery-progress > span', 11, 4],
        ['.panel-progress > span', 11, 4],
        ['.r-progress > span', 11, 4],
        ['.off-work-line > span', 11, 3.4],
        ['.tale-line > span', 52, 4.6, (u) => 17 * Math.cos(2 * TAU * (u - 0.125))],
    ];

    const stroke = (W, H, T, swing = () => 0) => {
        const y0 = H / 2;
        const N = Math.max(60, Math.round(W / 4));
        const [wave, waves, wavePhase] = [T * 0.12, rand(1.2, 2.4), rand(0, TAU)];
        const [push, pushes, pushPhase] = [0.16, rand(3, 6), rand(0, TAU)];
        // How dry the brush is along the way: drier toward the end, with a few patches where it skipped early
        const patches = Array.from({ length: 2 + Math.floor(W / 500) }, () => [rand(0.12, 0.8), rand(0.03, 0.07)]);
        const dry = (u) => Math.min(1, 0.12 + 0.7 * Math.pow(u, 1.3) + Math.max(0, ...patches.map(([c, w]) => Math.max(0, 1 - Math.abs(u - c) / w) * 0.45)));
        const half = (u) => (T / 2) * (1 + push * Math.sin(TAU * pushes * u + pushPhase)) * (u > 0.97 ? 1 + ((u - 0.97) / 0.03) * 0.25 : 1);
        const x0 = T * 0.6;
        const at = (i) => {
            const u = i / N;
            return [x0 + (W - 1 - x0) * u, y0 + wave * Math.sin(TAU * waves * u + wavePhase) + swing(u), u];
        };
        // The core, solid, narrowing from the stroke's full width to about a third of it
        const top = [];
        const bottom = [];
        for (let i = 0; i <= N; i++) {
            const [x, y, u] = at(i);
            const w = half(u) * (1 - 0.62 * Math.pow(u, 0.8));
            top.push(`${f(x)} ${f(y - w)}`);
            bottom.push(`${f(x)} ${f(y + w)}`);
        }
        let ink = `<path d="M${top.join(' L')} L${bottom.reverse().join(' L')} Z"/>`;
        // The press where it starts: the brush comes down at a slant, then turns to run along
        const cx = f(T * 1.05);
        const cy = f(y0 - T * 0.1);
        ink += `<ellipse cx="${cx}" cy="${cy}" rx="${f(T * 1.15)}" ry="${f(T * 0.62)}" transform="rotate(-28 ${cx} ${cy})"/>`;
        // The bristles across its full width, each skipping where it lifts off the paper, the outer ones most
        for (let k = 0; k < 6; k++) {
            const spread = (k / 5 - 0.5) * 1.65;
            const edge = Math.abs(spread) > 0.6;
            const pts = [];
            for (let i = 0; i <= N; i++) {
                const [x, y, u] = at(i);
                pts.push(`${f(x)} ${f(y + spread * half(u) * 0.78)}`);
            }
            const dash = [];
            for (let x = 0; x < W;) {
                const d = Math.min(1, dry(x / W) * (edge ? 1.35 : 1));
                const on = rand(10, 90) * (1 - d * 0.8) + 2;
                const off = rand(0.6, 1.4) + d * rand(1.5, 7);
                dash.push(f(on), f(off));
                x += on + off;
            }
            ink += `<path d="M${pts.join(' L')}" fill="none" stroke="#000" stroke-width="${f(T * (edge ? 0.2 : 0.26))}" stroke-dasharray="${dash.join(' ')}"/>`;
        }
        return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${ink}</svg>`)}")`;
    };

    const paint = (span, H, T, swing) => {
        const W = span.parentElement.offsetWidth;
        if (!W || W === span._brushW) return; // hidden (the phone's line on a desktop, a closed write-up), or unchanged
        span._brushW = W;
        span.style.setProperty('--brush', stroke(W, H, T, swing));
        span.style.setProperty('--bh', `${H}px`);
        span.style.setProperty('--bt', `${T}px`);
        span.classList.add('brushed');
    };
    const start = () => {
        if (!window.ResizeObserver || !window.CSS || !(CSS.supports('mask-composite', 'intersect') || CSS.supports('-webkit-mask-composite', 'source-in'))) return;
        lines.forEach(([sel, H, T, swing]) => document.querySelectorAll(sel).forEach((span) => {
            new ResizeObserver(() => paint(span, H, T, swing)).observe(span.parentElement);
        }));
    };
    // Once the page's own scripts have run: main.js, which comes after this file, adds each write-up's line. Deferred
    // scripts run while the page already counts as interactive, before DOMContentLoaded, so that's the event to wait for.
    if (document.readyState === 'complete') start();
    else document.addEventListener('DOMContentLoaded', start);
})();

// The landscape behind the first screen (.scape in styles.css): three ranges of peaks, far to near, painted in ink
// wash on canvases and handed to the stylesheet as masks. Each range is a ridge line of sharp, layered noise, shaped
// across the width so the peaks stand behind the portrait and fall to low hills under the text. Under the ridge the
// wash fades downward, streaked the way bristles pull it and speckled like paper; along the ridge runs a brushed line
// that presses harder and lighter and skips where the brush runs dry. The sky follows the visitor's clock: dawn from
// 5, day from 8, dusk from 5 in the evening, night from 8 (adding ?hour=dusk to the address shows one of them).
(() => {
    const scape = document.querySelector('.scape');
    if (!scape || !window.ResizeObserver || !window.CSS || !(CSS.supports('mask-composite', 'intersect') || CSS.supports('-webkit-mask-composite', 'source-in'))) return;
    const root = document.documentElement;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    // The same numbers every visit, so the mountains are always the same mountains
    const rng = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const noise1 = (seed) => {
        const r = rng(seed);
        const v = Array.from({ length: 1024 }, r);
        return (x) => { const i = Math.floor(x); const f = x - i; const t = f * f * (3 - 2 * f); const a = v[i & 1023]; return a + (v[(i + 1) & 1023] - a) * t; };
    };
    const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

    // How tall the range stands across the width (0 at the left edge, 1 at the right)
    const right = (u) => 0.16 + 0.84 * smooth(0.36, 0.7, u) * (1 - 0.3 * smooth(0.88, 1, u));
    // Far to near. foot and amp are parts of the picture's height: where the range's foot is, and how far its tallest
    // peak rises. body is how dark the wash is, edge and edgeA the brushed line's width and strength, dry how often it
    // skips, o how dark the whole range is, k how far it shifts with the pointer.
    const RANGES = [
        { seed: 5, foot: 0.93, amp: 0.86, freq: 2.7, sharp: 2.1, body: 0.5, fall: 1.25, depth: 0.62, edge: 1.4, edgeA: 0.45, dry: 0.3, blur: 1.2, o: 0.5, k: 4, env: right },
        { seed: 19, foot: 0.98, amp: 0.6, freq: 2.3, sharp: 1.9, body: 0.66, fall: 1.3, depth: 0.5, edge: 1.8, edgeA: 0.55, dry: 0.34, blur: 0.5, o: 0.75, k: 9, env: (u) => right(u * 0.9 + 0.1) },
        { seed: 41, foot: 1.03, amp: 0.34, freq: 1.7, sharp: 1.2, body: 0.82, fall: 1.2, depth: 0.34, edge: 2.1, edgeA: 0.6, dry: 0.36, blur: 0, o: 1, k: 16, env: (u) => 0.45 + 0.55 * right(u) },
    ];

    // One range on a canvas W by H, where only how much ink there is at each point matters. On a tall, narrow screen
    // the picture keeps its shape and sits along the bottom (unit) rather than stretching up the screen.
    const paintRange = (W, H, L) => {
        const n = noise1(L.seed);
        const nd = noise1(L.seed + 101);
        const nw = noise1(L.seed + 202);
        const ns = noise1(L.seed + 303);
        const cv = document.createElement('canvas');
        cv.width = W;
        cv.height = H;
        const g = cv.getContext('2d');
        const img = g.createImageData(W, H);
        const unit = Math.min(H, W * 0.52);
        const s = Math.max(0.6, W / 1100);
        for (let x = 0; x < W; x++) {
            const u = x / W;
            let h = 0;
            let amp = 1;
            let f = L.freq;
            let tot = 0;
            for (let k = 0; k < 6; k++) {
                h += amp * Math.pow(1 - Math.abs(2 * n(u * f + k * 31.7) - 1), L.sharp);
                tot += amp;
                amp *= 0.5;
                f *= 2.07;
            }
            const y0 = H - unit * (1 - L.foot + L.amp * (h / tot) * L.env(u));
            const depth = unit * L.depth * (0.65 + 0.7 * n(u * 3.3 + 400));
            const ew = L.edge * s * (0.55 + 1.1 * nw(u * 34));
            const skip = 0.12 + 0.88 * smooth(L.dry - 0.07, L.dry + 0.1, nd(u * 30));
            const streak = 0.84 + 0.24 * ns(x / s * 0.12);
            for (let y = Math.max(0, Math.floor(y0 - ew * 2 - 1)); y < Math.min(H, y0 + depth); y++) {
                const d = y - y0;
                const grain = hash(x, y);
                const wash = d > -1 ? L.body * Math.pow(1 - clamp(d / depth, 0, 1), L.fall) * streak * (0.86 + 0.28 * grain) * clamp(d + 1, 0, 1) : 0;
                const line = L.edgeA * Math.exp(-(d - ew * 0.4) * (d - ew * 0.4) / (2 * ew * ew)) * skip * (0.7 + 0.5 * grain);
                img.data[(y * W + x) * 4 + 3] = clamp(wash + line, 0, 1) * 255;
            }
        }
        g.putImageData(img, 0, 0);
        if (!L.blur) return cv;
        const soft = document.createElement('canvas'); // the far ranges are a little out of focus
        soft.width = W;
        soft.height = H;
        const sg = soft.getContext('2d');
        sg.filter = `blur(${L.blur * s}px)`;
        sg.drawImage(cv, 0, 0);
        return soft;
    };

    const star = rng(77);
    scape.innerHTML = `${['dawn', 'day', 'dusk', 'night'].map((sky) => `<div class="scape-sky" data-sky="${sky}"></div>`).join('')}
        <div class="scape-stars">${Array.from({ length: 16 }, () => `<i style="left:${(4 + star() * 92).toFixed(1)}%;top:${(6 + star() * 38).toFixed(1)}%;animation-delay:${(-star() * 4).toFixed(1)}s"></i>`).join('')}</div>
        <div class="scape-disc"><svg viewBox="0 0 100 100">
            <defs><filter id="scape-rough" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="5" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.03 0.3" numOctaves="2" seed="8" result="s"/><feColorMatrix in="s" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 4.5" result="gaps"/><feComposite in="d" in2="gaps" operator="in"/></filter></defs>
            <circle class="scape-sun" cx="50" cy="50" r="40" filter="url(#scape-rough)"/><path class="scape-moon" filter="url(#scape-rough)" d="M62 10a42 42 0 1 0 28 62A34 34 0 0 1 62 10z"/>
        </svg></div>
        ${RANGES.map((L, i) => `<div class="scape-ridge" style="--i:${i};--o:${L.o};--k:${L.k}"></div>`).join('')}
        <div class="scape-mist"></div>`;
    const ridges = [...scape.querySelectorAll('.scape-ridge')];

    // The sky
    const asked = new URLSearchParams(location.search).get('hour');
    const setHour = () => {
        const now = new Date();
        const h = now.getHours() + now.getMinutes() / 60;
        scape.dataset.hour = ['dawn', 'day', 'dusk', 'night'].includes(asked) ? asked : h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night';
    };
    setHour();
    setInterval(setHour, 5 * 60 * 1000);

    // The ranges, one at a time so the page never waits on all three, and again if the screen's shape changes (but not
    // for the little a phone's toolbar adds and takes away)
    let wasW = 0;
    let wasH = 0;
    let round = 0;
    const paint = () => {
        const w = scape.clientWidth;
        const h = scape.clientHeight;
        if (!w || !h || (Math.abs(w - wasW) < 8 && Math.abs(h - wasH) < 120)) return;
        wasW = w;
        wasH = h;
        const mine = ++round;
        const W = Math.min(1600, Math.round(w * 1.08));
        const H = Math.round(h * W / (w * 1.08));
        const next = (i) => {
            if (mine !== round) return;
            if (i === RANGES.length) {
                scape.classList.add('painted');
                requestAnimationFrame(() => requestAnimationFrame(() => scape.classList.add('in')));
                return;
            }
            paintRange(W, H, RANGES[i]).toBlob((blob) => {
                if (mine !== round || !blob) return;
                const old = ridges[i]._url;
                ridges[i]._url = URL.createObjectURL(blob);
                ridges[i].style.setProperty('--m', `url(${ridges[i]._url})`);
                if (old) setTimeout(() => URL.revokeObjectURL(old), 1000);
                setTimeout(() => next(i + 1), 0);
            });
        };
        next(0);
    };
    let waiting = 0;
    const start = () => {
        paint();
        new ResizeObserver(() => { clearTimeout(waiting); waiting = setTimeout(paint, 250); }).observe(scape);
    };
    if (window.requestIdleCallback) requestIdleCallback(start, { timeout: 1200 });
    else setTimeout(start, 300);

    // With motion on and a mouse, the ranges shift a little with the pointer, the near ones most
    if (window.matchMedia('(pointer: fine)').matches) {
        const hero = scape.closest('.hero');
        let frame = 0;
        let at = null;
        hero.addEventListener('pointermove', (e) => {
            at = e;
            if (frame || !root.classList.contains('motion')) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                const b = scape.getBoundingClientRect();
                scape.style.setProperty('--px', ((at.clientX - b.left) / b.width * 2 - 1).toFixed(3));
                scape.style.setProperty('--py', ((at.clientY - b.top) / b.height * 2 - 1).toFixed(3));
            });
        });
        hero.addEventListener('pointerleave', () => { scape.style.setProperty('--px', 0); scape.style.setProperty('--py', 0); });
    }
})();
