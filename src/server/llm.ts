// Minimal OpenAI Responses API client with JSON-schema output. No SDK dependency.
import 'server-only';
import { store } from './store';

export interface LlmRequest {
  model: string;
  instructions: string;
  input: string;
  schemaName: string;
  schema: Record<string, unknown>;
  timeoutMs: number;
  maxOutputTokens?: number;
}

export type LlmCall = (req: LlmRequest) => Promise<Record<string, unknown> | null>;

export const llmEnabled = () => !!process.env.OPENAI_API_KEY;

/** Cap on model calls per day over all games (protects the OpenAI bill). */
const dailyCap = () => Number(process.env.DX_LLM_DAILY_CAP ?? 3000);
/** Counts one call; false when the day's calls are used up. */
export const llmQuota = () => store().hit(`llm:${new Date().toISOString().slice(0, 10)}`, dailyCap(), 86_400);

export const cheapModel = () => process.env.OPENAI_MODEL || 'gpt-6-luna';

/** Calls the model; returns the parsed JSON object, or null on any failure or timeout. */
export const callLlm: LlmCall = async (req) => {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), req.timeoutMs);
  try {
    const body: Record<string, unknown> = {
      model: req.model,
      instructions: req.instructions,
      input: req.input,
      store: false,
      max_output_tokens: req.maxOutputTokens ?? 1200,
      text: { format: { type: 'json_schema', name: req.schemaName, schema: req.schema, strict: true } },
    };
    const effort = process.env.OPENAI_REASONING_EFFORT;
    if (effort) body.reasoning = { effort };
    const res = await fetch(process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      console.error('openai error', res.status, (await res.text()).slice(0, 500));
      return null;
    }
    const data = (await res.json()) as { output?: { type: string; content?: { type: string; text?: string }[] }[] };
    const text = data.output
      ?.filter((o) => o.type === 'message')
      .flatMap((o) => o.content ?? [])
      .find((c) => c.type === 'output_text')?.text;
    if (!text) return null;
    return JSON.parse(text) as Record<string, unknown>;
  } catch (e) {
    if ((e as Error).name !== 'AbortError') console.error('openai call failed', e);
    return null;
  } finally {
    clearTimeout(timer);
  }
};
