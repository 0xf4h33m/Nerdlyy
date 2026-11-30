import 'server-only';

export const QUESTION_TYPES = ['mcq', 'true_false', 'multiple_select', 'short_answer', 'numerical'] as const;
export type QuestionType = typeof QUESTION_TYPES[number];

const QUESTION_TYPE_SET: ReadonlySet<string> = new Set(QUESTION_TYPES);

export function isQuestionType(value: unknown): value is QuestionType {
  return typeof value === 'string' && QUESTION_TYPE_SET.has(value);
}

export function isQuestionTypeArray(value: unknown): value is QuestionType[] {
  return Array.isArray(value) && value.length > 0 && value.every(isQuestionType);
}

function isDifficulty(value: unknown): value is TestQuestion['difficulty'] {
  return value === 'easy' || value === 'medium' || value === 'hard';
}

function isQuestionAnswer(value: unknown): value is TestQuestion['correctAnswer'] | number {
  return typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number'
    || (Array.isArray(value) && value.every((item) => typeof item === 'string'));
}

export type TestQuestion = {
  id: string;
  question: string;
  type: QuestionType;
  options: string[];
  correctAnswer: string | string[] | boolean | number;
  acceptedAnswers: string[];
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  topic: string;
  marks: number;
  negativeMarks: number;
  rubric: Record<string, unknown>;
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function cleanText(value: unknown, max = 500): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export function parseModelJson(value: string): unknown {
  const fenced = value.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidates = [fenced?.[1], value.slice(value.indexOf('{'), value.lastIndexOf('}') + 1)].filter(Boolean) as string[];
  for (const candidate of candidates) {
    try { return JSON.parse(candidate); } catch { /* try the next bounded candidate */ }
  }
  return null;
}

export function evaluateSimpleArithmetic(source: string): number | null {
  const tokens = source.match(/\d+(?:\.\d+)?|[()+\-*/^]/g);
  if (!tokens || tokens.join('') !== source.replace(/\s+/g, '')) return null;
  let index = 0;
  const primary = (): number => {
    const token = tokens[index++];
    if (token === '(') {
      const value = expression();
      if (tokens[index++] !== ')') throw new Error('unclosed');
      return value;
    }
    if (token === '+') return unary();
    if (token === '-') return -unary();
    const value = Number(token);
    if (!Number.isFinite(value)) throw new Error('number');
    return value;
  };
  const unary = (): number => primary();
  const power = (): number => {
    const left = primary();
    if (tokens[index] === '^') { index++; return left ** power(); }
    return left;
  };
  const term = (): number => {
    let value = power();
    while (tokens[index] === '*' || tokens[index] === '/') {
      const operator = tokens[index++];
      const right = power();
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  };
  const expression = (): number => {
    let value = term();
    while (tokens[index] === '+' || tokens[index] === '-') {
      const operator = tokens[index++];
      const right = term();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  };
  try {
    const value = expression();
    return index === tokens.length && Number.isFinite(value) ? value : null;
  } catch { return null; }
}

function deterministicArithmeticTarget(question: string): number | null {
  const match = question.match(/(?:calculate|compute|evaluate|what\s+is)\s+(?:the\s+value\s+of\s+)?([0-9][0-9\s()+\-*/^.]*)\s*\??$/i);
  return match ? evaluateSimpleArithmetic(match[1]) : null;
}

function normalized(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim().replace(/[.!?]+$/g, '');
}

export function validateGeneratedQuestions(value: unknown, expectedCount: number, allowedTypes: QuestionType[], difficulty: string): TestQuestion[] {
  if (!isRecord(value) || !Array.isArray(value.questions) || value.questions.length !== expectedCount) {
    throw new Error('The AI returned an incomplete question set. Please generate it again.');
  }
  const seen = new Set<string>();
  const questions: TestQuestion[] = [];
  for (const [index, raw] of value.questions.entries()) {
    if (!isRecord(raw)) throw new Error('The AI returned a malformed question. Please retry.');
    const typeValue = raw.type;
    if (!isQuestionType(typeValue)) throw new Error('The AI returned an unsupported question type.');
    const type = typeValue;
    const question = cleanText(raw.question, 4000);
    const options = Array.isArray(raw.options) ? raw.options.map((item) => cleanText(item, 500)) : [];
    const explanation = cleanText(raw.explanation, 1800);
    const topic = cleanText(raw.topic, 140);
    const marks = Number(raw.marks ?? 1);
    const negativeMarks = Number(raw.negativeMarks ?? 0);
    const answer = raw.correctAnswer;
    const rubric = isRecord(raw.rubric) ? raw.rubric : {};
    if (!allowedTypes.includes(type) || !question || !explanation || !topic
      || !Number.isFinite(marks) || marks <= 0 || marks > 100
      || !Number.isFinite(negativeMarks) || negativeMarks < 0 || negativeMarks > marks) {
      throw new Error('The AI returned a question with invalid required fields.');
    }
    if (difficulty !== 'mixed' && raw.difficulty !== difficulty) {
      throw new Error('The AI returned a question with a conflicting difficulty.');
    }
    if (!isDifficulty(raw.difficulty)) {
      throw new Error('The AI returned an invalid difficulty.');
    }
    if (type === 'mcq' && (options.length < 2 || options.length > 6 || options.some((x) => !x) || new Set(options).size !== options.length || typeof answer !== 'string' || !options.includes(answer))) {
      throw new Error('An MCQ has inconsistent options and answer.');
    }
    if (type === 'true_false' && typeof answer !== 'boolean') throw new Error('A True/False answer is invalid.');
    if (type === 'multiple_select' && (options.length < 3 || options.length > 8 || new Set(options).size !== options.length || !Array.isArray(answer)
      || answer.length < 1 || new Set(answer).size !== answer.length || !answer.every((x) => typeof x === 'string' && options.includes(x)))) {
      throw new Error('A multiple-select answer is inconsistent with its options.');
    }
    if (type === 'numerical' && !(typeof answer === 'number' && Number.isFinite(answer))
      && !(typeof answer === 'string' && /^[+-]?\d+(?:\.\d+)?$/.test(answer.trim()) && answer.length <= 100)) {
      throw new Error('A numerical answer is invalid.');
    }
    if (type === 'numerical') {
      const expected = deterministicArithmeticTarget(question);
      const provided = typeof answer === 'number' ? answer : Number(answer);
      if (expected !== null && (!Number.isFinite(provided) || Math.abs(expected - provided) > Math.max(1e-9, Math.abs(expected) * 1e-9))) {
        throw new Error('The AI numerical answer does not match the deterministic arithmetic result.');
      }
    }
    if (type === 'short_answer' && (typeof answer !== 'string' || !answer.trim() || Object.keys(rubric).length === 0)) {
      throw new Error('A short-answer question requires an answer and grading rubric.');
    }
    if (!isQuestionAnswer(answer)) throw new Error('The AI returned an invalid answer value.');
    const signature = normalized(question);
    if (seen.has(signature)) throw new Error('The AI generated duplicate questions. Please retry.');
    seen.add(signature);
    const acceptedAnswers = Array.isArray(raw.acceptedAnswers)
      ? raw.acceptedAnswers.map((x) => cleanText(x, 200)).filter(Boolean).slice(0, 12) : [];
    questions.push({
      id: `q${index + 1}`, question, type, options,
      correctAnswer: answer,
      acceptedAnswers, explanation,
      difficulty: raw.difficulty,
      topic, marks, negativeMarks, rubric,
    });
  }
  return questions;
}

export function publicQuestion(question: TestQuestion) {
  return {
    id: question.id, question: question.question, type: question.type,
    options: question.options, difficulty: question.difficulty,
    topic: question.topic, marks: question.marks, negativeMarks: question.negativeMarks,
  };
}

export function publicSnapshot(snapshot: unknown) {
  if (!Array.isArray(snapshot)) return [];
  return snapshot.filter(isRecord).map((item) => ({
    id: item.id, question: item.question, type: item.type, options: item.options,
    difficulty: item.difficulty, topic: item.topic, marks: item.marks, negativeMarks: item.negativeMarks,
  }));
}
