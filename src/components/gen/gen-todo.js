class GenTodo extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._data = {};
    this._items = [];
  }

  connectedCallback() {
    this._initDOM();
    this._bindEvents();
    this._renderItems();
  }

  /** @param {{title?: string, items?: Array<string|{text: string, checked?: boolean}>}} data */
  setData(data) {
    this._data = data;
    this._items = (data.items || []).map((item) => {
      if (typeof item === 'string') return { text: item, checked: false };
      return { text: item.text || '', checked: !!item.checked };
    });
    if (this.isConnected) this._renderItems();
  }

  _initDOM() {
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }

        .todo {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          overflow: hidden;
        }

        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          background: var(--bg-tertiary);
          border-bottom: 1px solid var(--border);
        }

        .title { font-size: 14px; font-weight: 600; color: var(--text-primary); }

        .counter {
          font-size: 12px;
          color: var(--text-muted);
          background: var(--bg-primary);
          padding: 2px 10px;
          border-radius: 10px;
        }

        .items { list-style: none; padding: 0; margin: 0; }

        .item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 16px;
          border-bottom: 1px solid var(--border);
          transition: background var(--transition);
        }

        .item:last-child { border-bottom: none; }
        .item:hover { background: var(--surface-hover); }
        .item:hover .del { opacity: 1; }

        .cb {
          width: 20px;
          height: 20px;
          border: 2px solid var(--border-light);
          border-radius: 5px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: all var(--transition);
          background: transparent;
          padding: 0;
          color: transparent;
        }

        .cb.on {
          background: var(--accent);
          border-color: var(--accent);
          color: white;
        }

        .cb svg { width: 12px; height: 12px; }

        .text {
          flex: 1;
          font-size: 14px;
          color: var(--text-primary);
          transition: all var(--transition);
        }

        .text.done {
          text-decoration: line-through;
          color: var(--text-muted);
        }

        .del {
          opacity: 0;
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          padding: 2px 6px;
          font-size: 18px;
          line-height: 1;
          transition: all var(--transition);
          border-radius: 4px;
        }

        .del:hover { color: var(--error); background: rgba(248,113,113,0.1); }

        .add-row {
          display: flex;
          gap: 8px;
          padding: 10px 16px;
          border-top: 1px solid var(--border);
        }

        .add-input {
          flex: 1;
          background: var(--bg-primary);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          padding: 7px 12px;
          color: var(--text-primary);
          font-family: var(--font-sans);
          font-size: 13px;
          outline: none;
          transition: border-color var(--transition);
        }

        .add-input:focus { border-color: var(--accent); }
        .add-input::placeholder { color: var(--text-muted); }

        .add-btn {
          background: var(--accent);
          color: white;
          border: none;
          border-radius: var(--radius-sm);
          padding: 7px 16px;
          font-size: 13px;
          cursor: pointer;
          font-family: var(--font-sans);
          font-weight: 500;
          transition: background var(--transition);
        }

        .add-btn:hover { background: var(--accent-hover); }

        .empty {
          padding: 24px 16px;
          text-align: center;
          color: var(--text-muted);
          font-size: 13px;
        }
      </style>

      <div class="todo">
        <div class="header">
          <span class="title" id="t"></span>
          <span class="counter" id="c"></span>
        </div>
        <ul class="items" id="list"></ul>
        <div class="add-row">
          <input class="add-input" placeholder="添加新项目..." id="inp">
          <button class="add-btn" id="add">添加</button>
        </div>
      </div>
    `;
  }

  _bindEvents() {
    this.shadowRoot.getElementById('list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const i = parseInt(btn.dataset.i);
      if (btn.dataset.act === 'toggle') this._toggle(i);
      if (btn.dataset.act === 'del') this._remove(i);
    });

    this.shadowRoot.getElementById('add').addEventListener('click', () => this._addFromInput());
    this.shadowRoot.getElementById('inp').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this._addFromInput();
    });
  }

  _renderItems() {
    const t = this.shadowRoot.getElementById('t');
    const c = this.shadowRoot.getElementById('c');
    const list = this.shadowRoot.getElementById('list');
    if (!t) return;

    const done = this._items.filter((x) => x.checked).length;
    t.textContent = this._data.title || 'Todo';
    c.textContent = `${done} / ${this._items.length}`;

    if (!this._items.length) {
      list.innerHTML = '<li class="empty">暂无项目</li>';
      return;
    }

    list.innerHTML = this._items
      .map(
        (item, i) => `
      <li class="item">
        <button class="cb ${item.checked ? 'on' : ''}" data-act="toggle" data-i="${i}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </button>
        <span class="text ${item.checked ? 'done' : ''}">${item.text}</span>
        <button class="del" data-act="del" data-i="${i}">&times;</button>
      </li>`,
      )
      .join('');
  }

  _addFromInput() {
    const inp = this.shadowRoot.getElementById('inp');
    const text = inp.value.trim();
    if (!text) return;
    this._items.push({ text, checked: false });
    inp.value = '';
    this._renderItems();
    this._emit('add', { item: text });
  }

  _toggle(i) {
    this._items[i].checked = !this._items[i].checked;
    this._renderItems();
    this._emit('toggle', { item: this._items[i].text, checked: this._items[i].checked });
  }

  _remove(i) {
    const removed = this._items.splice(i, 1)[0];
    this._renderItems();
    this._emit('remove', { item: removed.text });
  }

  _emit(action, payload) {
    this.dispatchEvent(
      new CustomEvent('genui-interaction', {
        bubbles: true,
        composed: true,
        detail: { component: 'gen-todo', action, payload },
      }),
    );
  }
}

customElements.define('gen-todo', GenTodo);
