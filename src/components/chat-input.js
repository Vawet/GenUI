class ChatInput extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._disabled = false;
  }

  connectedCallback() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          max-width: 768px;
          margin: 0 auto;
          width: 100%;
        }

        .wrapper {
          display: flex;
          align-items: flex-end;
          gap: 8px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: 10px 14px;
          transition: border-color var(--transition), box-shadow var(--transition);
        }

        .wrapper:focus-within {
          border-color: var(--accent);
          box-shadow: 0 0 0 3px var(--accent-subtle);
        }

        textarea {
          flex: 1;
          background: none;
          border: none;
          outline: none;
          color: var(--text-primary);
          font-family: var(--font-sans);
          font-size: 14px;
          line-height: 1.5;
          resize: none;
          max-height: 160px;
          padding: 2px 0;
        }

        textarea::placeholder {
          color: var(--text-muted);
        }

        textarea:disabled {
          opacity: 0.5;
        }

        .send-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border-radius: var(--radius-md);
          border: none;
          background: var(--accent);
          color: white;
          cursor: pointer;
          flex-shrink: 0;
          transition: background var(--transition), opacity var(--transition), transform var(--transition);
        }

        .send-btn:hover:not(:disabled) {
          background: var(--accent-hover);
          transform: scale(1.05);
        }

        .send-btn:active:not(:disabled) {
          transform: scale(0.95);
        }

        .send-btn:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }

        .send-btn svg {
          width: 18px;
          height: 18px;
        }

        .hint {
          text-align: center;
          font-size: 11px;
          color: var(--text-muted);
          margin-top: 8px;
          user-select: none;
        }
      </style>

      <div class="wrapper">
        <textarea rows="1" placeholder="输入消息..." id="input"></textarea>
        <button class="send-btn" id="send" title="发送">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="22" y1="2" x2="11" y2="13"></line>
            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
          </svg>
        </button>
      </div>
      <div class="hint">Enter 发送 / Shift + Enter 换行</div>
    `;

    this._textarea = this.shadowRoot.getElementById('input');
    this._sendBtn = this.shadowRoot.getElementById('send');

    this._textarea.addEventListener('input', () => this._autoResize());
    this._textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this._send();
      }
    });
    this._sendBtn.addEventListener('click', () => this._send());
  }

  _send() {
    if (this._disabled) return;
    const text = this._textarea.value.trim();
    if (!text) return;

    this.dispatchEvent(new CustomEvent('send', {
      bubbles: true,
      composed: true,
      detail: { text },
    }));

    this._textarea.value = '';
    this._autoResize();
  }

  _autoResize() {
    const ta = this._textarea;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 160) + 'px';
  }

  setDisabled(disabled) {
    this._disabled = disabled;
    this._textarea.disabled = disabled;
    this._sendBtn.disabled = disabled;
  }

  focus() {
    this._textarea?.focus();
  }
}

customElements.define('chat-input', ChatInput);
