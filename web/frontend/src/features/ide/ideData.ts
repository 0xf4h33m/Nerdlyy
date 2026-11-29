export interface IDEExample {
  id: string;
  name: string;
  description: string;
  code: string;
  stdin?: string;
}

export interface IDEFile {
  id: string;
  name: string;
  content: string;
  stdin: string;
  updatedAt: string;
}

export interface IDEWorkspace {
  files: IDEFile[];
  activeFileId: string;
  openTabIds: string[];
}

export const IDE_STORAGE_KEYS = {
  files: 'nerdlyy-studio-files-v1',
  activeFileId: 'nerdlyy-studio-active-file-v1',
  openTabIds: 'nerdlyy-studio-open-tabs-v1',
  fontSize: 'nerdlyy-studio-font-size-v1',
  wordWrap: 'nerdlyy-studio-word-wrap-v1',
  timeoutMs: 'nerdlyy-studio-timeout-ms-v1',
} as const;

export const DEFAULT_MAIN_FILE: IDEFile = {
  id: 'main.py',
  name: 'main.py',
  content: `# Nerdlyy Python IDE
# Write Python logic below and run it in the terminal panel.

def main():
    name = input().strip() or "Learner"
    print(f"Ready in the Python IDE, {name}.")
    for step in range(1, 4):
        print(f"Step {step}: {step * step}")

if __name__ == "__main__":
    main()
`,
  stdin: 'Faheem\n',
  updatedAt: '2026-11-25T00:00:00.000Z',
};

export const IDE_EXAMPLES: IDEExample[] = [
  {
    id: 'hello-inputs',
    name: 'Hello + Stdin',
    description: 'Reads line input and prints formatted output.',
    code: `name = input().strip()
print(f"Salam, {name}!")
print("Welcome to Nerdlyy Python IDE.")
`,
    stdin: 'Ayesha\n',
  },
  {
    id: 'multiplication-table',
    name: 'Multiplication Table',
    description: 'Nested loop grid formatted with f-strings.',
    code: `for row in range(1, 6):
    line = " ".join(f"{row * col:3d}" for col in range(1, 6))
    print(line)
`,
  },
  {
    id: 'prime-sieve-check',
    name: 'Prime Check',
    description: 'Checks primality using trial division up to sqrt(n).',
    code: `n = int(input().strip())
is_prime = n > 1
divisor = 2
while divisor * divisor <= n:
    if n % divisor == 0:
        is_prime = False
        break
    divisor += 1
print(f"{n} is prime" if is_prime else f"{n} is not prime")
`,
    stdin: '97\n',
  },
  {
    id: 'word-frequency',
    name: 'Token Frequency',
    description: 'Counts word occurrences with a dictionary.',
    code: `tokens = input().lower().split()
counts: dict[str, int] = {}
for token in tokens:
    counts[token] = counts.get(token, 0) + 1

for token, count in sorted(counts.items(), key=lambda item: (-item[1], item[0])):
    print(f"{token}: {count}")
`,
    stdin: 'tcp udp tcp http tcp udp\n',
  },
];
