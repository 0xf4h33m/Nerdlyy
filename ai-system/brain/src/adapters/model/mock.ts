import type { ModelProvider, ModelRequest, ModelResult } from '../../ports/index.js';

export class MockModelProvider implements ModelProvider {
  readonly providerId = 'mock';
  readonly modelId = 'mock-deterministic';

  async generate(request: ModelRequest): Promise<ModelResult> {
    const current = [...request.messages].reverse().find((message) => message.role === 'user')?.content ?? '';
    if (request.task === 'analysis') {
      const system = request.messages.find((message) => message.role === 'system')?.content ?? '';
      const candidateLine = system.match(/Rule-based candidate intent: ([^.]*)\./)?.[1] ?? 'general';
      const intent = candidateLine.split(',')[0]?.trim() || 'general';
      const rawRequest = current.split('Untrusted current request:').at(-1)?.trim() ?? current;
      const ambiguous = /Ambiguous: true/i.test(system);
      const analysis = {
        intent,
        objective: rawRequest.slice(0, 300) || 'Address the learning request',
        complexity: /\b(derive|prove|compare|contrast|debug|critique|step by step|in detail|multi[- ]part|trade[- ]off)\\b/i.test(rawRequest)
          || /Reasoning depth: deep/i.test(system) ? 'complex'
          : /\b(define|meaning of|what is|who is|when was|where is|simply|in simple terms)\\b/i.test(rawRequest) ? 'simple' : 'moderate',
        confidence: 0.82,
        ambiguous,
        needsClarification: ambiguous,
        ...(ambiguous ? { clarificationQuestion: 'Which part would you like to focus on first?' } : {}),
        learnerLevel: 'unknown',
        candidateStrategies: [],
      };
      return {
        text: JSON.stringify(analysis), provider: this.providerId, model: this.modelId,
        usage: { inputTokens: request.messages.reduce((sum, message) => sum + Math.ceil(message.content.length / 4), 0), outputTokens: Math.ceil(JSON.stringify(analysis).length / 4), estimatedCostUsd: 0 },
      };
    }
    const text = current.trim()
      ? `Here is a clear starting point for: ${current.trim().slice(0, 180)}\n\nBreak the idea into its main parts, connect each part to the question, and check the result with a simple example.`
      : 'What would you like to work through?';
    return {
      text: JSON.stringify({ text, contextUpdate: { summary: null }, visuals: [] }),
      provider: this.providerId,
      model: this.modelId,
      usage: {
        inputTokens: request.messages.reduce((sum, message) => sum + Math.ceil(message.content.length / 4), 0),
        outputTokens: Math.ceil(text.length / 4),
        estimatedCostUsd: 0,
      },
    };
  }
}
