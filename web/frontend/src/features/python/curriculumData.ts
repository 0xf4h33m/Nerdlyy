export interface PythonModule {
  id: string;
  num: number;
  name: string;
  blurb: string;
}

export interface CodeExample {
  title: string;
  stdin?: string;
  code: string;
  output: string;
  explain: string;
}

export interface KeyTerm {
  term: string;
  def: string;
}

export interface Misconception {
  wrong: string;
  right: string;
}

export interface CheckQuestion {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface PythonTopic {
  id: string;
  module: string;
  num: string;
  name: string;
  short: string;
  objectives: string[];
  notes: string[];
  codeExamples: CodeExample[];
  keyTerms: KeyTerm[];
  misconceptions: Misconception[];
  check: CheckQuestion[];
}

export const PYTHON_MODULES: PythonModule[] = [
  {
    id: 'python-intro',
    num: 1,
    name: 'Getting Started with Python',
    blurb: 'What a program is, how an interpreter executes statements, and clean coding habits.',
  },
  {
    id: 'python-basics',
    num: 2,
    name: 'Variables, Types & Operators',
    blurb: 'Values, core types, arithmetic expressions, operator precedence, and type conversion.',
  },
  {
    id: 'python-io-strings',
    num: 3,
    name: 'Input, Output & Strings',
    blurb: 'Reading stdin, printing output, indexing, slicing, and formatting strings.',
  },
  {
    id: 'python-conditionals',
    num: 4,
    name: 'Making Decisions',
    blurb: 'Branching logic with if, elif, else, boolean conditions, and trace discipline.',
  },
  {
    id: 'python-loops',
    num: 5,
    name: 'Loops & Repetition',
    blurb: 'Iterative execution with for and while loops, accumulators, and loop control.',
  },
];

export const PYTHON_TOPICS: PythonTopic[] = [
  {
    id: 'intro-what-python',
    module: 'python-intro',
    num: '1.1',
    name: 'What is Python & Why We Use It',
    short: 'How an interpreter runs statements in order and why Python fits the ICS curriculum.',
    objectives: [
      'Define a program as an ordered sequence of instructions.',
      'Contrast high-level languages with machine language and interpreters with compilers.',
      'Trace execution line by line from source text to output.',
    ],
    notes: [
      'A processor executes machine instructions directly, while a high-level language lets you write clear logic and mathematical expressions.',
      'An interpreter reads and executes statements in sequence, reporting errors when control reaches the failing line.',
      'Comments beginning with # document intent for readers and are ignored during execution.',
    ],
    codeExamples: [
      {
        title: 'Sequential execution and arithmetic',
        code: `print("Nerdlyy Python Track")\nprint("Step 1 -> Step 2")\nprint(2 + 3)`,
        output: 'Nerdlyy Python Track\nStep 1 -> Step 2\n5',
        explain: 'Statements run top to bottom; expressions evaluate before print writes them.',
      },
    ],
    keyTerms: [
      { term: 'interpreter', def: 'Executes source statements sequentially and surfaces errors on the active line.' },
      { term: 'source code', def: 'Human-readable program text stored in a .py file.' },
    ],
    misconceptions: [
      {
        wrong: 'An interpreter checks and reports every error before line 1 executes.',
        right: 'Interpreters execute statement by statement and encounter runtime errors when that line runs.',
      },
    ],
    check: [
      {
        q: 'How does a Python interpreter run a script?',
        options: [
          'Compiles to a standalone binary before any output',
          'Executes statements sequentially from top to bottom',
          'Rewrites comments into machine code',
          'Skips arithmetic until the end',
        ],
        answer: 1,
        explain: 'Python executes statements in order; syntax errors halt before execution, while runtime errors occur when reached.',
      },
    ],
  },
  {
    id: 'py-first-program',
    module: 'python-intro',
    num: '1.2',
    name: 'The IDE, Tracebacks & Habits',
    short: 'Reading error tracebacks calmly, avoiding shadow filenames, and keeping names explicit.',
    objectives: [
      'Distinguish syntax errors from runtime errors in tracebacks.',
      'Use descriptive snake_case identifiers and consistent indentation.',
      'Verify variable case sensitivity (name vs Name).',
    ],
    notes: [
      'Read tracebacks from the bottom up: the final line identifies the exception type and message, while earlier frames show where execution was.',
      'Identifiers are case-sensitive; print and Print are not the same symbol.',
    ],
    codeExamples: [
      {
        title: 'Runtime division by zero after valid lines',
        code: `ratio = 10 / 2\nprint(ratio)\nprint(10 / 0)`,
        output: '5.0\nZeroDivisionError: division by zero',
        explain: 'The first two lines succeed before the zero-divisor raises ZeroDivisionError.',
      },
    ],
    keyTerms: [
      { term: 'traceback', def: 'Diagnostic report showing call frames and the final exception type.' },
      { term: 'snake_case', def: 'Lowercase words joined by underscores for readable variable and function names.' },
    ],
    misconceptions: [
      {
        wrong: 'Variable names in Python are case-insensitive.',
        right: 'Python identifiers are strictly case-sensitive.',
      },
    ],
    check: [
      {
        q: 'Which line in a traceback typically names the error type first-hand?',
        options: ['The top header line', 'The bottom summary line', 'Comments above the function', 'Blank lines'],
        answer: 1,
        explain: 'The last line of a traceback states the exception class and explanation.',
      },
    ],
  },
  {
    id: 'py-conditionals',
    module: 'python-conditionals',
    num: '4.1',
    name: 'if, elif & else Branching',
    short: 'Evaluating boolean conditions in order and structuring readable decision ladders.',
    objectives: [
      'Order elif branches from most specific to most general.',
      'Use == for equality comparisons rather than =.',
      'Trace which branch executes for boundary inputs.',
    ],
    notes: [
      'In an if / elif / else chain, conditions are evaluated in order and the first matching branch runs.',
      'Over-broad early conditions shadow narrower checks placed lower in the ladder.',
    ],
    codeExamples: [
      {
        title: 'Ordered threshold classification',
        stdin: '82\n',
        code: `score = int(input().strip())\nif score >= 80:\n    print("A")\nelif score >= 60:\n    print("B")\nelse:\n    print("C")`,
        output: 'A',
        explain: '82 satisfies score >= 80 first, so the remaining branches are skipped.',
      },
    ],
    keyTerms: [
      { term: 'branch', def: 'An indented block of statements guarded by a condition or fallback else.' },
      { term: 'short-circuit', def: 'Stopping evaluation once a chain or boolean expression is resolved.' },
    ],
    misconceptions: [
      {
        wrong: 'Every elif block that is true will run even after an earlier match.',
        right: 'Only the first true condition in the ladder executes.',
      },
    ],
    check: [
      {
        q: 'Why must specific conditions precede broad ones in an if/elif chain?',
        options: [
          'Broad checks cause SyntaxError',
          'An early broad match can capture values meant for a later branch',
          'Python forbids else after elif',
          'Indentation only works on the first branch',
        ],
        answer: 1,
        explain: 'Evaluating from top to bottom means an early true condition prevents later branches from running.',
      },
    ],
  },
];
