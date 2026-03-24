class GenCode extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._data = {};
  }

  connectedCallback() {
    this._render();
  }

  /** @param {{language?: string, code?: string, title?: string}} data */
  setData(data) {
    this._data = data;
    if (this.isConnected) this._render();
  }

  _render() {
    const { language = '', code = '', title = '' } = this._data;

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }

        .block {
          background: var(--bg-secondary);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          overflow: hidden;
        }

        .bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 16px;
          background: var(--bg-tertiary);
          border-bottom: 1px solid var(--border);
        }

        .label {
          font-size: 12px;
          color: var(--text-muted);
          font-family: var(--font-mono);
        }

        .title-label {
          font-size: 12px;
          color: var(--text-secondary);
          font-weight: 500;
        }

        .copy {
          font-size: 12px;
          color: var(--text-muted);
          background: none;
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          padding: 2px 10px;
          cursor: pointer;
          font-family: var(--font-sans);
          transition: all var(--transition);
        }

        .copy:hover {
          color: var(--text-primary);
          border-color: var(--border-light);
        }

        pre {
          margin: 0;
          padding: 16px;
          overflow-x: auto;
          font-family: var(--font-mono);
          font-size: 13px;
          line-height: 1.6;
          color: var(--text-primary);
          tab-size: 2;
        }

        pre::-webkit-scrollbar { height: 4px; }
        pre::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }
      </style>

      <div class="block">
        <div class="bar">
          <span class="${title ? 'title-label' : 'label'}">${title || language}</span>
          <button class="copy" id="copy">复制</button>
        </div>
        <pre><code id="code"></code></pre>
      </div>
    `;

    this.shadowRoot.getElementById('code').textContent = code;

    this.shadowRoot.getElementById('copy').addEventListener('click', () => {
      navigator.clipboard.writeText(code).then(() => {
        const btn = this.shadowRoot.getElementById('copy');
        btn.textContent = '已复制';
        setTimeout(() => (btn.textContent = '复制'), 2000);
      });
    });
  }
}

customElements.define('gen-code', GenCode);
