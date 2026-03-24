class GenTable extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._data = {};
    this._selectedRow = -1;
  }

  connectedCallback() {
    this._initDOM();
    this._bindEvents();
    this._renderBody();
  }

  /** @param {{title?: string, headers?: string[], rows?: string[][], selectable?: boolean, on_select?: string}} data */
  setData(data) {
    this._data = data;
    this._selectedRow = -1;
    if (this.isConnected) {
      this._renderBody();
      this._updateTitle();
    }
  }

  _initDOM() {
    const { title = '', headers = [], selectable = false } = this._data;
    const thHtml = headers.map((h) => `<th>${h}</th>`).join('');

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }

        .wrapper {
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          overflow: hidden;
        }

        .table-title {
          padding: 10px 16px;
          font-size: 13px;
          font-weight: 600;
          color: var(--text-secondary);
          background: var(--bg-tertiary);
          border-bottom: 1px solid var(--border);
        }

        .scroll { overflow-x: auto; }

        table { width: 100%; border-collapse: collapse; font-size: 13px; }

        th {
          text-align: left;
          padding: 10px 16px;
          background: var(--bg-tertiary);
          color: var(--text-secondary);
          font-weight: 600;
          border-bottom: 1px solid var(--border);
          white-space: nowrap;
        }

        td {
          padding: 10px 16px;
          color: var(--text-primary);
          border-bottom: 1px solid var(--border);
        }

        tr:last-child td { border-bottom: none; }
        tr:hover td { background: var(--surface-hover); }
        tr.clickable { cursor: pointer; }

        tr.selected td {
          background: var(--accent-subtle);
          border-bottom-color: rgba(124, 92, 252, 0.12);
        }
      </style>

      <div class="wrapper">
        ${title ? `<div class="table-title" id="ttl">${title}</div>` : ''}
        <div class="scroll">
          <table>
            ${headers.length ? `<thead><tr>${thHtml}</tr></thead>` : ''}
            <tbody id="tb"></tbody>
          </table>
        </div>
      </div>
    `;
  }

  _bindEvents() {
    this.shadowRoot.getElementById('tb').addEventListener('click', (e) => {
      if (!this._data.selectable) return;
      const tr = e.target.closest('tr');
      if (!tr) return;
      const index = parseInt(tr.dataset.i);
      this._selectedRow = index;
      this._renderBody();

      const row = this._data.rows[index];
      this.dispatchEvent(
        new CustomEvent('genui-interaction', {
          bubbles: true,
          composed: true,
          detail: { component: 'gen-table', action: 'select-row', payload: { index, row } },
        }),
      );

      if (this._data.on_select) {
        const action = this._data.on_select
          .replaceAll('{row}', JSON.stringify(row))
          .replaceAll('{index}', String(index));
        this.dispatchEvent(
          new CustomEvent('genui-action', {
            bubbles: true,
            composed: true,
            detail: { action },
          }),
        );
      }
    });
  }

  _renderBody() {
    const { rows = [], selectable = false } = this._data;
    const tb = this.shadowRoot.getElementById('tb');
    if (!tb) return;

    tb.innerHTML = rows
      .map((row, i) => {
        const cls = [
          selectable ? 'clickable' : '',
          this._selectedRow === i ? 'selected' : '',
        ].join(' ');
        return `<tr class="${cls}" data-i="${i}">${row.map((c) => `<td>${c}</td>`).join('')}</tr>`;
      })
      .join('');
  }

  _updateTitle() {
    const el = this.shadowRoot.getElementById('ttl');
    if (el) el.textContent = this._data.title || '';
  }
}

customElements.define('gen-table', GenTable);
