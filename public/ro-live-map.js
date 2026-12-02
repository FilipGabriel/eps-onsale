(() => {
  if (customElements.get('ro-live-map')) return;
  const LIBS = [
    ['d3', 'https://unpkg.com/d3@7.9.0/dist/d3.min.js', 'sha384-CjloA8y00+1SDAUkjs099PVfnY2KmDC2BZnws9kh8D/lX1s46w6EPhpXdqMfjK6i'],
    ['topojson', 'https://unpkg.com/topojson-client@3.1.0/dist/topojson-client.min.js', 'sha384-Ukv1p/xTma6P4/2bY5KzWBw+ydSpXmhCMtyciIQVDJ1RmOxtCYNMF1uXT9T63H67']
  ];
  const load = ([g, src, sri]) => window[g] ? Promise.resolve() : new Promise((res, rej) => {
    let s = document.querySelector(`script[src="${src}"]`);
    if (!s) { s = document.createElement('script'); s.src = src; s.integrity = sri; s.crossOrigin = 'anonymous'; document.head.appendChild(s); }
    s.addEventListener('load', () => res()); s.addEventListener('error', rej);
  });
  let geo;
  const getGeo = () => geo || (geo = (async () => {
    for (const l of LIBS) await load(l);
    const topo = await (await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json')).json();
    return topojson.feature(topo, topo.objects.countries).features;
  })());
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const MONO = "'JetBrains Mono',ui-monospace,monospace";
  const ST = { live: ['ON-SALE LIVE', '#FF6DB4'], drop: ['DROP CURÂND', '#8FD3FF'], soldout: ['SOLD OUT', '#A9A3BE'], low: ['ULTIMELE BILETE', '#FFB547'], selling: ['ÎN VÂNZARE', '#C9C3DB'] };

  class RoLiveMap extends HTMLElement {
    static get observedAttributes() { return ['data']; }
    connectedCallback() {
      Object.assign(this.style, { display: 'block', position: 'relative', overflow: 'hidden', width: '100%', height: '100%' });
      if (this._started) return;
      this._started = true;
      this.innerHTML = `<div style="position:absolute;inset:0;display:grid;place-items:center;font:500 12px ${MONO};letter-spacing:.16em;color:#8E87A8">SE ÎNCARCĂ HARTA…</div>`;
      getGeo().then(f => { this._feats = f; this.render(); })
        .catch(() => { this.innerHTML = `<div style="position:absolute;inset:0;display:grid;place-items:center;font:500 12px ${MONO};letter-spacing:.16em;color:#8E87A8">HARTA NU S-A PUTUT ÎNCĂRCA</div>`; });
    }
    disconnectedCallback() { clearInterval(this._iv); this._started = false; }
    attributeChangedCallback(n, a, b) { if (this._feats && a !== b) this.render(); }
    render(tries = 0) {
      const W = this.clientWidth, H = this.clientHeight;
      if ((!W || !H) && tries < 30) return requestAnimationFrame(() => this.render(tries + 1));
      clearInterval(this._iv);
      let cs = [];
      try { cs = JSON.parse(this.getAttribute('data') || '[]'); } catch (e) {}
      const w = W || 900, h = H || 640;
      const feats = this._feats, ro = feats.find(f => f.id === '642');
      const proj = d3.geoMercator().fitExtent([[50, 56], [w - 190, h - 64]], ro);
      const path = d3.geoPath(proj);
      const lbl = (lon, lat, t) => { const [x, y] = proj([lon, lat]); return (x > 30 && x < w - 30 && y > 24 && y < h - 24) ? `<text x="${x}" y="${y}" text-anchor="middle" style="font:500 10px ${MONO};letter-spacing:.3em;fill:rgba(244,241,250,.22)">${t}</text>` : ''; };
      const [, yM] = proj([28.62, 44.27]);
      const order = cs.map((c, i) => i).sort((a, b) => cs[b].w - cs[a].w);
      const dots = order.map(i => {
        const c = cs[i], [x, y] = proj([c.lon, c.lat]);
        const r = 3.5 + Math.sqrt(c.w) / 13, left = c.dx < 0, off = Math.max(Math.abs(c.dx), r + 10);
        const lx = left ? x - off : x + off, ly = y + c.dy, anchor = left ? 'end' : 'start';
        const leader = (Math.abs(c.dx) > r + 14 || c.dy) ? `<path d="M${x + (left ? -r : r)},${y} L${lx + (left ? 4 : -4)},${ly - 4}" stroke="rgba(244,241,250,.28)" fill="none"/>` : '';
        const dur = c.live ? 1.6 : 2.8;
        return `<g data-i="${i}" style="cursor:pointer">${leader}
          <circle cx="${x}" cy="${y}" r="${r}" fill="${c.color}"><animate attributeName="r" values="${r};${r * 2.6}" dur="${dur}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".55;0" dur="${dur}s" repeatCount="indefinite"/></circle>
          <circle cx="${x}" cy="${y}" r="${r}" fill="${c.color}" fill-opacity=".3" stroke="${c.color}" stroke-width="1.5"/>
          <circle cx="${x}" cy="${y}" r="${Math.max(2.2, r * .32)}" fill="#fff"/>
          <circle cx="${x}" cy="${y}" r="${r + 10}" fill="transparent"/>
          <text x="${lx}" y="${ly - 3}" text-anchor="${anchor}" style="font:800 13px Archivo,sans-serif;font-stretch:115%;fill:#F4F1FA;letter-spacing:.02em">${(c.label || c.city).toUpperCase()}</text>
          <text data-w="${i}" x="${lx}" y="${ly + 12}" text-anchor="${anchor}" style="font:500 10.5px ${MONO};fill:${c.color};letter-spacing:.06em">${fmt(c.w)} URMĂRESC</text>
        </g>`;
      }).join('');
      this.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block">
        <defs>
          <linearGradient id="rlmFill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#261B5C"/><stop offset="1" stop-color="#130E2E"/></linearGradient>
          <filter id="rlmGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
        </defs>
        <path d="${path(d3.geoGraticule().step([1, 1])())}" fill="none" stroke="rgba(255,255,255,.05)" stroke-dasharray="2 4"/>
        ${feats.filter(f => f.id !== '642').map(f => `<path d="${path(f) || ''}" fill="#110D20" stroke="rgba(255,255,255,.1)"/>`).join('')}
        <path d="${path(ro)}" fill="none" stroke="#FF2D95" stroke-width="10" opacity=".35" filter="url(#rlmGlow)"/>
        <path d="${path(ro)}" fill="url(#rlmFill)" stroke="rgba(255,109,180,.75)" stroke-width="1.3"/>
        ${lbl(28.9, 46.4, 'MOLDOVA')}${lbl(24.6, 48.45, 'UCRAINA')}${lbl(21.0, 47.4, 'UNGARIA')}${lbl(20.9, 44.6, 'SERBIA')}
        <text transform="translate(${w - 26},${yM + 40}) rotate(90)" text-anchor="middle" style="font:500 10px ${MONO};letter-spacing:.4em;fill:rgba(143,211,255,.45)">MAREA NEAGRĂ</text>
        ${dots}
      </svg><div data-tip style="position:absolute;pointer-events:none;opacity:0;transition:opacity .15s;min-width:210px;padding:14px 16px;border-radius:14px;background:rgba(17,13,30,.96);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14),0 20px 50px -10px rgba(0,0,0,.8)"></div>`;
      const tip = this.querySelector('[data-tip]');
      this.querySelectorAll('g[data-i]').forEach(g => {
        const c = cs[+g.dataset.i];
        g.addEventListener('mouseenter', () => {
          const [x, y] = proj([c.lon, c.lat]);
          tip.innerHTML = `<div style="font:800 15px Archivo,sans-serif;font-stretch:115%;color:#F4F1FA">${c.city.toUpperCase()}</div>` +
            c.ev.map(e => `<div style="margin-top:8px;display:flex;justify-content:space-between;gap:16px;font:500 13px Archivo,sans-serif;color:#D6D1E6"><span>${e.n}</span><span style="font:500 10px ${MONO};letter-spacing:.08em;color:${ST[e.s][1]};white-space:nowrap">${ST[e.s][0]}</span></div>`).join('');
          tip.style.left = Math.min(w - 250, x + 18) + 'px';
          tip.style.top = Math.max(12, Math.min(h - 160, y - 24)) + 'px';
          tip.style.opacity = 1;
        });
        g.addEventListener('mouseleave', () => { tip.style.opacity = 0; });
      });
      let k = 0;
      this._iv = setInterval(() => {
        k++;
        cs.forEach((c, i) => { const el = this.querySelector(`[data-w="${i}"]`); if (el) el.textContent = fmt(c.w * (1 + .05 * Math.sin(k / 2.5 + i))) + ' URMĂRESC'; });
      }, 1000);
    }
  }
  customElements.define('ro-live-map', RoLiveMap);
})();
