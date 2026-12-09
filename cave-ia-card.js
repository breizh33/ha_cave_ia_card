/* Cave IA Card — Lovelace Custom Card (HACS) v1.0.0 */
const CARD_VERSION = '1.0.0';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

class CaveIaCardEditor extends HTMLElement {
  constructor() {
    super();
    this._config = {};
    this._rendered = false;
  }

  setConfig(config) {
    this._config = {
      theme: 'dark',
      title: 'Cave à Vin IA',
      show_header_banner: true,
      show_priority_list: true,
      priority_preview_count: 3,
      navigation_path: '/cave-ia',
      ...config,
    };
    if (!this._rendered) {
      this._render();
      this._rendered = true;
    } else {
      this._syncValues();
    }
  }

  set hass(hass) {
    this._hass = hass;
  }

  _emit() {
    this.dispatchEvent(new CustomEvent('config-changed', {
      detail: { config: { ...this._config } },
      bubbles: true,
      composed: true,
    }));
  }

  _render() {
    this.innerHTML = `
      <style>
        .cia-ed { display: grid; gap: 12px; padding: 8px 0; font-family: var(--paper-font-body1_-_font-family, sans-serif); }
        .cia-ed-row { display: flex; flex-direction: column; gap: 4px; }
        .cia-ed-row label { font-size: 12px; font-weight: 600; color: var(--secondary-text-color); }
        .cia-ed-row input, .cia-ed-row select {
          padding: 8px 10px; border-radius: 8px; border: 1px solid var(--divider-color, #444);
          background: var(--card-background-color, #1e1e1e); color: var(--primary-text-color, #fff); font-size: 14px;
        }
        .cia-ed-check { display: flex; align-items: center; gap: 8px; font-size: 13px; cursor: pointer; }
      </style>
      <div class="cia-ed">
        <div class="cia-ed-row">
          <label>Titre de la carte</label>
          <input id="ed-title" type="text" />
        </div>
        <div class="cia-ed-row">
          <label>Thème de fond</label>
          <select id="ed-theme">
            <option value="dark">Fond Noir (Dark)</option>
            <option value="light">Fond Blanc (Light)</option>
            <option value="auto">Automatique (Home Assistant)</option>
          </select>
        </div>
        <div class="cia-ed-row">
          <label>Nombre de vins visibles par défaut (liste repliée)</label>
          <input id="ed-preview" type="number" min="1" max="15" />
        </div>
        <div class="cia-ed-row">
          <label>Chemin de navigation au clic sur la bannière</label>
          <input id="ed-nav" type="text" placeholder="/cave-ia" />
        </div>
        <label class="cia-ed-check">
          <input id="ed-banner" type="checkbox" />
          Afficher la bannière illustrée supérieure
        </label>
        <label class="cia-ed-check">
          <input id="ed-prio" type="checkbox" />
          Afficher la section « À boire en priorité »
        </label>
      </div>
    `;

    this.querySelector('#ed-title').addEventListener('input', (e) => {
      this._config.title = e.target.value;
      this._emit();
    });
    this.querySelector('#ed-theme').addEventListener('change', (e) => {
      this._config.theme = e.target.value;
      this._emit();
    });
    this.querySelector('#ed-preview').addEventListener('change', (e) => {
      this._config.priority_preview_count = Math.max(1, parseInt(e.target.value || '3', 10) || 3);
      this._emit();
    });
    this.querySelector('#ed-nav').addEventListener('input', (e) => {
      this._config.navigation_path = e.target.value;
      this._emit();
    });
    this.querySelector('#ed-banner').addEventListener('change', (e) => {
      this._config.show_header_banner = e.target.checked;
      this._emit();
    });
    this.querySelector('#ed-prio').addEventListener('change', (e) => {
      this._config.show_priority_list = e.target.checked;
      this._emit();
    });

    this._syncValues();
  }

  _syncValues() {
    if (!this.querySelector('#ed-title')) return;
    this.querySelector('#ed-title').value = this._config.title ?? 'Cave à Vin IA';
    this.querySelector('#ed-theme').value = this._config.theme ?? 'dark';
    this.querySelector('#ed-preview').value = this._config.priority_preview_count ?? 3;
    this.querySelector('#ed-nav').value = this._config.navigation_path ?? '/cave-ia';
    this.querySelector('#ed-banner').checked = this._config.show_header_banner !== false;
    this.querySelector('#ed-prio').checked = this._config.show_priority_list !== false;
  }
}

if (!customElements.get('cave-ia-card-editor')) {
  customElements.define('cave-ia-card-editor', CaveIaCardEditor);
}

class CaveIaCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement('cave-ia-card-editor');
  }

  static getStubConfig() {
    return {
      type: 'custom:cave-ia-card',
      title: 'Cave à Vin IA',
      theme: 'dark',
      show_header_banner: true,
      show_priority_list: true,
      priority_preview_count: 3,
      navigation_path: '/cave-ia',
    };
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {
      title: 'Cave à Vin IA',
      theme: 'dark',
      show_header_banner: true,
      show_priority_list: true,
      priority_preview_count: 3,
      navigation_path: '/cave-ia',
    };
    this._expanded = false;
    this._runtimeTheme = null;
    this._lastSig = '';
  }

  setConfig(config) {
    this._config = {
      title: 'Cave à Vin IA',
      theme: 'dark',
      show_header_banner: true,
      show_priority_list: true,
      priority_preview_count: 3,
      navigation_path: '/cave-ia',
      ...config,
    };
    this._runtimeTheme = null;
    this._lastSig = '';
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    const sig = this._computeSig();
    if (sig !== this._lastSig) {
      this._lastSig = sig;
      this._render();
    }
  }

  getCardSize() {
    return this._expanded ? 7 : 5;
  }

  _findEntity(entityId, requiredAttr = null) {
    const states = this._hass && this._hass.states ? this._hass.states : null;
    if (!states) return null;
    const match = (e) => {
      if (!e) return false;
      if (e.state === 'unavailable' && !requiredAttr) return true;
      if (requiredAttr && !(e.attributes && e.attributes[requiredAttr] !== undefined)) return false;
      return true;
    };
    const exact = states[entityId];
    if (match(exact)) return exact;
    const suffix = entityId.replace(/^[^.]+\.cave_ia_/, '');
    for (const [k, e] of Object.entries(states)) {
      if (!k.includes('cave_ia')) continue;
      if (k.endsWith(`_${suffix}`) && match(e)) return e;
    }
    if (requiredAttr) {
      for (const [k, e] of Object.entries(states)) {
        if (!k.includes('cave_ia')) continue;
        if (match(e)) return e;
      }
    }
    return exact || null;
  }

  _resolveTheme() {
    if (this._runtimeTheme === 'dark' || this._runtimeTheme === 'light') {
      return this._runtimeTheme;
    }
    const cfgTheme = String(this._config.theme || 'dark').toLowerCase();
    if (cfgTheme === 'dark' || cfgTheme === 'light') return cfgTheme;
    if (this._hass && this._hass.themes && typeof this._hass.themes.darkMode === 'boolean') {
      return this._hass.themes.darkMode ? 'dark' : 'light';
    }
    const sw = this._findEntity('switch.cave_ia_dark_mode');
    if (sw && sw.state === 'on') return 'dark';
    return 'light';
  }

  _computeSig() {
    if (!this._hass || !this._hass.states) return 'no-hass';
    const keys = [
      'sensor.cave_ia_cellar_overview',
      'sensor.cave_ia_stock_status',
      'sensor.cave_ia_total_bottles',
      'sensor.cave_ia_cellar_value',
      'sensor.cave_ia_filtered_wines',
      'sensor.cave_ia_ai_sommelier',
      'switch.cave_ia_dark_mode',
    ];
    return [
      this._resolveTheme(),
      this._expanded ? '1' : '0',
      ...keys.map((id) => {
        const e = this._findEntity(id);
        if (!e) return `${id}:-`;
        const a = e.attributes || {};
        return `${id}:${e.last_updated}|${e.state}|${a.non_rangees ?? ''}|${a.nb_references ?? ''}|${Array.isArray(a.prioritaires) ? a.prioritaires.length : ''}`;
      }),
    ].join(';');
  }

  _extractData() {
    const bottleEnt = this._findEntity('sensor.cave_ia_total_bottles');
    const stockEnt = this._findEntity('sensor.cave_ia_stock_status');
    const valEnt = this._findEntity('sensor.cave_ia_cellar_value');
    const supEnt = this._findEntity('sensor.cave_ia_cellar_overview', 'nb_references')
      || this._findEntity('sensor.cave_ia_stock_status', 'nb_references');
    const catEnt = this._findEntity('sensor.cave_ia_filtered_wines', 'vins');
    const somEnt = this._findEntity('sensor.cave_ia_ai_sommelier');

    const supAttrs = (supEnt && supEnt.attributes) || {};
    const stockAttrs = (stockEnt && stockEnt.attributes) || {};
    const somAttrs = (somEnt && somEnt.attributes) || {};
    const vinsList = (catEnt && catEnt.attributes && catEnt.attributes.vins) || [];

    const [statePlanRaw, stateInvRaw] = String((stockEnt && stockEnt.state) || '0/0').split('/');
    const parsedPlan = !Number.isNaN(Number(statePlanRaw)) ? Number(statePlanRaw) : null;
    const parsedInv = !Number.isNaN(Number(stateInvRaw)) ? Number(stateInvRaw) : null;

    const totalInv = Number(
      stockAttrs.total_inv
      ?? supAttrs.total_inv
      ?? parsedInv
      ?? (bottleEnt && !Number.isNaN(Number(bottleEnt.state)) ? Number(bottleEnt.state) : 0)
    ) || 0;

    const totalPlan = Number(
      stockAttrs.total_plan
      ?? supAttrs.total_plan
      ?? parsedPlan
      ?? 0
    ) || 0;

    const nbRefs = Number(
      stockAttrs.nb_references
      ?? supAttrs.nb_references
      ?? vinsList.length
    ) || 0;

    const nonRangees = totalInv > 0
      ? Math.max(0, totalInv - totalPlan)
      : Number(stockAttrs.non_rangees ?? supAttrs.non_rangees ?? 0);

    const rawVal = (valEnt && valEnt.state && valEnt.state !== 'unknown' && valEnt.state !== 'unavailable')
      ? valEnt.state
      : (supAttrs.total_valeur ?? '0');
    const numericVal = Number(rawVal);
    const totalValFormatted = !Number.isNaN(numericVal)
      ? `${Math.round(numericVal)} €`
      : `${rawVal} €`;

    let prio = [];
    if (Array.isArray(supAttrs.prioritaires) && supAttrs.prioritaires.length) {
      prio = supAttrs.prioritaires;
    } else if (Array.isArray(supAttrs.boire_en_priorite) && supAttrs.boire_en_priorite.length) {
      prio = supAttrs.boire_en_priorite;
    } else if (Array.isArray(somAttrs.prioritaires) && somAttrs.prioritaires.length) {
      prio = somAttrs.prioritaires;
    } else if (Array.isArray(vinsList) && vinsList.length) {
      const curYear = new Date().getFullYear();
      prio = vinsList
        .filter((w) => {
          const ap = parseInt(String(w.apogee || '').replace(/\D/g, '').slice(0, 4), 10);
          return !Number.isNaN(ap) && ap <= curYear + 1 && Number(w.nombre_bouteilles || 0) > 0;
        })
        .map((w) => ({
          nom: w.nom,
          annee: w.annee,
          couleur: w.couleur,
          emplacement: Array.isArray(w.emplacements) && w.emplacements.length ? w.emplacements[0] : 'Non rangée',
          urgence: 'À boire',
        }));
    }

    return {
      totalInv,
      totalPlan,
      nbRefs,
      nonRangees,
      totalValFormatted,
      prio,
    };
  }

  _colorDot(couleur) {
    const c = String(couleur || '').toLowerCase();
    if (c.includes('rouge')) return '#ef4444';
    if (c.includes('blanc')) return '#eab308';
    if (c.includes('ros')) return '#f472b6';
    if (c.includes('effervescent') || c.includes('champagne')) return '#38bdf8';
    return '#a855f7';
  }

  _navigate() {
    const path = this._config.navigation_path || '/cave-ia';
    if (!path) return;
    window.history.pushState(null, '', path);
    window.dispatchEvent(new Event('location-changed'));
  }

  _render() {
    if (!this.shadowRoot) return;
    const theme = this._resolveTheme();
    const isDark = theme === 'dark';
    const data = this._extractData();
    const previewCount = Math.max(1, Number(this._config.priority_preview_count || 3));
    const visiblePrio = this._expanded ? data.prio : data.prio.slice(0, previewCount);
    const hasMore = data.prio.length > previewCount;
    const title = this._config.title || 'Cave à Vin IA';

    const bannerSvg = `
      <svg class="banner-art" viewBox="0 0 280 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="shieldGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.95"/>
            <stop offset="100%" stop-color="#b45309" stop-opacity="0.85"/>
          </linearGradient>
          <linearGradient id="wineGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ef4444" stop-opacity="0.9"/>
            <stop offset="100%" stop-color="#7f1d1d" stop-opacity="0.95"/>
          </linearGradient>
        </defs>
        <!-- Grille technique style blueprint -->
        <g stroke="${isDark ? 'rgba(148,163,184,0.14)' : 'rgba(100,116,139,0.18)'}" stroke-width="1">
          <line x1="20" y1="0" x2="20" y2="120"/><line x1="60" y1="0" x2="60" y2="120"/>
          <line x1="100" y1="0" x2="100" y2="120"/><line x1="140" y1="0" x2="140" y2="120"/>
          <line x1="180" y1="0" x2="180" y2="120"/><line x1="220" y1="0" x2="220" y2="120"/>
          <line x1="260" y1="0" x2="260" y2="120"/>
          <line x1="0" y1="25" x2="280" y2="25"/><line x1="0" y1="55" x2="280" y2="55"/>
          <line x1="0" y1="85" x2="280" y2="85"/><line x1="0" y1="112" x2="280" y2="112"/>
        </g>
        <!-- Pastilles flottantes -->
        <circle cx="95" cy="34" r="11" fill="${isDark ? 'rgba(30,41,59,0.85)' : 'rgba(255,255,255,0.9)'}" stroke="rgba(245,158,11,0.45)"/>
        <text x="95" y="38" text-anchor="middle" font-size="11">🍇</text>
        <circle cx="142" cy="72" r="11" fill="${isDark ? 'rgba(30,41,59,0.85)' : 'rgba(255,255,255,0.9)'}" stroke="rgba(239,68,68,0.45)"/>
        <text x="142" y="76" text-anchor="middle" font-size="11">🌡️</text>
        <circle cx="168" cy="24" r="10" fill="${isDark ? 'rgba(30,41,59,0.85)' : 'rgba(255,255,255,0.9)'}" stroke="rgba(56,189,248,0.45)"/>
        <text x="168" y="28" text-anchor="middle" font-size="10">✨</text>
        <!-- Bouteille stylisée -->
        <g transform="translate(56, 12) rotate(-18)">
          <rect x="6" y="0" width="6" height="14" rx="2" fill="#d97706"/>
          <rect x="4" y="13" width="10" height="8" rx="2" fill="#78350f"/>
          <path d="M1 24 C1 20, 17 20, 17 24 L17 54 C17 57, 1 57, 1 54 Z" fill="url(#wineGlow)" stroke="rgba(255,255,255,0.35)" stroke-width="1"/>
          <rect x="3" y="31" width="12" height="13" rx="1.5" fill="#fef3c7" opacity="0.9"/>
        </g>
        <!-- Écusson / Verre à vin droit -->
        <g transform="translate(204, 14)">
          <path d="M30 2 L56 12 V42 C56 64 43 79 30 86 C17 79 4 64 4 42 V12 Z"
                fill="${isDark ? 'rgba(127,29,29,0.42)' : 'rgba(254,226,226,0.85)'}"
                stroke="url(#shieldGrad)" stroke-width="2.5"/>
          <path d="M21 24 H39 L37 40 C36.5 45 33.5 48 30 48 C26.5 48 23.5 45 23 40 Z" fill="#ef4444"/>
          <line x1="30" y1="48" x2="30" y2="63" stroke="#fbbf24" stroke-width="2.4" stroke-linecap="round"/>
          <line x1="22" y1="63" x2="38" y2="63" stroke="#fbbf24" stroke-width="2.4" stroke-linecap="round"/>
        </g>
      </svg>
    `;

    const prioTilesHtml = !data.prio.length
      ? `<div class="empty-prio">Aucune bouteille urgente détectée selon les fenêtres d'apogée.</div>`
      : visiblePrio.map((item) => {
          const dotColor = this._colorDot(item.couleur);
          const nom = esc(item.nom || 'Vin sans nom');
          const annee = esc(item.annee || '-');
          const caseStr = esc(item.emplacement || 'Non rangée');
          const urgence = esc(item.urgence || 'Prioritaire');
          return `
            <div class="sub-tile" title="${nom} (${annee}) • Case : ${caseStr}">
              <div class="sub-tile-icon" style="color:${dotColor}; background:${dotColor}20;">🍷</div>
              <div class="sub-tile-body">
                <div class="sub-tile-title">${nom} <span class="sub-year">(${annee})</span></div>
                <div class="sub-tile-sub">Case : ${caseStr} • <span class="sub-urg">${urgence}</span></div>
              </div>
            </div>
          `;
        }).join('');

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: var(--ha-card-header-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
        }
        .card {
          --bg-card: ${isDark ? '#1c1d1f' : '#ffffff'};
          --bg-tile: ${isDark ? '#26272b' : '#f4f5f7'};
          --bg-tile-hover: ${isDark ? '#2f3136' : '#eaedf1'};
          --banner-bg: ${isDark
            ? 'linear-gradient(125deg, #1b2234 0%, #241926 55%, #172338 100%)'
            : 'linear-gradient(125deg, #eef2ff 0%, #fdf2f8 55%, #eff6ff 100%)'};
          --border-card: ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.10)'};
          --text-main: ${isDark ? '#f3f4f6' : '#111827'};
          --text-muted: ${isDark ? '#9ca3af' : '#6b7280'};
          --pill-bg: ${isDark ? 'rgba(245, 158, 11, 0.16)' : 'rgba(245, 158, 11, 0.14)'};
          --pill-text: ${isDark ? '#fbbf24' : '#b45309'};
          --prio-pill-bg: ${isDark ? 'rgba(239, 68, 68, 0.18)' : 'rgba(239, 68, 68, 0.12)'};
          --prio-pill-text: ${isDark ? '#f87171' : '#dc2626'};

          background: var(--bg-card);
          color: var(--text-main);
          border: 1px solid var(--border-card);
          border-radius: var(--ha-card-border-radius, 18px);
          overflow: hidden;
          box-shadow: ${isDark ? '0 8px 24px rgba(0,0,0,0.35)' : '0 6px 20px rgba(15,23,42,0.07)'};
          transition: background 0.2s ease, color 0.2s ease;
        }
        .banner {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 18px 18px 16px 18px;
          background: var(--banner-bg);
          border-bottom: 1px solid var(--border-card);
          cursor: pointer;
          overflow: hidden;
          min-height: 76px;
        }
        .banner-left {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
        }
        .banner-badge {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
          flex-shrink: 0;
          background: ${isDark ? 'rgba(239, 68, 68, 0.16)' : 'rgba(239, 68, 68, 0.12)'};
          border: 1px solid ${isDark ? 'rgba(248, 113, 113, 0.32)' : 'rgba(220, 38, 38, 0.24)'};
        }
        .banner-title-row {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .banner-title {
          font-size: 18px;
          font-weight: 700;
          letter-spacing: -0.01em;
          color: var(--text-main);
        }
        .status-pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 2px 9px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 600;
          background: ${isDark ? 'rgba(34, 197, 94, 0.16)' : 'rgba(22, 163, 74, 0.12)'};
          color: ${isDark ? '#4ade80' : '#15803d'};
        }
        .status-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: currentColor;
        }
        .banner-sub {
          margin-top: 4px;
          font-size: 13px;
          color: var(--text-muted);
        }
        .banner-art {
          position: absolute;
          right: 0;
          top: 0;
          height: 100%;
          width: 260px;
          pointer-events: none;
          z-index: 1;
          opacity: 0.95;
        }
        .theme-btn {
          position: relative;
          z-index: 3;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          border: 1px solid var(--border-card);
          background: ${isDark ? 'rgba(24, 24, 27, 0.72)' : 'rgba(255, 255, 255, 0.85)'};
          color: var(--text-main);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          font-size: 14px;
          flex-shrink: 0;
        }
        .theme-btn:hover {
          transform: scale(1.06);
        }
        .body {
          padding: 14px 16px 16px 16px;
        }
        .kpi-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
        }
        .kpi-tile {
          background: var(--bg-tile);
          border: 1px solid var(--border-card);
          border-radius: 14px;
          padding: 12px 10px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          cursor: pointer;
          transition: background 0.15s ease, transform 0.15s ease;
        }
        .kpi-tile:hover {
          background: var(--bg-tile-hover);
          transform: translateY(-1px);
        }
        .kpi-icon {
          font-size: 20px;
          line-height: 1;
          margin-bottom: 6px;
        }
        .kpi-val {
          font-size: 20px;
          font-weight: 800;
          line-height: 1.15;
          color: var(--text-main);
          font-variant-numeric: tabular-nums;
        }
        .kpi-lbl {
          margin-top: 3px;
          font-size: 12px;
          font-weight: 500;
          color: var(--text-muted);
        }
        .prio-section {
          margin-top: 14px;
        }
        .prio-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 6px 4px;
          cursor: pointer;
          user-select: none;
        }
        .prio-header-left {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: var(--text-muted);
        }
        .prio-count-pill {
          padding: 2px 8px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 700;
          text-transform: none;
          letter-spacing: 0;
          background: var(--prio-pill-bg);
          color: var(--prio-pill-text);
        }
        .prio-chevron {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 12px;
          color: var(--text-muted);
        }
        .prio-chevron svg {
          width: 18px;
          height: 18px;
          transition: transform 0.2s ease;
          transform: rotate(${this._expanded ? '180deg' : '0deg'});
        }
        .prio-grid {
          margin-top: 8px;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }
        .sub-tile {
          background: var(--bg-tile);
          border: 1px solid var(--border-card);
          border-radius: 12px;
          padding: 9px 10px;
          display: flex;
          align-items: center;
          gap: 9px;
          min-width: 0;
        }
        .sub-tile-icon {
          width: 30px;
          height: 30px;
          border-radius: 9px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 15px;
          flex-shrink: 0;
        }
        .sub-tile-body {
          min-width: 0;
          flex: 1;
        }
        .sub-tile-title {
          font-size: 12.5px;
          font-weight: 700;
          color: var(--text-main);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .sub-year {
          font-weight: 600;
          color: var(--text-muted);
        }
        .sub-tile-sub {
          margin-top: 2px;
          font-size: 11px;
          color: var(--text-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .sub-urg {
          color: var(--pill-text);
          font-weight: 600;
        }
        .empty-prio {
          grid-column: 1 / -1;
          background: var(--bg-tile);
          border-radius: 12px;
          padding: 12px;
          text-align: center;
          font-size: 12px;
          color: var(--text-muted);
        }
        @media (max-width: 620px) {
          .prio-grid {
            grid-template-columns: 1fr;
          }
          .kpi-val {
            font-size: 18px;
          }
          .banner-art {
            width: 180px;
            opacity: 0.65;
          }
        }
      </style>

      <ha-card class="card">
        ${this._config.show_header_banner !== false ? `
          <div class="banner" id="banner-nav">
            <div class="banner-left">
              <div class="banner-badge">🍷</div>
              <div>
                <div class="banner-title-row">
                  <span class="banner-title">${esc(title)}</span>
                  <span class="status-pill"><span class="status-dot"></span>${data.totalPlan}/${data.totalInv} rangées</span>
                </div>
                <div class="banner-sub">${data.totalInv} bouteilles en stock • ${data.nbRefs} références</div>
              </div>
            </div>
            ${bannerSvg}
            <button class="theme-btn" id="btn-theme" title="Basculer fond Noir / Blanc">
              ${isDark ? '☀️' : '🌙'}
            </button>
          </div>
        ` : ''}

        <div class="body">
          <div class="kpi-grid" id="kpi-nav">
            <div class="kpi-tile">
              <div class="kpi-icon">📦</div>
              <div class="kpi-val">${data.nonRangees}</div>
              <div class="kpi-lbl">à ranger</div>
            </div>
            <div class="kpi-tile">
              <div class="kpi-icon">🏷️</div>
              <div class="kpi-val">${data.nbRefs}</div>
              <div class="kpi-lbl">références</div>
            </div>
            <div class="kpi-tile">
              <div class="kpi-icon">💶</div>
              <div class="kpi-val">${esc(data.totalValFormatted)}</div>
              <div class="kpi-lbl">valeur estimée</div>
            </div>
          </div>

          ${this._config.show_priority_list !== false ? `
            <div class="prio-section">
              <div class="prio-header" id="prio-toggle">
                <div class="prio-header-left">
                  <span>⏳ À BOIRE EN PRIORITÉ</span>
                  <span class="prio-count-pill">${data.prio.length} prioritaire${data.prio.length > 1 ? 's' : ''}</span>
                </div>
                <div class="prio-chevron">
                  ${hasMore ? `<span>${this._expanded ? 'Réduire' : `Voir tout (${data.prio.length})`}</span>` : ''}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </div>
              </div>
              <div class="prio-grid">
                ${prioTilesHtml}
              </div>
            </div>
          ` : ''}
        </div>
      </ha-card>
    `;

    const bannerEl = this.shadowRoot.querySelector('#banner-nav');
    if (bannerEl) {
      bannerEl.addEventListener('click', (ev) => {
        if (ev.target && ev.target.closest('#btn-theme')) return;
        this._navigate();
      });
    }

    const themeBtn = this.shadowRoot.querySelector('#btn-theme');
    if (themeBtn) {
      themeBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this._runtimeTheme = isDark ? 'light' : 'dark';
        this._lastSig = '';
        this._render();
      });
    }

    const kpiNav = this.shadowRoot.querySelector('#kpi-nav');
    if (kpiNav) {
      kpiNav.addEventListener('click', () => this._navigate());
    }

    const prioToggle = this.shadowRoot.querySelector('#prio-toggle');
    if (prioToggle) {
      prioToggle.addEventListener('click', () => {
        this._expanded = !this._expanded;
        this._lastSig = '';
        this._render();
      });
    }
  }
}

if (!customElements.get('cave-ia-card')) {
  customElements.define('cave-ia-card', CaveIaCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'cave-ia-card')) {
  window.customCards.push({
    type: 'cave-ia-card',
    name: 'Cave IA Card',
    description: 'Carte synthétique Cave à Vin IA (à ranger, références, valeur estimée et vins à boire en priorité).',
    preview: true,
  });
}

console.info(`%c CAVE-IA-CARD %c v${CARD_VERSION} `, 'background:#7f1d1d;color:#fff;font-weight:bold;', 'background:#1e293b;color:#fbbf24;');
