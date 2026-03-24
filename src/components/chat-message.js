import { marked } from 'marked';
import { parseSegments } from '../core/parser.js';
import { renderGenUI } from '../core/renderer.js';

marked.use({ breaks: true, gfm: true });

class ChatMessage extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._rawText = '';
    this._sectionEls = [];
    this._sectionTypes = [];
    this._streaming = false;
    this._renderPending = false;
  }

  connectedCallback() {
    const role = this.getAttribute('role') || 'user';

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          padding: 0 24px;
          animation: fadeIn 250ms ease;
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .message {
          max-width: 768px;
          margin: 0 auto;
          display: flex;
          gap: 14px;
          padding: 14px 0;
        }

        .avatar {
          width: 30px;
          height: 30px;
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: 700;
          flex-shrink: 0;
          margin-top: 2px;
        }

        .avatar.user {
          background: var(--accent-subtle);
          color: var(--accent);
        }

        .avatar.assistant {
          background: linear-gradient(135deg, var(--accent), #a855f7);
          color: white;
        }

        .body {
          flex: 1;
          min-width: 0;
        }

        .role-label {
          font-size: 12px;
          font-weight: 600;
          color: var(--text-muted);
          margin-bottom: 6px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .content {
          font-size: 14px;
          line-height: 1.7;
          color: var(--text-primary);
          overflow-wrap: break-word;
        }

        /* --- Markdown --- */
        .md :first-child { margin-top: 0; }
        .md p { margin: 8px 0; }
        .md h1, .md h2, .md h3 { margin: 16px 0 8px; font-weight: 600; line-height: 1.3; }
        .md h1 { font-size: 20px; }
        .md h2 { font-size: 17px; }
        .md h3 { font-size: 15px; }
        .md strong { font-weight: 600; }
        .md em { font-style: italic; }
        .md code {
          background: var(--bg-tertiary);
          padding: 2px 6px;
          border-radius: 4px;
          font-family: var(--font-mono);
          font-size: 13px;
        }
        .md pre {
          background: var(--bg-secondary);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 16px;
          overflow-x: auto;
          margin: 12px 0;
        }
        .md pre code {
          background: none;
          padding: 0;
          font-size: 13px;
          line-height: 1.6;
        }
        .md ul, .md ol { padding-left: 24px; margin: 8px 0; }
        .md li { margin: 4px 0; }
        .md blockquote {
          border-left: 3px solid var(--accent);
          padding-left: 16px;
          margin: 12px 0;
          color: var(--text-secondary);
        }
        .md a { color: var(--accent); text-decoration: none; }
        .md a:hover { text-decoration: underline; }
        .md hr { border: none; border-top: 1px solid var(--border); margin: 16px 0; }
        .md table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px; }
        .md th, .md td { padding: 8px 12px; border: 1px solid var(--border); text-align: left; }
        .md th { background: var(--bg-tertiary); font-weight: 600; }

        /* --- GenUI section --- */
        .genui-section { margin: 12px 0; }

        .genui-loading {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 16px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          color: var(--text-secondary);
          font-size: 13px;
          margin: 12px 0;
        }

        .spinner {
          width: 14px;
          height: 14px;
          border: 2px solid var(--border);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        @keyframes spin { to { transform: rotate(360deg); } }

        /* --- Streaming cursor --- */
        .streaming::after {
          content: '';
          display: inline-block;
          width: 2px;
          height: 14px;
          background: var(--accent);
          margin-left: 2px;
          vertical-align: text-bottom;
          animation: blink 1s step-end infinite;
        }

        @keyframes blink { 50% { opacity: 0; } }

        /* --- Thinking dots --- */
        .thinking {
          display: flex;
          gap: 5px;
          padding: 6px 0;
        }

        .thinking span {
          width: 6px;
          height: 6px;
          background: var(--text-muted);
          border-radius: 50%;
          animation: bounce 1.4s ease-in-out infinite;
        }

        .thinking span:nth-child(2) { animation-delay: 0.16s; }
        .thinking span:nth-child(3) { animation-delay: 0.32s; }

        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-8px); }
        }

        /* --- Error --- */
        .error-box {
          padding: 12px 16px;
          background: rgba(248, 113, 113, 0.08);
          border: 1px solid rgba(248, 113, 113, 0.2);
          border-radius: var(--radius-md);
          color: var(--error);
          font-size: 13px;
        }
      </style>

      <div class="message">
        <div class="avatar ${role}">${role === 'user' ? 'U' : 'AI'}</div>
        <div class="body">
          <div class="role-label">${role === 'user' ? 'You' : 'GenUI'}</div>
          <div class="content" id="content"></div>
        </div>
      </div>
    `;

    this._contentEl = this.shadowRoot.getElementById('content');
  }

  /** @param {string} text */
  setContent(text) {
    this._rawText = text;
    this._doRender();
  }

  /** @param {boolean} streaming */
  setStreaming(streaming) {
    this._streaming = streaming;
    if (streaming && this._contentEl) {
      this._contentEl.innerHTML =
        '<div class="thinking"><span></span><span></span><span></span></div>';
    }
  }

  /** @param {string} chunk */
  appendChunk(chunk) {
    this._rawText += chunk;
    this._scheduleRender();
  }

  finalize() {
    this._streaming = false;
    this._sectionEls = [];
    this._sectionTypes = [];
    if (this._contentEl) this._contentEl.innerHTML = '';
    this._doRender();
  }

  /** @param {string} msg */
  setError(msg) {
    this._streaming = false;
    if (this._contentEl) {
      this._contentEl.innerHTML = `<div class="error-box">${msg}</div>`;
    }
  }

  _scheduleRender() {
    if (this._renderPending) return;
    this._renderPending = true;
    requestAnimationFrame(() => {
      this._renderPending = false;
      this._doRender();
    });
  }

  _doRender() {
    if (!this._contentEl) return;

    if (this.getAttribute('role') === 'user') {
      this._contentEl.textContent = this._rawText;
      return;
    }

    const segments = parseSegments(this._rawText);

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const existing = this._sectionEls[i];
      const existingType = this._sectionTypes[i];

      if (existing && existingType === seg.type) {
        if (seg.type === 'text') {
          existing.innerHTML = marked.parse(seg.content);
          this._toggleCursor(existing, i === segments.length - 1);
        }
      } else if (existing && existingType !== seg.type) {
        const el = this._createSection(seg, i === segments.length - 1);
        existing.replaceWith(el);
        this._sectionEls[i] = el;
        this._sectionTypes[i] = seg.type;
      } else {
        const el = this._createSection(seg, i === segments.length - 1);
        this._contentEl.appendChild(el);
        this._sectionEls.push(el);
        this._sectionTypes.push(seg.type);
      }
    }

    while (this._sectionEls.length > segments.length) {
      this._sectionEls.pop().remove();
      this._sectionTypes.pop();
    }
  }

  _createSection(seg, isLast) {
    if (seg.type === 'text') {
      const div = document.createElement('div');
      div.className = 'md';
      div.innerHTML = marked.parse(seg.content);
      this._toggleCursor(div, isLast);
      return div;
    }

    if (seg.type === 'genui') {
      const wrapper = document.createElement('div');
      wrapper.className = 'genui-section';
      try {
        wrapper.appendChild(renderGenUI(seg.content));
      } catch (err) {
        wrapper.innerHTML = `<div class="error-box">组件渲染失败: ${err.message}</div>`;
      }
      return wrapper;
    }

    if (seg.type === 'genui-loading') {
      const div = document.createElement('div');
      div.className = 'genui-loading';
      div.innerHTML = '<div class="spinner"></div>正在生成组件...';
      return div;
    }

    return document.createElement('div');
  }

  _toggleCursor(el, isLast) {
    if (this._streaming && isLast) {
      el.classList.add('streaming');
    } else {
      el.classList.remove('streaming');
    }
  }
}

customElements.define('chat-message', ChatMessage);
