export async function callAI(
  systemPrompt: string,
  userMessage: string,
  jsonMode = false
): Promise<string | Record<string, unknown>> {
  const response = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ systemPrompt, userMessage, jsonMode }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(err.error || `HTTP ${response.status}`);
  }

  const { result } = await response.json();

  if (jsonMode) {
    try {
      return JSON.parse(result);
    } catch {
      return result as string;
    }
  }

  return result as string;
}
