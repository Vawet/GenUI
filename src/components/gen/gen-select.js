class GenSelect extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._data = {};
    this._selected = null;
  }

  connectedCallback() {
    this._render();
  }

  /**
   * @param {{
   *   label?: string,
   *   options: Array<string|{value: string, text: string}>,
   *   multiple?: boolean,
   *   value?: string,
   *   on_select?: string
   * }} data
   */
  setData(data) {
    this._data = data;
    this._selected = data.value || null;
    if (data.multiple) this._selectedSet = new Set();
    if (this.isConnected) this._render();
  }

  _render() {
    const { label = '', options = [], multiple = false } = this._data;

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }

        .wrapper {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 14px 16px;
        }

        .label {
          font-size: 13px;
          font-weight: 500;
          color: var(--text-secondary);
          margin-bottom: 10px;
        }

        .opts { display: flex; flex-wrap: wrap; gap: 8px; }

        .opt {
          padding: 7px 18px;
          border: 1px solid var(--border);
          border-radius: 20px;
          background: var(--bg-primary);
          color: var(--text-primary);
          font-size: 13px;
          font-family: var(--font-sans);
          cursor: pointer;
          transition: all var(--transition);
          user-select: none;
        }

        .opt:hover {
          border-color: var(--accent);
          background: var(--accent-subtle);
        }

        .opt.on {
          border-color: var(--accent);
          background: var(--accent);
          color: white;
        }
      </style>

      <div class="wrapper">
        ${label ? `<div class="label">${label}</div>` : ''}
        <div class="opts" id="opts">
          ${options
            .map((o, i) => {
              const val = typeof o === 'string' ? o : o.value;
              const txt = typeof o === 'string' ? o : o.text;
              const on = multiple
                ? this._selectedSet?.has(val) ? 'on' : ''
                : this._selected === val ? 'on' : '';
              return `<button class="opt ${on}" data-val="${val}">${txt}</button>`;
            })
            .join('')}
        </div>
      </div>
    `;

    this.shadowRoot.getElementById('opts').addEventListener('click', (e) => {
      const btn = e.target.closest('.opt');
      if (!btn) return;
      const val = btn.dataset.val;

      if (multiple) {
        if (this._selectedSet.has(val)) this._selectedSet.delete(val);
        else this._selectedSet.add(val);
        this._render();
        this._onSelect([...this._selectedSet]);
      } else {
        this._selected = val;
        this._render();
        this._onSelect(val);
      }
    });
  }

  _onSelect(value) {
    this.dispatchEvent(
      new CustomEvent('genui-interaction', {
        bubbles: true,
        composed: true,
        detail: { component: 'gen-select', action: 'select', payload: { value } },
      }),
    );

    if (this._data.on_select) {
      const action = this._data.on_select.replaceAll(
        '{value}',
        Array.isArray(value) ? value.join(', ') : value,
      );
      this.dispatchEvent(
        new CustomEvent('genui-action', {
          bubbles: true,
          composed: true,
          detail: { action },
        }),
      );
    }
  }
}

customElements.define('gen-select', GenSelect);
