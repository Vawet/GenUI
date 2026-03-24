class GenList extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._data = {};
  }

  connectedCallback() {
    this._render();
  }

  /** @param {{title?: string, items?: string[], ordered?: boolean}} data */
  setData(data) {
    this._data = data;
    if (this.isConnected) this._render();
  }

  _render() {
    const { title = '', items = [], ordered = false } = this._data;
    const tag = ordered ? 'ol' : 'ul';
    const liHtml = items.map((item) => `<li>${item}</li>`).join('');

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }

        .wrapper {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 16px 20px;
        }

        .list-title {
          font-size: 14px;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 10px;
        }

        ul, ol {
          padding-left: 20px;
          margin: 0;
        }

        li {
          font-size: 14px;
          line-height: 1.6;
          color: var(--text-secondary);
          margin-bottom: 5px;
          padding-left: 4px;
        }

        li:last-child { margin-bottom: 0; }

        ul li::marker { color: var(--accent); }
        ol li::marker { color: var(--accent); font-weight: 600; }
      </style>

      <div class="wrapper">
        ${title ? `<div class="list-title">${title}</div>` : ''}
        <${tag}>${liHtml}</${tag}>
      </div>
    `;
  }
}

customElements.define('gen-list', GenList);
