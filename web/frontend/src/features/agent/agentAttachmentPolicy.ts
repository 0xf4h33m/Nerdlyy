export const AGENT_ATTACHMENT_LIMITS = {
  maxFiles: 3,
  maxFileBytes: 2 * 1024 * 1024,
  maxTotalBytes: 2 * 1024 * 1024,
  maxRequestBytes: 3_300_000,
  maxExtractedCharsPerFile: 16_000,
  maxExtractedCharsTotal: 24_000,
  maxPdfPages: 30,
} as const;

export const AGENT_ATTACHMENT_EXTENSIONS = [
  '.pdf', '.txt', '.md', '.mdx', '.rst', '.csv', '.tsv', '.json', '.jsonl',
  '.xml', '.html', '.htm', '.css', '.scss', '.js', '.jsx', '.ts', '.tsx',
  '.mjs', '.cjs', '.py', '.java', '.c', '.cc', '.cpp', '.h', '.hpp', '.cs',
  '.go', '.rs', '.php', '.rb', '.swift', '.kt', '.sql', '.sh', '.bash',
  '.zsh', '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf', '.log', '.tex',
  '.graphql', '.vue', '.svelte',
] as const;

export const AGENT_ATTACHMENT_ACCEPT = AGENT_ATTACHMENT_EXTENSIONS.join(',');
