import type { IntentKind } from '../../contracts/index.js';

export interface IntentResult {
  readonly kind: IntentKind;
  readonly candidates: readonly IntentKind[];
  readonly confidence: number;
  readonly ambiguous: boolean;
}

const interruptionCommand = String.raw`(?:(?:please|could you|can you|would you|can we|let's)\s+)?(?:stop(?:\s+(?:explaining|talking|teaching|speaking|the explanation|the lesson|the class))?|pause(?:\s+(?:here|the lesson|the class))?|wait(?:\s+(?:a moment|a second|here))?|hold on|that's enough|that is enough|let me stop|i(?:'m| am) done|enough for now)(?:\s+(?:for now|please|pls|now|here))?`;
const interruptionPattern = new RegExp(`^(?:${interruptionCommand})(?:[\\s.,!?;:'"~-]+(?:${interruptionCommand}))*[\\s.,!?;:'"~-]*$`, 'i');

const patterns: readonly [IntentKind, RegExp][] = [
  // A stop command must make up the whole message. This recognises repeated
  // complete commands but does not treat "Wait, how does X work?" as a stop.
  ['interruption', interruptionPattern],
  ['redirection', /(?:\b(?:new topic|change topic|instead|never mind|forget that|switch to)\b)|(?:换个话题|换话题|不聊这个了|跳过这个|还是说说|改讲)/i],
  ['quiz', /(?:\b(?:quiz me|test me|practice questions|give me a quiz|assess me)\b)|(?:考考我|测测我|测验我|出几道题|给我出题|来个测验|练习题)/i],
  ['step-by-step', /(?:\b(?:step by step|step-by-step|show the steps|walk me through|derive|prove)\b)|(?:一步一步|逐步|分步骤|详细步骤|推导|证明)/i],
  ['simplification', /(?:\b(?:simplify|simply|in simple terms|more simply|simpler|explain like|eli5|for a beginner)\b)|(?:简单点|说简单点|通俗一点|通俗易懂|简化|讲得简单些|太难了)/i],
  ['misconception-correction', /(?:\b(?:i thought|isn't it|is it true|misconception|i believe|but i thought|wrong)\b)|(?:我以为|难道不是|不对吧|不对啊|是不是错了|错了吧|我记得是)/i],
  ['problem-solving', /(?:\b(?:solve|calculate|work out|find the value|what is the answer|evaluate)\b)|(?:计算|算出|求解|解一下|解这道|答案是什么|答案是多少)/i],
  ['example', /(?:\b(?:example|analogy|for instance|show a case)\b)|(?:举个例子|举例说明|打个比方|类比一下|有什么例子)/i],
  ['revision', /(?:\b(?:revise|revision|recap|summari[sz]e|summary|review what)\b)|(?:复习|总结一下|归纳|回顾一下|再讲一遍|梳理一下)/i],
  ['visual-request', /(?:\b(?:draw|diagram|visuali[sz]e|graph|plot|chart|simulation|show me (?:a|an|the))\b)|(?:画一个|画个|画图|示意图|可视化|图表|曲线图|流程图|演示一下|模拟演示)/i],
  ['continuation', /(?:\b(?:continue|go on|tell me more|next step|keep going|what next)\b)|(?:继续|接着说|接着讲|然后呢|再说点|多说一点|接下来呢|下一步呢)/i],
  ['explanation', /(?:\b(?:explain|teach|what does|how does|why does|describe)\b)|(?:解释|讲解|说明一下|什么是|为什么|怎么|如何|什么意思|介绍一下|区别是什么)/i],
  ['question', /^(what|why|how|when|where|who|which|can|could|would|is|are|does|do)\b/i],
];

export function understandIntent(request: { readonly message: string }): IntentResult {
  const text = request.message.trim().replace(/\s+/g, ' ');
  let candidates = patterns
    .filter(([, pattern]) => pattern.test(text))
    .map(([intent]) => intent)
    .filter((intent, index, all) => all.indexOf(intent) === index);
  if (candidates.some((intent) => intent !== 'explanation' && intent !== 'question')
    && !/\b(and then|then also|in addition|both .* and|while .* also)\b|而且|并且|还想|另外还|然后还要/i.test(text)) {
    candidates = candidates.filter((intent) => intent !== 'explanation' && intent !== 'question');
  }
  const kind = candidates[0] ?? (text.endsWith('?') || text.endsWith('？') ? 'question' : 'general');
  const generic = /^(?:help|what|why|how|explain|teach me|tell me)\??$|^(?:帮我|讲讲|说说|教教我|为什么|怎么办|帮个忙)[？？。！!]?$|^帮[我你]个忙[？？。！!]?$/.test(text)
    || (/\b(help me|solve this|work this out)\b/i.test(text) && !/\d/.test(text));
  const compound = candidates.length > 1;
  // CJK input often carries a complete intent in fewer characters than English.
  const cjk = /[\u3040-\u30FF\u3400-\u9FFF\uF900-\uFAFF\uAC00-\uD7AF]/u.test(text);
  const ambiguous = text.length < (cjk ? 2 : 5) || generic || (compound && !['redirection', 'interruption'].includes(kind));
  const confidence = ambiguous ? 0.48 : candidates.length === 1 ? 0.88 : candidates.length > 1 ? 0.62 : 0.64;
  return { kind, candidates: candidates.length ? candidates : [kind], confidence, ambiguous };
}
