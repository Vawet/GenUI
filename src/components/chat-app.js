import { streamChat } from '../core/api.js';
import { SYSTEM_PROMPT } from '../core/prompt.js';

class ChatApp extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._messages = [];
    this._interactions = [];
    this._streaming = false;
    this._autoScroll = true;
  }

  connectedCallback() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: flex;
          flex-direction: column;
          height: 100vh;
          width: 100vw;
          background: var(--bg-primary);
        }

        .header {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 14px 24px;
          border-bottom: 1px solid var(--border);
          background: var(--bg-secondary);
          flex-shrink: 0;
        }

        .header h1 {
          font-size: 18px;
          font-weight: 700;
          color: var(--text-primary);
          letter-spacing: -0.5px;
        }

        .header h1 span {
          background: linear-gradient(135deg, var(--accent), #a855f7);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .messages {
          flex: 1;
          overflow-y: auto;
          padding: 24px 0;
        }

        .messages::-webkit-scrollbar { width: 6px; }
        .messages::-webkit-scrollbar-track { background: transparent; }
        .messages::-webkit-scrollbar-thumb {
          background: var(--border);
          border-radius: 3px;
        }

        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          gap: 16px;
          user-select: none;
        }

        .empty-logo {
          font-size: 56px;
          font-weight: 700;
          letter-spacing: -2px;
          background: linear-gradient(135deg, var(--accent), #a855f7);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          opacity: 0.5;
        }

        .empty-hint {
          font-size: 14px;
          color: var(--text-muted);
        }

        .input-area {
          padding: 0 24px 24px;
          flex-shrink: 0;
        }
      </style>

      <div class="header">
        <h1><span>Gen</span>UI</h1>
      </div>

      <div class="messages" id="messages">
        <div class="empty-state">
          <div class="empty-logo">GenUI</div>
          <div class="empty-hint">发送消息，开始对话</div>
        </div>
      </div>

      <div class="input-area">
        <chat-input></chat-input>
      </div>
    `;

    this._messagesEl = this.shadowRoot.getElementById('messages');
    this._inputEl = this.shadowRoot.querySelector('chat-input');

    this._inputEl.addEventListener('send', (e) => {
      this._handleSend(e.detail.text);
    });

    this._messagesEl.addEventListener('scroll', () => {
      const el = this._messagesEl;
      this._autoScroll = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
    });

    this.addEventListener('genui-action', (e) => {
      const action = e.detail?.action;
      if (action && !this._streaming) {
        this._handleSend(action);
      }
    });

    this.addEventListener('genui-interaction', (e) => {
      this._interactions.push({
        time: new Date().toLocaleString('zh-CN'),
        ...e.detail,
      });
    });
  }

  async _handleSend(text) {
    if (!text.trim() || this._streaming) return;

    const emptyState = this._messagesEl.querySelector('.empty-state');
    if (emptyState) emptyState.remove();

    this._messages.push({ role: 'user', content: text });
    this._addMessage('user', text);

    const assistantEl = this._addMessage('assistant', '');
    assistantEl.setStreaming(true);

    this._streaming = true;
    this._inputEl.setDisabled(true);

    try {
      const apiMessages = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...this._messages,
      ];

      if (this._interactions.length > 0) {
        const log = this._interactions
          .slice(-20)
          .map((i) => `[${i.time}] ${i.component}.${i.action}: ${JSON.stringify(i.payload)}`)
          .join('\n');
        apiMessages.splice(1, 0, {
          role: 'system',
          content: `[用户与组件的交互记录]\n${log}`,
        });
      }

      let fullText = '';
      for await (const chunk of streamChat(apiMessages)) {
        fullText += chunk;
        assistantEl.appendChunk(chunk);
        this._scrollIfNeeded();
      }

      assistantEl.finalize();
      this._messages.push({ role: 'assistant', content: fullText });
    } catch (err) {
      assistantEl.setError(err.message);
    } finally {
      this._streaming = false;
      this._inputEl.setDisabled(false);
      this._inputEl.focus();
      this._scrollIfNeeded();
    }
  }

  _addMessage(role, content) {
    const el = document.createElement('chat-message');
    el.setAttribute('role', role);
    if (content) el.setContent(content);
    this._messagesEl.appendChild(el);
    this._scrollIfNeeded();
    return el;
  }

  _scrollIfNeeded() {
    if (!this._autoScroll) return;
    requestAnimationFrame(() => {
      this._messagesEl.scrollTop = this._messagesEl.scrollHeight;
    });
  }
}

customElements.define('chat-app', ChatApp);
