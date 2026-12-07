/** Shared types for the Nerdlyy engines vendored from the tested classic app. */

export type ChallengeDifficulty =
  | 'starter'
  | 'easy'
  | 'medium'
  | 'hard'
  | 'extreme'
  | 'brutal';

export type ArenaMode = 'race' | 'golf' | 'hp' | 'royale';

export interface ChallengeTest {
  name?: string;
  stdin?: string;
  expect?: string | number | null;
  match?: 'exact' | 'contains' | 'regex' | 'lines' | string;
  hidden?: boolean;
  probe?: string | null;
}

export interface Challenge {
  id: string;
  num?: number;
  title: string;
  chapter?: string;
  topics?: string[];
  difficulty: ChallengeDifficulty;
  xp?: number;
  brief: string;
  hint?: string;
  starter?: string;
  tests: ChallengeTest[];
  probe?: string | null;
  solution?: string;
  timeLimit?: number;
}

export interface ChallengeBank {
  all: Challenge[];
  byId: Record<string, Challenge>;
  count: number;
  byDifficulty(difficulty: string): Challenge[];
  byChapter(chapter: string): Challenge[];
  forTopic(topic: string): Challenge[];
  topics(): string[];
  tierOrder: Record<string, number>;
}

export interface EngineRunResult {
  ok: boolean;
  output: string;
  error: string | null;
  elapsed: number;
  timedOut?: boolean;
}

export interface EngineTestResult {
  name: string;
  pass: boolean;
  got: string;
  expected: string;
  error: string | null;
  timedOut: boolean;
  hidden?: boolean;
  stdin?: string;
  lenient?: boolean;
}

export type EngineTestBatch = EngineTestResult[] & { cancelled?: boolean };

export interface EngineRunOptions {
  stdin?: string;
  timeoutMs?: number;
  interactive?: boolean;
  debug?: boolean;
  persistent?: boolean;
  onOutput?: (text: string, stream: 'stdout' | 'stderr') => void;
  onStdio?: (text: string) => void;
  onDebug?: (event: { line?: number; locals?: Record<string, string> }) => void;
  onInputRequest?: (prompt: string) => void;
  onInputCancelled?: () => void;
}

export interface PyEngine {
  status(): 'idle' | 'booting' | 'ready' | 'running' | 'crashed';
  load(onState?: (state: string) => void): Promise<string>;
  run(code: string, options?: EngineRunOptions): Promise<EngineRunResult>;
  installPackage(
    name: string,
    silent?: boolean,
    timeoutMs?: number,
  ): Promise<{ ok: boolean; error: string | null; log: string; elapsed: number }>;
  listPackages(): Promise<{ ok: boolean; error: string | null; log: string; elapsed: number }>;
  installedSpecs(): string[];
  runTests(
    challenge: Challenge,
    code: string,
    onEach?: (result: EngineTestResult, index: number, total: number) => void,
  ): Promise<EngineTestBatch>;
  cancelTests(): void;
  respawn(): void;
  onChange(listener: (state: string) => void): void;
  version(): string;
  interactiveAvailable(): boolean;
  stdinSend(line: string): void;
  stdinCancel(): void;
  compareOutput(match: string, got: string, expected: string): boolean;
  lenientEquals(got: string, expected: string): boolean;
}

export interface ArenaSettings {
  mode: ArenaMode;
  difficulty: ChallengeDifficulty;
  topic: string;
  rounds: number;
  timeLimit: number;
  stake: number;
  visibility: 'public' | 'private';
  maxPlayers: number;
}

export interface ArenaSubmission {
  id: string;
  name: string;
  done: boolean;
  passed: number;
  total: number;
  chars: number;
  timeMs: number;
  hp: number;
  eliminated: boolean;
  code?: string;
}

export interface ArenaCore {
  CODE_ALPHABET: string;
  makeRoomCode(rng?: () => number): string;
  isRoomCode(code: string): boolean;
  normalizeCode(code: string): string;
  MODES: Record<
    ArenaMode,
    { id: ArenaMode; label: string; icon: string; tagline: string; needsTimer: boolean }
  >;
  HP_START: number;
  DIFFICULTIES: string[];
  TIMER_OPTIONS: number[];
  STAKE_OPTIONS: number[];
  placeSubmissions(subs: ArenaSubmission[]): ArenaSubmission[];
  golfPlacements(subs: ArenaSubmission[]): ArenaSubmission[];
  allDone(subs: ArenaSubmission[]): boolean;
  raceWinner(subs: ArenaSubmission[]): ArenaSubmission | null;
  countChars(code: string): number;
  golfBest(subs: ArenaSubmission[]): ArenaSubmission | null;
  golfKeepBest(previous: ArenaSubmission | null, next: ArenaSubmission): ArenaSubmission;
  hpAfter(hp: number, passedAll: boolean): number;
  hpAlive(sub: ArenaSubmission): boolean;
  hpWinner(subs: ArenaSubmission[]): ArenaSubmission | null;
  royaleEliminate(subs: ArenaSubmission[]): string | null;
  royaleNobodyStarted(subs: ArenaSubmission[]): boolean;
  royaleChampion(subs: ArenaSubmission[]): ArenaSubmission | null;
  royaleSurvivePoints(scores: Record<string, number>, survivorIds: string[]): Record<string, number>;
  applyRoundPoints(
    scores: Record<string, number>,
    winnerId: string | null,
    mode: ArenaMode,
    playerCount: number,
  ): Record<string, number>;
  matchWinners(scores: Record<string, number>): string[];
  validateSettings(settings: Partial<ArenaSettings>): ArenaSettings;
  payout(
    settings: ArenaSettings,
    winnerIds: string[],
    playerIds: string[],
  ): Array<{ id: string; amount: number; reason: string }>;
  botName(index: number): string;
  electHost(ids: string[]): string;
  roomFull(playerCount: number, maxPlayers: number): boolean;
  avatarFor(id: string): string;
  STREAK_BONUS_CAP: number;
  streakUpdate(
    streaks: Record<string, number>,
    winnerId: string | null,
    playerIds: string[],
  ): Record<string, number>;
  streakBonus(streak: number): number;
  BOT_LEVELS: Record<
    'easy' | 'normal' | 'brutal',
    { id: string; label: string; base: number; jitter: number; passRate: number; stallAt: number }
  >;
  botLevelOk(id: string): boolean;
  makeBotPlan(
    levelId: string,
    index: number,
    rng?: () => number,
  ): { level: string; solveMs: number; willFinish: boolean; stallFrac: number };
}

export interface EditorApi {
  get(): string;
  set(value: string): void;
  focus(): void;
  refresh(): void;
  layout(): void;
  setFont(size: number): number;
  format(): { ok: boolean; reason?: string; changed?: boolean };
  caret(): { line: number; col: number };
  wrap: HTMLElement;
  textarea: HTMLTextAreaElement;
  acceptSuggestion(): void;
  hideSuggestions(): void;
  openFind(): void;
  closeFind(): void;
  destroy(): void;
}

export interface EditorModule {
  create(
    textarea: HTMLTextAreaElement,
    options?: {
      onChange?: (value: string) => void;
      onRun?: () => void;
      onSave?: () => void;
      onCaret?: (caret: { line: number; col: number }) => void;
      onZoom?: (direction: number) => void;
    },
  ): EditorApi;
  highlight(source: string): string;
  fullscreen(element: HTMLElement | null): boolean;
  formatCode(source: string): { ok: boolean; reason?: string; changed?: boolean };
  scanBrackets(source: string): Record<number, number>;
  fuzzyScore(query: string, word: string): { score: number; pos: number[] };
}
