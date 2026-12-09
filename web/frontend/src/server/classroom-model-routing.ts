export const CLASSROOM_RESPONSE_MODEL_PRIORITIES = {
  geminiPrimary: 50,
  qwenFallback: 40,
} as const;

export const AGENT_RESPONSE_MODEL_PRIORITIES = {
  qwenPrimary: 60,
  groqSecondary: 50,
  groqFallback: 40,
  geminiFallback: 10,
  geminiModelFallback: 9,
} as const;
