const GENUI_TYPES = new Set([
  'gen-card', 'gen-code', 'gen-table', 'gen-button', 'gen-list',
  'gen-todo', 'gen-form', 'gen-select', 'gen-tabs',
]);

/**
 * @param {string} text
 * @returns {Array<{type: 'text'|'genui'|'genui-loading', content?: string|object}>}
 */
export function parseSegments(text) {
  const segments = [];
  const regex = /```(\w*)\s*\r?\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    const before = text.slice(lastIndex, match.index);
    if (before.trim()) {
      segments.push({ type: 'text', content: before });
    }

    const lang = match[1];
    const body = match[2].trim();
    let handled = false;

    if (lang === 'genui' || lang === 'json' || lang === '') {
      try {
        const json = JSON.parse(body);
        if (json?.type && GENUI_TYPES.has(json.type)) {
          segments.push({ type: 'genui', content: json });
          handled = true;
        }
      } catch { /* not valid JSON */ }
    }

    if (!handled) {
      segments.push({ type: 'text', content: match[0] });
    }

    lastIndex = regex.lastIndex;
  }

  const remaining = text.slice(lastIndex);
  if (remaining) {
    const openFence = remaining.match(/```(?:genui|json|)\s*\r?\n/);
    if (openFence) {
      const before = remaining.slice(0, openFence.index);
      if (before.trim()) {
        segments.push({ type: 'text', content: before });
      }
      const partial = remaining.slice(openFence.index + openFence[0].length);
      const looksLikeGenUI =
        openFence[0].includes('genui') ||
        (partial.trimStart().startsWith('{') && partial.includes('"type"'));
      if (looksLikeGenUI) {
        segments.push({ type: 'genui-loading' });
      } else {
        segments.push({ type: 'text', content: remaining });
      }
    } else {
      if (remaining.trim()) {
        segments.push({ type: 'text', content: remaining });
      }
    }
  }

  return segments;
}
