import type { ModelProvider } from '../../ports/index.js';
import { GeminiProvider } from './gemini.js';
import { MockModelProvider } from './mock.js';
import { OpenAICompatibleProvider } from './openai-compatible.js';

export interface ModelProviderOptions {
  readonly provider: 'mock' | 'openai' | 'groq' | 'gemini';
  readonly baseUrl?: string;
  readonly apiKey?: string;
  readonly model?: string;
}

export function createModelProvider(config: ModelProviderOptions): ModelProvider {
  switch (config.provider) {
    case 'mock':
      return new MockModelProvider();
    case 'gemini':
      if (!config.baseUrl || !config.apiKey || !config.model) throw new TypeError('Gemini requires baseUrl, apiKey, and model.');
      return new GeminiProvider({ baseUrl: config.baseUrl, apiKey: config.apiKey, model: config.model });
    case 'openai':
    case 'groq':
      if (!config.baseUrl || !config.apiKey || !config.model) throw new TypeError(`${config.provider} requires baseUrl, apiKey, and model.`);
      return new OpenAICompatibleProvider({
        providerId: config.provider,
        baseUrl: config.baseUrl,
        apiKey: config.apiKey,
        model: config.model,
      });
    default:
      throw new TypeError('Unsupported model provider.');
  }
}
