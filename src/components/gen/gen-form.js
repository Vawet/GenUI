class GenForm extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._data = {};
  }

  connectedCallback() {
    this._render();
  }

  /**
   * @param {{
   *   title?: string,
   *   fields: Array<{name: string, type?: string, label?: string, placeholder?: string, options?: string[], required?: boolean, value?: string}>,
   *   submit_label?: string,
   *   submit_action?: string
   * }} data
   */
  setData(data) {
    this._data = data;
    if (this.isConnected) this._render();
  }

  _render() {
    const { title = '', fields = [], submit_label = '提交' } = this._data;

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }

        .form {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          overflow: hidden;
        }

        .form-title {
          padding: 12px 16px;
          font-size: 14px;
          font-weight: 600;
          color: var(--text-primary);
          background: var(--bg-tertiary);
          border-bottom: 1px solid var(--border);
        }

        .body { padding: 16px; display: flex; flex-direction: column; gap: 14px; }

        .field { display: flex; flex-direction: column; gap: 5px; }

        .field-label {
          font-size: 13px;
          font-weight: 500;
          color: var(--text-secondary);
        }

        .req { color: var(--error); margin-left: 2px; }

        input, select, textarea {
          background: var(--bg-primary);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          padding: 8px 12px;
          color: var(--text-primary);
          font-family: var(--font-sans);
          font-size: 13px;
          outline: none;
          transition: border-color var(--transition);
        }

        input:focus, select:focus, textarea:focus { border-color: var(--accent); }
        input::placeholder, textarea::placeholder { color: var(--text-muted); }
        textarea { resize: vertical; min-height: 64px; }
        select { cursor: pointer; }

        .cb-row { flex-direction: row; align-items: center; gap: 8px; }
        .cb-row input[type="checkbox"] { width: 16px; height: 16px; accent-color: var(--accent); }

        .actions {
          padding: 12px 16px;
          border-top: 1px solid var(--border);
          display: flex;
          justify-content: flex-end;
        }

        .submit {
          background: var(--accent);
          color: white;
          border: none;
          border-radius: var(--radius-sm);
          padding: 8px 28px;
          font-family: var(--font-sans);
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all var(--transition);
        }

        .submit:hover { background: var(--accent-hover); }
        .submit:disabled { opacity: 0.45; cursor: not-allowed; }

        .invalid { border-color: var(--error) !important; }
      </style>

      <div class="form">
        ${title ? `<div class="form-title">${title}</div>` : ''}
        <div class="body">
          ${fields.map((f, i) => this._fieldHTML(f, i)).join('')}
        </div>
        <div class="actions">
          <button class="submit" id="sub">${submit_label}</button>
        </div>
      </div>
    `;

    this.shadowRoot.getElementById('sub').addEventListener('click', () => this._submit());
  }

  _fieldHTML(f, i) {
    const { name, type = 'text', label, placeholder = '', options = [], required = false, value = '' } = f;
    const req = required ? '<span class="req">*</span>' : '';
    const id = `f${i}`;

    if (type === 'checkbox') {
      return `<div class="field cb-row">
        <input type="checkbox" id="${id}" data-name="${name}" ${value ? 'checked' : ''}>
        <label class="field-label" for="${id}">${label || name}${req}</label>
      </div>`;
    }

    if (type === 'select') {
      const opts = options
        .map((o) => {
          const v = typeof o === 'string' ? o : o.value;
          const t = typeof o === 'string' ? o : o.text;
          return `<option value="${v}" ${v === value ? 'selected' : ''}>${t}</option>`;
        })
        .join('');
      return `<div class="field">
        <label class="field-label">${label || name}${req}</label>
        <select id="${id}" data-name="${name}"><option value="">请选择...</option>${opts}</select>
      </div>`;
    }

    if (type === 'textarea') {
      return `<div class="field">
        <label class="field-label">${label || name}${req}</label>
        <textarea id="${id}" data-name="${name}" placeholder="${placeholder}" rows="3">${value}</textarea>
      </div>`;
    }

    return `<div class="field">
      <label class="field-label">${label || name}${req}</label>
      <input type="${type}" id="${id}" data-name="${name}" placeholder="${placeholder}" value="${value}">
    </div>`;
  }

  _submit() {
    const fields = this._data.fields || [];
    const formData = {};
    let valid = true;

    fields.forEach((field, i) => {
      const el = this.shadowRoot.getElementById(`f${i}`);
      if (!el) return;
      const val = field.type === 'checkbox' ? el.checked : el.value;
      formData[field.name] = val;

      if (field.required && !val) {
        valid = false;
        el.classList.add('invalid');
      } else {
        el.classList.remove('invalid');
      }
    });

    if (!valid) return;

    this.dispatchEvent(
      new CustomEvent('genui-interaction', {
        bubbles: true,
        composed: true,
        detail: { component: 'gen-form', action: 'submit', payload: formData },
      }),
    );

    if (this._data.submit_action) {
      let action = this._data.submit_action;
      for (const [k, v] of Object.entries(formData)) {
        action = action.replaceAll(`{${k}}`, String(v));
      }
      this.dispatchEvent(
        new CustomEvent('genui-action', {
          bubbles: true,
          composed: true,
          detail: { action },
        }),
      );
    }

    const btn = this.shadowRoot.getElementById('sub');
    btn.disabled = true;
    btn.textContent = '已提交';
  }
}

customElements.define('gen-form', GenForm);
