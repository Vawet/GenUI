class GenCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._data = {};
  }

  connectedCallback() {
    this._render();
  }

  /** @param {{title?: string, subtitle?: string, content?: string, variant?: string, action?: string}} data */
  setData(data) {
    this._data = data;
    if (this.isConnected) this._render();
  }

  _render() {
    const { title, subtitle, content, variant = 'default', action = '' } = this._data;

    const palette = {
      default: { bg: 'var(--surface)',              border: 'var(--border)',              accent: 'var(--text-primary)' },
      info:    { bg: 'rgba(96,165,250,0.06)',        border: 'rgba(96,165,250,0.2)',       accent: 'var(--info)' },
      success: { bg: 'rgba(52,211,153,0.06)',        border: 'rgba(52,211,153,0.2)',       accent: 'var(--success)' },
      warning: { bg: 'rgba(251,191,36,0.06)',        border: 'rgba(251,191,36,0.2)',       accent: 'var(--warning)' },
      error:   { bg: 'rgba(248,113,113,0.06)',       border: 'rgba(248,113,113,0.2)',      accent: 'var(--error)' },
    };

    const c = palette[variant] || palette.default;
    const clickable = action ? 'clickable' : '';

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }

        .card {
          background: ${c.bg};
          border: 1px solid ${c.border};
          border-radius: var(--radius-md);
          padding: 16px 20px;
          transition: all var(--transition);
        }

        .card:hover { border-color: ${c.accent}; }

        .card.clickable {
          cursor: pointer;
        }

        .card.clickable:hover {
          transform: translateY(-1px);
          box-shadow: var(--shadow-md);
        }

        .card.clickable:active { transform: translateY(0); }

        .title { font-size: 15px; font-weight: 600; color: ${c.accent}; margin-bottom: 2px; }
        .subtitle { font-size: 12px; color: var(--text-muted); margin-bottom: 10px; }
        .body { font-size: 14px; line-height: 1.65; color: var(--text-secondary); }
        .children-slot { margin-top: 12px; display: flex; gap: 8px; flex-wrap: wrap; }
        .children-slot:empty { display: none; }
      </style>

      <div class="card ${clickable}" id="card">
        ${title ? `<div class="title">${title}</div>` : ''}
        ${subtitle ? `<div class="subtitle">${subtitle}</div>` : ''}
        ${content ? `<div class="body">${content}</div>` : ''}
        <div class="children-slot"><slot></slot></div>
      </div>
    `;

    if (action) {
      this.shadowRoot.getElementById('card').addEventListener('click', (e) => {
        const path = e.composedPath();
        if (path.some((el) => el.tagName && ['BUTTON', 'A', 'INPUT', 'SELECT'].includes(el.tagName))) return;
        this.dispatchEvent(
          new CustomEvent('genui-action', {
            bubbles: true,
            composed: true,
            detail: { action },
          }),
        );
      });
    }
  }
}

customElements.define('gen-card', GenCard);
