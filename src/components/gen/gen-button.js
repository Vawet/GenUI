class GenButton extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._data = {};
  }

  connectedCallback() {
    this._render();
  }

  /** @param {{label?: string, action?: string, variant?: string}} data */
  setData(data) {
    this._data = data;
    if (this.isConnected) this._render();
  }

  _render() {
    const { label = 'Button', variant = 'primary', action = '' } = this._data;

    const styles = {
      primary:   'background:var(--accent);color:#fff;border:none;',
      secondary: 'background:var(--surface);color:var(--text-primary);border:1px solid var(--border);',
      outline:   'background:transparent;color:var(--accent);border:1px solid var(--accent);',
    };

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: inline-block; }

        button {
          ${styles[variant] || styles.primary}
          padding: 8px 20px;
          border-radius: var(--radius-sm);
          font-family: var(--font-sans);
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all var(--transition);
          line-height: 1.4;
        }

        button:hover {
          opacity: 0.85;
          transform: translateY(-1px);
        }

        button:active {
          transform: translateY(0);
        }
      </style>

      <button id="btn">${label}</button>
    `;

    if (action) {
      this.shadowRoot.getElementById('btn').addEventListener('click', () => {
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

customElements.define('gen-button', GenButton);
