const COMPONENT_MAP = {
  'gen-card': 'gen-card',
  'gen-code': 'gen-code',
  'gen-table': 'gen-table',
  'gen-button': 'gen-button',
  'gen-list': 'gen-list',
  'gen-todo': 'gen-todo',
  'gen-form': 'gen-form',
  'gen-select': 'gen-select',
  'gen-tabs': 'gen-tabs',
};

/**
 * @param {{type: string, props?: object, children?: Array}} schema
 * @returns {HTMLElement}
 */
export function renderGenUI(schema) {
  if (!schema?.type) {
    return createErrorEl('无效的 GenUI 数据');
  }

  const tag = COMPONENT_MAP[schema.type];
  if (!tag) {
    return createErrorEl(`未知组件: ${schema.type}`);
  }

  const el = document.createElement(tag);

  const props = { ...(schema.props || {}) };
  let children = schema.children;

  if (Array.isArray(props.children)) {
    children = children || props.children;
    delete props.children;
  }

  if (typeof el.setData === 'function') {
    el.setData(props);
  }

  if (Array.isArray(children)) {
    for (const child of children) {
      if (typeof child === 'string') {
        el.appendChild(document.createTextNode(child));
      } else {
        el.appendChild(renderGenUI(child));
      }
    }
  }

  return el;
}

function createErrorEl(msg) {
  const el = document.createElement('div');
  el.style.cssText =
    'padding:8px 12px;background:rgba(248,113,113,0.1);border:1px solid rgba(248,113,113,0.3);border-radius:6px;color:#f87171;font-size:13px;';
  el.textContent = msg;
  return el;
}
