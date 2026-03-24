const BASE_URL = 'https://openrouter.ai/api/v1';

/**
 * @param {Array<{role: string, content: string}>} messages
 * @param {{model?: string}} options
 * @yields {string} text chunk
 */
export async function* streamChat(messages, options = {}) {
  const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;
  if (!apiKey || apiKey === 'your_api_key_here') {
    throw new Error('请先在 .env 文件中配置 VITE_OPENROUTER_API_KEY');
  }

  const model = options.model || import.meta.env.VITE_OPENROUTER_MODEL || 'openai/gpt-4o-mini';

  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'HTTP-Referer': window.location.origin,
      'X-Title': 'GenUI',
    },
    body: JSON.stringify({ model, messages, stream: true }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`API 请求失败 (${res.status}): ${body}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data: ')) continue;
      const data = trimmed.slice(6);
      if (data === '[DONE]') return;
      try {
        const json = JSON.parse(data);
        const content = json.choices?.[0]?.delta?.content;
        if (content) yield content;
      } catch { /* skip malformed SSE chunks */ }
    }
  }
}
