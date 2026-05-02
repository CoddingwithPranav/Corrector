export const GROQ_MODEL = 'llama-3.3-70b-versatile' as const;

export type RewriteMode = 'fix' | 'professional' | 'formal';

export const REWRITE_PROMPTS: Record<RewriteMode, string> = {
  fix: 'In the above sentence, correct spelling and grammar. and return only the corrected sentence without any additional commentary.',
  professional: 'In the above sentence, rewrite to be professional and concise. and return only the rewritten sentence without any additional commentary.',
  formal: 'In the above sentence, rewrite in a highly formal, academic tone. and return only the rewritten sentence without any additional commentary.',
};

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
  };
};

function buildHeaders(apiKey: string) {
  return {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };
}

export async function verifyGroqKey(apiKey: string) {
  const response = await fetch('https://api.groq.com/openai/v1/models', {
    method: 'GET',
    headers: buildHeaders(apiKey),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ChatCompletionResponse | null;
    throw new Error(body?.error?.message ?? `Groq verification failed (${response.status})`);
  }
}

export async function rewriteWithGroq({
  apiKey,
  text,
  mode,
}: {
  apiKey: string;
  text: string;
  mode: RewriteMode;
}) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: buildHeaders(apiKey),
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: 'system', content: REWRITE_PROMPTS[mode] },
        { role: 'user', content: text },
      ],
      temperature: 0.2,
    }),
  });

  const body = (await response.json().catch(() => null)) as ChatCompletionResponse | null;

  if (!response.ok) {
    throw new Error(body?.error?.message ?? `Groq rewrite failed (${response.status})`);
  }

  const rewrittenText = body?.choices?.[0]?.message?.content?.trim();
  if (!rewrittenText) {
    throw new Error('Groq returned an empty rewrite.');
  }

  return rewrittenText;
}