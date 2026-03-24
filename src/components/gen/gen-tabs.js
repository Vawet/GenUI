class GenTabs extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._data = {};
    this._active = 0;
  }

  connectedCallback() {
    this._render();
  }

  /** @param {{tabs: Array<{label: string, content: string}>}} data */
  setData(data) {
    this._data = data;
    this._active = 0;
    if (this.isConnected) this._render();
  }

  _render() {
    const { tabs = [] } = this._data;
    if (!tabs.length) return;

    const cur = tabs[this._active] || tabs[0];

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }

        .wrap {
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          overflow: hidden;
        }

        .nav {
          display: flex;
          background: var(--bg-tertiary);
          border-bottom: 1px solid var(--border);
          overflow-x: auto;
        }

        .nav::-webkit-scrollbar { height: 0; }

        .tab {
          padding: 10px 22px;
          border: none;
          background: none;
          color: var(--text-muted);
          font-size: 13px;
          font-weight: 500;
          font-family: var(--font-sans);
          cursor: pointer;
          border-bottom: 2px solid transparent;
          transition: all var(--transition);
          white-space: nowrap;
        }

        .tab:hover { color: var(--text-primary); }

        .tab.on {
          color: var(--accent);
          border-bottom-color: var(--accent);
          background: rgba(124, 92, 252, 0.04);
        }

        .panel {
          padding: 16px;
          font-size: 14px;
          line-height: 1.65;
          color: var(--text-primary);
          background: var(--surface);
          white-space: pre-wrap;
        }
      </style>

      <div class="wrap">
        <div class="nav" id="nav">
          ${tabs
            .map(
              (t, i) =>
                `<button class="tab ${i === this._active ? 'on' : ''}" data-i="${i}">${t.label || `Tab ${i + 1}`}</button>`,
            )
            .join('')}
        </div>
        <div class="panel">${cur.content || ''}</div>
      </div>
    `;

    this.shadowRoot.getElementById('nav').addEventListener('click', (e) => {
      const btn = e.target.closest('.tab');
      if (!btn) return;
      this._active = parseInt(btn.dataset.i);
      this._render();
    });
  }
}

customElements.define('gen-tabs', GenTabs);
