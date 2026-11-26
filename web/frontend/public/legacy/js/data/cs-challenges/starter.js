/* Nerdlyy CS challenges — Starter tier (v3.8): the "very easy" on-ramp.
   One tiny concept per challenge, zero tricks, validated against CPython.
   Perfect for absolute beginners before the easy tier. Vanilla Python only. */
(function (N) {
  'use strict';
  var ITEMS = [
    {
      id: "starter-001",
      title: "Say Hello",
      chapter: "python-intro",
      topics: ["print"],
      difficulty: "starter",
      xp: 5,
      brief: "Print the single word: Hi\nThat's the whole challenge — one print, one word, one smile.",
      hint: "print(\"Hi\") — the word goes inside quotes.",
      starter: String.raw`# Say hi to Python!
`,
      tests: [
        { name: "Basic run", stdin: "", expect: "Hi", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "Hi", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`print("Hi")`
    },
    {
      id: "starter-002",
      title: "Simple Math",
      chapter: "python-intro",
      topics: ["print", "arithmetic"],
      difficulty: "starter",
      xp: 5,
      brief: "Python is a giant calculator. Print the result of 2 + 3 (the number 5).",
      hint: "print(2 + 3) — numbers do NOT go inside quotes.",
      starter: String.raw`# Use Python as a calculator
`,
      tests: [
        { name: "Basic run", stdin: "", expect: "5", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "5", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`print(2 + 3)`
    },
    {
      id: "starter-003",
      title: "Echo Machine",
      chapter: "python-intro",
      topics: ["input", "print"],
      difficulty: "starter",
      xp: 5,
      brief: "Read one word from input and print it back, unchanged.\nExample: the input Nerdlyy gives the output Nerdlyy.",
      hint: "word = input() reads a line; print(word) shows it again.",
      starter: String.raw`# Read a word, print it back
`,
      tests: [
        { name: "Word", stdin: "Nerdlyy", expect: "Nerdlyy", match: "exact" },
        { name: "Hidden check", stdin: "Python", expect: "Python", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`word = input()
print(word)`
    },
    {
      id: "starter-004",
      title: "Greeting Card",
      chapter: "python-intro",
      topics: ["input", "print", "f-strings"],
      difficulty: "starter",
      xp: 5,
      brief: "Read a name from input and print: Hello, <name>!\nExample: the input Aman gives the output Hello, Aman!",
      hint: "An f-string glues text and variables: print(f\"Hello, {name}!\")",
      starter: String.raw`# Read the name and greet them
`,
      tests: [
        { name: "Aman", stdin: "Aman", expect: "Hello, Aman!", match: "exact" },
        { name: "Hidden check", stdin: "Priya", expect: "Hello, Priya!", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`name = input()
print(f"Hello, {name}!")`
    },
    {
      id: "starter-005",
      title: "Sum of Two",
      chapter: "python-basics",
      topics: ["input", "int", "arithmetic"],
      difficulty: "starter",
      xp: 10,
      brief: "Read two whole numbers, each on its own line, and print their sum.\nExample: input 3 then 4 gives the output 7.",
      hint: "input() gives text — wrap it in int() before adding: int(input()) + int(input())",
      starter: String.raw`# Two numbers, two lines, one sum
`,
      tests: [
        { name: "3 and 4", stdin: "3\n4", expect: "7", match: "exact" },
        { name: "Hidden check", stdin: "10\n-2", expect: "8", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`a = int(input())
b = int(input())
print(a + b)`
    },
    {
      id: "starter-006",
      title: "Bigger Number",
      chapter: "python-conditionals",
      topics: ["if-else", "comparisons"],
      difficulty: "starter",
      xp: 10,
      brief: "Read two whole numbers (one per line) and print only the bigger one. They are never equal.",
      hint: "if a > b: print(a) else: print(b)",
      starter: String.raw`# Print the bigger of the two numbers
`,
      tests: [
        { name: "5 and 9", stdin: "5\n9", expect: "9", match: "exact" },
        { name: "Hidden check", stdin: "12\n7", expect: "12", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`a = int(input())
b = int(input())
if a > b:
    print(a)
else:
    print(b)`
    },
    {
      id: "starter-007",
      title: "Word Length",
      chapter: "python-io-strings",
      topics: ["input", "len", "strings"],
      difficulty: "starter",
      xp: 5,
      brief: "Read one word and print how many letters it has.\nExample: Python has 6 letters.",
      hint: "len(\"Python\") is 6 — len() counts the characters of any text.",
      starter: String.raw`# Count the letters
`,
      tests: [
        { name: "Python", stdin: "Python", expect: "6", match: "exact" },
        { name: "Hidden check", stdin: "Hi", expect: "2", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`word = input()
print(len(word))`
    },
    {
      id: "starter-008",
      title: "First Letter",
      chapter: "python-io-strings",
      topics: ["indexing", "strings"],
      difficulty: "starter",
      xp: 5,
      brief: "Read one word and print only its first letter.\nExample: the word Python gives the letter P.",
      hint: "word[0] is the first character of the text.",
      starter: String.raw`# Print just the first letter
`,
      tests: [
        { name: "Python", stdin: "Python", expect: "P", match: "exact" },
        { name: "Hidden check", stdin: "nerdlyy", expect: "n", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`word = input()
print(word[0])`
    },
    {
      id: "starter-009",
      title: "Louder, Please",
      chapter: "python-io-strings",
      topics: ["upper", "strings"],
      difficulty: "starter",
      xp: 5,
      brief: "Read a word and print it in ALL CAPITAL LETTERS.\nExample: hello becomes HELLO.",
      hint: "Every text knows .upper(): print(word.upper())",
      starter: String.raw`# Shout it out
`,
      tests: [
        { name: "hello", stdin: "hello", expect: "HELLO", match: "exact" },
        { name: "Hidden check", stdin: "Nerdlyy", expect: "NERDLYY", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`word = input()
print(word.upper())`
    },
    {
      id: "starter-010",
      title: "Three Times",
      chapter: "python-basics",
      topics: ["multiplication", "strings"],
      difficulty: "starter",
      xp: 5,
      brief: "Read one word and print it three times on one line with no spaces between (repetition with *).\nExample: ha becomes hahaha.",
      hint: "In Python, text * 3 repeats the text three times: word * 3",
      starter: String.raw`# Repeat the word three times
`,
      tests: [
        { name: "ha", stdin: "ha", expect: "hahaha", match: "exact" },
        { name: "Hidden check", stdin: "ok", expect: "okokok", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`word = input()
print(word * 3)`
    },
    {
      id: "starter-011",
      title: "Square Area",
      chapter: "python-basics",
      topics: ["input", "int", "arithmetic"],
      difficulty: "starter",
      xp: 10,
      brief: "Read the side length of a square (a whole number) and print its area.\nExample: side 4 gives area 16.",
      hint: "Area of a square = side × side.",
      starter: String.raw`# side × side
`,
      tests: [
        { name: "Side 4", stdin: "4", expect: "16", match: "exact" },
        { name: "Hidden check", stdin: "9", expect: "81", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`side = int(input())
print(side * side)`
    },
    {
      id: "starter-012",
      title: "Minutes to Hours",
      chapter: "python-basics",
      topics: ["integer division", "arithmetic"],
      difficulty: "starter",
      xp: 10,
      brief: "Read a number of minutes and print how many FULL hours that is (ignore the leftover minutes).\nExample: 130 minutes is 2 full hours.",
      hint: "The // operator divides and rounds down: 130 // 60 is 2.",
      starter: String.raw`# Full hours only — the // operator rounds down
`,
      tests: [
        { name: "130 minutes", stdin: "130", expect: "2", match: "exact" },
        { name: "Hidden check", stdin: "59", expect: "0", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`minutes = int(input())
print(minutes // 60)`
    },
    {
      id: "starter-013",
      title: "Count to Five",
      chapter: "python-loops",
      topics: ["for", "range", "print"],
      difficulty: "starter",
      xp: 10,
      brief: "Print the numbers 1 to 5, each on its own line. A for-loop makes it one short line of code.",
      hint: "range(1, 6) produces 1, 2, 3, 4, 5 — remember the end is never included.",
      starter: String.raw`# One loop, five numbers
`,
      tests: [
        { name: "Basic run", stdin: "", expect: "1\n2\n3\n4\n5", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "1\n2\n3\n4\n5", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`for n in range(1, 6):
    print(n)`
    },
    {
      id: "starter-014",
      title: "Last Digit",
      chapter: "python-basics",
      topics: ["modulo", "arithmetic"],
      difficulty: "starter",
      xp: 10,
      brief: "Read a whole number and print its last digit.\nExample: 471 ends in 1.",
      hint: "The % operator gives the remainder: any number % 10 is its last digit.",
      starter: String.raw`# Grab the last digit with %
`,
      tests: [
        { name: "471", stdin: "471", expect: "1", match: "exact" },
        { name: "Hidden check", stdin: "8", expect: "8", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
print(n % 10)`
    }
  ];
  N.csChallengeChunks = N.csChallengeChunks || [];
  N.csChallengeChunks.push(ITEMS);
})(window.NERDLYY = window.NERDLYY || {});
