/* Nerdlyy CS challenges — Medium tier, part 1 (validated against CPython) */
(function (N) {
  'use strict';
  var ITEMS = [
    {
      id: "medium-001",
      title: "Multiplication Grid",
      chapter: "python-loops",
      topics: ["loops", "nested-loops", "math"],
      difficulty: "medium",
      xp: 20,
      brief: "Read an integer n (1 to 9) and print the n x n multiplication grid: row i holds the products i*1, i*2, ..., i*n. Products on a row are separated by single spaces, one row per line, with no extra text.",
      hint: "Use two nested for loops from 1 to n, collect each row of products as strings, and join each row with single spaces.",
      starter: String.raw`n = int(input())
# TODO: print n rows; row i shows i*1 ... i*n separated by single spaces`,
      tests: [
        { name: "Grid of 3", stdin: "3", expect: "1 2 3\n2 4 6\n3 6 9", match: "exact" },
        { name: "Smallest grid", stdin: "1", expect: "1", match: "exact" },
        { name: "Grid of 5", stdin: "5", expect: "1 2 3 4 5\n2 4 6 8 10\n3 6 9 12 15\n4 8 12 16 20\n5 10 15 20 25", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
for i in range(1, n + 1):
    row = []
    for j in range(1, n + 1):
        row.append(str(i * j))
    print(' '.join(row))`
    },
    {
      id: "medium-002",
      title: "Right-Aligned Stars",
      chapter: "python-loops",
      topics: ["loops", "nested-loops", "patterns"],
      difficulty: "medium",
      xp: 20,
      brief: "Read an integer n (at least 1) and print a right-aligned star triangle with n rows. Row i (counting from 1) contains (n - i) spaces followed by i stars, so the stars form a staircase hugging the right edge.",
      hint: "Each row is a repetition of spaces plus a repetition of stars: think (' ' * (n - i)) + ('*' * i).",
      starter: String.raw`n = int(input())
# TODO: row i has (n - i) spaces then i stars`,
      tests: [
        { name: "Triangle of 4", stdin: "4", expect: "   *\n  **\n ***\n****", match: "exact" },
        { name: "Single star", stdin: "1", expect: "*", match: "exact" },
        { name: "Triangle of 6", stdin: "6", expect: "     *\n    **\n   ***\n  ****\n *****\n******", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
for i in range(1, n + 1):
    print(' ' * (n - i) + '*' * i)`
    },
    {
      id: "medium-003",
      title: "Star Pyramid",
      chapter: "python-loops",
      topics: ["loops", "nested-loops", "patterns"],
      difficulty: "medium",
      xp: 20,
      brief: "Read an integer n (at least 1) and print a centred pyramid of stars with n rows. Row i contains (n - i) leading spaces followed by (2*i - 1) stars, so row widths go 1, 3, 5, ... and every row is centred on the same middle.",
      hint: "Row i needs (n - i) spaces and (2*i - 1) stars; build both with string repetition.",
      starter: String.raw`n = int(input())
# TODO: centred pyramid, row i = (n-i) spaces + (2*i - 1) stars`,
      tests: [
        { name: "Pyramid of 3", stdin: "3", expect: "  *\n ***\n*****", match: "exact" },
        { name: "Single star", stdin: "1", expect: "*", match: "exact" },
        { name: "Pyramid of 5", stdin: "5", expect: "    *\n   ***\n  *****\n *******\n*********", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
for i in range(1, n + 1):
    print(' ' * (n - i) + '*' * (2 * i - 1))`
    },
    {
      id: "medium-004",
      title: "Star Diamond",
      chapter: "python-loops",
      topics: ["loops", "nested-loops", "patterns"],
      difficulty: "medium",
      xp: 20,
      brief: "Read an odd integer n (1 or more) and print a diamond of stars: a centred pyramid with widest row n, then the same shape upside down without repeating the middle. Row widths go 1, 3, 5, ..., n, ..., 5, 3, 1 stars, each row centred with (n - i) // 2 leading spaces.",
      hint: "Print the growing pyramid with a step-2 loop, then a second loop that walks back down from n - 2 to 1.",
      starter: String.raw`n = int(input())
# TODO: growing rows 1..n step 2, then shrinking rows n-2..1 step 2`,
      tests: [
        { name: "Diamond of 5", stdin: "5", expect: "  *\n ***\n*****\n ***\n  *", match: "exact" },
        { name: "Diamond of 1", stdin: "1", expect: "*", match: "exact" },
        { name: "Diamond of 7", stdin: "7", expect: "   *\n  ***\n *****\n*******\n *****\n  ***\n   *", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
for i in range(1, n + 1, 2):
    print(' ' * ((n - i) // 2) + '*' * i)
for i in range(n - 2, 0, -2):
    print(' ' * ((n - i) // 2) + '*' * i)`
    },
    {
      id: "medium-005",
      title: "Repeated Number Triangle",
      chapter: "python-loops",
      topics: ["loops", "nested-loops", "patterns"],
      difficulty: "medium",
      xp: 20,
      brief: "Read an integer n (at least 1) and print a triangle with n rows where row i contains the number i repeated i times, separated by single spaces. Row 1 is 1, row 2 is 2 2, row 3 is 3 3 3, and so on.",
      hint: "Build a list with str(i) repeated i times, then join it with single spaces.",
      starter: String.raw`n = int(input())
# TODO: row i repeats the number i exactly i times`,
      tests: [
        { name: "Triangle of 4", stdin: "4", expect: "1\n2 2\n3 3 3\n4 4 4 4", match: "exact" },
        { name: "Single row", stdin: "1", expect: "1", match: "exact" },
        { name: "Triangle of 6", stdin: "6", expect: "1\n2 2\n3 3 3\n4 4 4 4\n5 5 5 5 5\n6 6 6 6 6 6", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
for i in range(1, n + 1):
    print(' '.join([str(i)] * i))`
    },
    {
      id: "medium-006",
      title: "Floyd's Triangle",
      chapter: "python-loops",
      topics: ["loops", "nested-loops", "patterns"],
      difficulty: "medium",
      xp: 20,
      brief: "Read an integer n (at least 1) and print the first n rows of Floyd's triangle: consecutive counting numbers filled row by row, where row i is one number longer than row i-1 and numbers on a row are separated by single spaces. For n = 4 the rows are 1, then 2 3, then 4 5 6, then 7 8 9 10.",
      hint: "Keep one counter that never resets; the inner loop prints exactly i numbers for row i.",
      starter: String.raw`n = int(input())
# TODO: one running counter, row i consumes i numbers`,
      tests: [
        { name: "Five rows", stdin: "5", expect: "1\n2 3\n4 5 6\n7 8 9 10\n11 12 13 14 15", match: "exact" },
        { name: "Four rows", stdin: "4", expect: "1\n2 3\n4 5 6\n7 8 9 10", match: "exact" },
        { name: "Seven rows", stdin: "7", expect: "1\n2 3\n4 5 6\n7 8 9 10\n11 12 13 14 15\n16 17 18 19 20 21\n22 23 24 25 26 27 28", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
current = 1
for i in range(1, n + 1):
    row = []
    for _ in range(i):
        row.append(str(current))
        current += 1
    print(' '.join(row))`
    },
    {
      id: "medium-007",
      title: "Hollow Square",
      chapter: "python-loops",
      topics: ["loops", "nested-loops", "patterns"],
      difficulty: "medium",
      xp: 20,
      brief: "Read an integer n (at least 1) and print a hollow n x n square of stars: stars on the border, spaces inside. The first and last rows are n stars; every middle row is a star, (n - 2) spaces, then another star. For n = 1 print a single star.",
      hint: "Handle the first and last row with one branch and build the middle rows from three joined pieces.",
      starter: String.raw`n = int(input())
# TODO: full border rows, then middle rows = * + (n-2) spaces + *`,
      tests: [
        { name: "Square of 5", stdin: "5", expect: "*****\n*   *\n*   *\n*   *\n*****", match: "exact" },
        { name: "Single star", stdin: "1", expect: "*", match: "exact" },
        { name: "Square of 7", stdin: "7", expect: "*******\n*     *\n*     *\n*     *\n*     *\n*     *\n*******", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
for i in range(1, n + 1):
    if i == 1 or i == n:
        print('*' * n)
    else:
        print('*' + ' ' * (n - 2) + '*')`
    },
    {
      id: "medium-008",
      title: "Pascal's Triangle",
      chapter: "python-loops",
      topics: ["loops", "nested-loops", "math"],
      difficulty: "medium",
      xp: 20,
      brief: "Read an integer n (at least 1) and print the first n rows of Pascal's triangle. Each row starts and ends with 1, every inner value is the sum of the two values above it, and values on a row are separated by single spaces. Row 1 is 1, row 2 is 1 1, row 3 is 1 2 1.",
      hint: "Keep the previous row in a list; build the next one from 1 plus the pairwise sums plus 1.",
      starter: String.raw`n = int(input())
# TODO: start with row [1]; next row = 1 + pairwise sums + 1`,
      tests: [
        { name: "Five rows", stdin: "5", expect: "1\n1 1\n1 2 1\n1 3 3 1\n1 4 6 4 1", match: "exact" },
        { name: "Single row", stdin: "1", expect: "1", match: "exact" },
        { name: "Six rows", stdin: "6", expect: "1\n1 1\n1 2 1\n1 3 3 1\n1 4 6 4 1\n1 5 10 10 5 1", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
row = [1]
for _ in range(n):
    print(' '.join(map(str, row)))
    row = [1] + [row[j] + row[j + 1] for j in range(len(row) - 1)] + [1]`
    },
    {
      id: "medium-009",
      title: "Digit Sum From 1 to N",
      chapter: "python-loops",
      topics: ["loops", "nested-loops", "numbers"],
      difficulty: "medium",
      xp: 20,
      brief: "Read an integer n (at least 1) and print the total sum of the digits of every number from 1 to n. For n = 12 the total is the digits of 1..9 (which give 45) plus 1+0 plus 1+1 plus 1+2, which makes 51. Print just the number.",
      hint: "Loop over every number and add up its digits with % 10 and // 10, or by walking the string form.",
      starter: String.raw`n = int(input())
# TODO: for each number 1..n, add every one of its digits to a total`,
      tests: [
        { name: "Up to 12", stdin: "12", expect: "51", match: "exact" },
        { name: "Up to 5", stdin: "5", expect: "15", match: "exact" },
        { name: "Up to 100", stdin: "100", expect: "901", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
total = 0
for num in range(1, n + 1):
    for ch in str(num):
        total += int(ch)
print(total)`
    },
    {
      id: "medium-010",
      title: "Checkerboard",
      chapter: "python-loops",
      topics: ["loops", "nested-loops", "patterns"],
      difficulty: "medium",
      xp: 20,
      brief: "Read an integer n (at least 1) and print an n x n checkerboard where the top-left cell is a star. Using 0-based counting, cell (row, column) is a star when row + column is even and a dot (.) otherwise. Cells on a row have no spaces between them.",
      hint: "Use two nested loops and test (i + j) % 2 to choose between * and ., joining each row with an empty separator.",
      starter: String.raw`n = int(input())
# TODO: cell (i, j) is * when (i + j) is even, else .`,
      tests: [
        { name: "Board of 4", stdin: "4", expect: "*.*.\n.*.*\n*.*.\n.*.*", match: "exact" },
        { name: "Single cell", stdin: "1", expect: "*", match: "exact" },
        { name: "Board of 5", stdin: "5", expect: "*.*.*\n.*.*.\n*.*.*\n.*.*.\n*.*.*", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
for i in range(n):
    row = []
    for j in range(n):
        if (i + j) % 2 == 0:
            row.append('*')
        else:
            row.append('.')
    print(''.join(row))`
    },
    {
      id: "medium-011",
      title: "Palindrome Checker",
      chapter: "python-io-strings",
      topics: ["strings", "conditionals"],
      difficulty: "medium",
      xp: 20,
      brief: "Read one line and decide whether it reads the same forwards and backwards when you ignore capital letters and spaces. Print Yes if it is a palindrome and No otherwise. The tests contain only letters, digits and spaces, so no punctuation handling is needed.",
      hint: "Remove the spaces with split and join, lowercase what is left, then compare the string with its reverse using slicing.",
      starter: String.raw`s = input()
# TODO: strip spaces, lowercase, compare with the reversed text`,
      tests: [
        { name: "Two-word palindrome", stdin: "nurses run", expect: "Yes", match: "exact" },
        { name: "Classic long one", stdin: "A man a plan a canal Panama", expect: "Yes", match: "exact" },
        { name: "Not a palindrome", stdin: "hello world", expect: "No", match: "exact", hidden: true },
        { name: "Case is ignored", stdin: "RaceCar", expect: "Yes", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`s = input()
clean = ''.join(s.split()).lower()
if clean == clean[::-1]:
    print('Yes')
else:
    print('No')`
    },
    {
      id: "medium-012",
      title: "Reverse the Word Order",
      chapter: "python-io-strings",
      topics: ["strings", "lists"],
      difficulty: "medium",
      xp: 20,
      brief: "Read one line containing several words and print the same words in reverse order, separated by single spaces. Only the order of the words flips; the letters inside each word stay as they are. A single word is printed unchanged.",
      hint: "Split the line into a list, reverse the list with slicing, and join it back with spaces.",
      starter: String.raw`line = input()
# TODO: split, reverse the word list, join with spaces`,
      tests: [
        { name: "Four words", stdin: "the quick brown fox", expect: "fox brown quick the", match: "exact" },
        { name: "One word", stdin: "Wow", expect: "Wow", match: "exact" },
        { name: "Three words", stdin: "Python is fun", expect: "fun is Python", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`words = input().split()
print(' '.join(words[::-1]))`
    },
    {
      id: "medium-013",
      title: "Vowel, Consonant and Digit Census",
      chapter: "python-io-strings",
      topics: ["strings", "loops"],
      difficulty: "medium",
      xp: 20,
      brief: "Read one line and count three things, treating letters case-insensitively: vowels (a, e, i, o, u), consonants (any other letter) and digits (0 to 9). Every other character is ignored. Print exactly three lines: Vowels: X, then Consonants: Y, then Digits: Z, with the counts in place of X, Y and Z.",
      hint: "Lowercase the line once, then use one loop with membership checks against the vowel string and the isalpha/isdigit methods.",
      starter: String.raw`line = input()
# TODO: count vowels, other letters and digits; print three labelled lines`,
      tests: [
        { name: "Mixed sentence", stdin: "Hello World 123", expect: "Vowels: 3\nConsonants: 7\nDigits: 3", match: "exact" },
        { name: "Caps and digits", stdin: "PYTHON 3.12", expect: "Vowels: 1\nConsonants: 5\nDigits: 3", match: "exact" },
        { name: "Vowel pile", stdin: "AEIOU test", expect: "Vowels: 6\nConsonants: 3\nDigits: 0", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`line = input()
vowels = 0
consonants = 0
digits = 0
for ch in line.lower():
    if ch in 'aeiou':
        vowels += 1
    elif ch.isalpha():
        consonants += 1
    elif ch.isdigit():
        digits += 1
print('Vowels: ' + str(vowels))
print('Consonants: ' + str(consonants))
print('Digits: ' + str(digits))`
    },
    {
      id: "medium-014",
      title: "Title Case Converter",
      chapter: "python-io-strings",
      topics: ["strings", "loops"],
      difficulty: "medium",
      xp: 20,
      brief: "Read one line and print it in title case: split the text into words on spaces, uppercase the first letter of every word, lowercase the rest of that word, then join the words back with single spaces. For example javaScript is FUN becomes Javascript Is Fun.",
      hint: "For each word use w[0].upper() + w[1:].lower(), then join the results with single spaces.",
      starter: String.raw`words = input().split()
# TODO: fix the first letter of each word and rejoin`,
      tests: [
        { name: "Mixed case words", stdin: "javaScript is FUN", expect: "Javascript Is Fun", match: "exact" },
        { name: "Already lower", stdin: "hello world", expect: "Hello World", match: "exact" },
        { name: "Sponge case", stdin: "mY nAmE iS aLI", expect: "My Name Is Ali", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`words = input().split()
result = []
for w in words:
    result.append(w[0].upper() + w[1:].lower())
print(' '.join(result))`
    },
    {
      id: "medium-015",
      title: "Duplicate Character Remover",
      chapter: "python-io-strings",
      topics: ["strings", "loops"],
      difficulty: "medium",
      xp: 20,
      brief: "Read one word (no spaces) and print it with every repeated character removed, keeping only the first occurrence of each character in its original position. Matching is case-sensitive, so M and m count as different characters. For example programming becomes progamin.",
      hint: "Build a new string character by character, only adding a character when it is not already in what you have built.",
      starter: String.raw`s = input()
# TODO: keep the first occurrence of every character`,
      tests: [
        { name: "Repeated letters", stdin: "programming", expect: "progamin", match: "exact" },
        { name: "Simple repeats", stdin: "aabbcc", expect: "abc", match: "exact" },
        { name: "Case-sensitive word", stdin: "Mississippi", expect: "Misp", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`s = input()
result = ''
for ch in s:
    if ch not in result:
        result += ch
print(result)`
    },
    {
      id: "medium-016",
      title: "Caesar Cipher Lite",
      chapter: "python-io-strings",
      topics: ["strings", "math"],
      difficulty: "medium",
      xp: 20,
      brief: "Read an integer shift k (0 to 25) on the first line and a message on the second line. Encrypt the message by shifting every lowercase letter k positions forward in the alphabet, wrapping from z back to a; spaces and any other characters stay unchanged. Print the encrypted message.",
      hint: "Use ord(ch) - ord('a') + k, take % 26, then convert back with chr; leave non-letters as they are.",
      starter: String.raw`k = int(input())
msg = input()
# TODO: shift lowercase letters forward by k, wrap around z`,
      tests: [
        { name: "Shift by 3", stdin: "3\nhello world", expect: "khoor zruog", match: "exact" },
        { name: "Shift by 1 wraps z", stdin: "1\nabc xyz", expect: "bcd yza", match: "exact" },
        { name: "Shift by 25", stdin: "25\ndanger", expect: "czmfdq", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`k = int(input())
msg = input()
out = ''
for ch in msg:
    if 'a' <= ch <= 'z':
        out += chr((ord(ch) - ord('a') + k) % 26 + ord('a'))
    else:
        out += ch
print(out)`
    },
    {
      id: "medium-017",
      title: "Longest Word Finder",
      chapter: "python-io-strings",
      topics: ["strings", "loops"],
      difficulty: "medium",
      xp: 20,
      brief: "Read one line containing several words and print the longest one. If several words share the longest length, print the one that appears first in the sentence. Print only the word itself with nothing else.",
      hint: "Track the best word so far and only replace it when you find a strictly longer one, which keeps the first winner on ties.",
      starter: String.raw`words = input().split()
# TODO: remember the longest word seen so far`,
      tests: [
        { name: "Clear winner", stdin: "I love programming in python", expect: "programming", match: "exact" },
        { name: "Single word", stdin: "hello", expect: "hello", match: "exact" },
        { name: "Tie keeps first", stdin: "a bb cc", expect: "bb", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`words = input().split()
longest = ''
for w in words:
    if len(w) > len(longest):
        longest = w
print(longest)`
    },
    {
      id: "medium-018",
      title: "Word Flipper",
      chapter: "python-io-strings",
      topics: ["strings", "slicing"],
      difficulty: "medium",
      xp: 20,
      brief: "Read one line containing several words and print it back with the letters of each word reversed while the words stay in their original order, separated by single spaces. For example hello world becomes olleh dlrow.",
      hint: "Reverse each word with slicing (w[::-1]) and then join the flipped words with spaces.",
      starter: String.raw`words = input().split()
# TODO: reverse each word, keep the word order`,
      tests: [
        { name: "Two words", stdin: "hello world", expect: "olleh dlrow", match: "exact" },
        { name: "One word", stdin: "abc", expect: "cba", match: "exact" },
        { name: "Three words", stdin: "Python is fun", expect: "nohtyP si nuf", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`words = input().split()
print(' '.join(w[::-1] for w in words))`
    },
    {
      id: "medium-019",
      title: "Prime List",
      chapter: "python-algorithms",
      topics: ["numbers", "loops", "math"],
      difficulty: "medium",
      xp: 20,
      brief: "Read an integer n (2 or more) and print every prime number up to and including n on a single line, separated by single spaces, in increasing order. For n = 20 the answer is 2 3 5 7 11 13 17 19.",
      hint: "For each candidate test divisors from 2 up to its integer square root; collect the survivors and join them.",
      starter: String.raw`n = int(input())
# TODO: collect primes 2..n with trial division, print space-separated`,
      tests: [
        { name: "Primes to 20", stdin: "20", expect: "2 3 5 7 11 13 17 19", match: "exact" },
        { name: "Just 2", stdin: "2", expect: "2", match: "exact" },
        { name: "Primes to 10", stdin: "10", expect: "2 3 5 7", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
primes = []
for num in range(2, n + 1):
    is_prime = True
    d = 2
    while d * d <= num:
        if num % d == 0:
            is_prime = False
            break
        d += 1
    if is_prime:
        primes.append(num)
print(' '.join(map(str, primes)))`
    },
    {
      id: "medium-020",
      title: "Digital Root",
      chapter: "python-basics",
      topics: ["functions", "numbers", "loops"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function digital_root(n) that keeps replacing n by the sum of its digits until only a single digit remains, then returns that digit. For example digital_root(9875) is 2 because 9+8+7+5 is 29, 2+9 is 11 and 1+1 is 2. The probe reads an integer n and prints digital_root(n).",
      hint: "Loop while n is 10 or more: rebuild n as the sum of its digits using % 10 and // 10.",
      starter: String.raw`def digital_root(n):
    ...  # TODO: sum the digits repeatedly until n has one digit, then return it`,
      tests: [
        { name: "9875 collapses to 2", stdin: "9875", expect: "2", match: "exact", probe: "n = int(input())\nprint(digital_root(n))" },
        { name: "9991 collapses to 1", stdin: "9991", expect: "1", match: "exact", probe: "n = int(input())\nprint(digital_root(n))" },
        { name: "Big number", stdin: "99999", expect: "9", match: "exact", hidden: true, probe: "n = int(input())\nprint(digital_root(n))" }
      ],
      probe: null,
      solution: String.raw`def digital_root(n):
    while n >= 10:
        total = 0
        while n > 0:
            total += n % 10
            n //= 10
        n = total
    return n`
    },
    {
      id: "medium-021",
      title: "GCD and LCM",
      chapter: "python-functions",
      topics: ["functions", "math"],
      difficulty: "medium",
      xp: 20,
      brief: "Write two functions: gcd(a, b) returning the greatest common divisor of two positive integers, and lcm(a, b) returning their least common multiple. The probe reads two integers a and b from one line and prints gcd(a, b) then lcm(a, b), each on its own line.",
      hint: "Use the Euclidean loop (a, b = b, a % b) for gcd, then build lcm from a * b // gcd(a, b).",
      starter: String.raw`def gcd(a, b):
    ...  # TODO: Euclidean algorithm

def lcm(a, b):
    ...  # TODO: use gcd(a, b)`,
      tests: [
        { name: "12 and 18", stdin: "12 18", expect: "6\n36", match: "exact", probe: "a, b = map(int, input().split())\nprint(gcd(a, b))\nprint(lcm(a, b))" },
        { name: "Coprime pair", stdin: "7 13", expect: "1\n91", match: "exact", probe: "a, b = map(int, input().split())\nprint(gcd(a, b))\nprint(lcm(a, b))" },
        { name: "48 and 36", stdin: "48 36", expect: "12\n144", match: "exact", hidden: true, probe: "a, b = map(int, input().split())\nprint(gcd(a, b))\nprint(lcm(a, b))" }
      ],
      probe: null,
      solution: String.raw`def gcd(a, b):
    while b:
        a, b = b, a % b
    return a

def lcm(a, b):
    return a * b // gcd(a, b)`
    },
    {
      id: "medium-022",
      title: "Armstrong Number Hunt",
      chapter: "python-algorithms",
      topics: ["numbers", "loops", "math"],
      difficulty: "medium",
      xp: 20,
      brief: "Read two integers a and b (a less than or equal to b) from one line and print every Armstrong number in the range from a to b on one line, separated by single spaces, in increasing order. An Armstrong number equals the sum of its digits each raised to the power of its digit count, so 153 = 1^3 + 5^3 + 3^3. If there are none, print an empty line.",
      hint: "The digit count of n is len(str(n)); raise each digit to that power and compare the sum with n.",
      starter: String.raw`a, b = map(int, input().split())
# TODO: test each n in a..b against the sum of digit**len(str(n))`,
      tests: [
        { name: "Three-digit range", stdin: "100 500", expect: "153 370 371 407", match: "exact" },
        { name: "Single number range", stdin: "153 153", expect: "153", match: "exact" },
        { name: "One-digit range", stdin: "1 10", expect: "1 2 3 4 5 6 7 8 9", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`a, b = map(int, input().split())
result = []
for n in range(a, b + 1):
    digits = str(n)
    power = len(digits)
    total = 0
    for ch in digits:
        total += int(ch) ** power
    if total == n:
        result.append(n)
print(' '.join(map(str, result)))`
    },
    {
      id: "medium-023",
      title: "Perfect Number Search",
      chapter: "python-algorithms",
      topics: ["numbers", "loops", "math"],
      difficulty: "medium",
      xp: 20,
      brief: "Read two integers a and b (a less than or equal to b) from one line and print every perfect number in the range from a to b on one line, separated by single spaces, in increasing order. A perfect number equals the sum of its proper divisors, e.g. 6 = 1 + 2 + 3.",
      hint: "Sum the divisors of n from 1 up to n // 2, then compare with n; the first perfect numbers are 6, 28 and 496.",
      starter: String.raw`a, b = map(int, input().split())
# TODO: sum proper divisors of each n in a..b and keep the matches`,
      tests: [
        { name: "Up to 100", stdin: "1 100", expect: "6 28", match: "exact" },
        { name: "Narrow range", stdin: "20 30", expect: "28", match: "exact" },
        { name: "Up to 500", stdin: "1 500", expect: "6 28 496", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`a, b = map(int, input().split())
result = []
for n in range(a, b + 1):
    total = 0
    for d in range(1, n // 2 + 1):
        if n % d == 0:
            total += d
    if total == n:
        result.append(n)
print(' '.join(map(str, result)))`
    },
    {
      id: "medium-024",
      title: "Binary and Hex Report",
      chapter: "python-algorithms",
      topics: ["numbers", "math"],
      difficulty: "medium",
      xp: 20,
      brief: "Read a positive integer n and print its representation in two bases: the first line is Binary: X with the binary digits and no 0b prefix, and the second line is Hex: Y with uppercase hexadecimal digits and no 0x prefix.",
      hint: "You can build the digits with repeated // and %, or use format(n, 'b') and format(n, 'X').",
      starter: String.raw`n = int(input())
# TODO: print Binary: ... and Hex: ... lines`,
      tests: [
        { name: "255", stdin: "255", expect: "Binary: 11111111\nHex: FF", match: "exact" },
        { name: "10", stdin: "10", expect: "Binary: 1010\nHex: A", match: "exact" },
        { name: "64", stdin: "64", expect: "Binary: 1000000\nHex: 40", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
print('Binary: ' + format(n, 'b'))
print('Hex: ' + format(n, 'X'))`
    },
    {
      id: "medium-025",
      title: "Collatz Step Counter",
      chapter: "python-algorithms",
      topics: ["numbers", "loops"],
      difficulty: "medium",
      xp: 20,
      brief: "Read a positive integer n and count how many Collatz steps it needs to reach 1: repeatedly replace n by n / 2 when it is even and by 3n + 1 when it is odd, counting every replacement. For n = 6 the chain is 6, 3, 10, 5, 16, 8, 4, 2, 1, which is 8 steps. Print just the step count.",
      hint: "Use a while loop that stops when n == 1 and counts each halving or 3n+1 move; n = 1 needs 0 steps.",
      starter: String.raw`n = int(input())
# TODO: count halvings and 3n+1 jumps until n becomes 1`,
      tests: [
        { name: "Six takes 8 steps", stdin: "6", expect: "8", match: "exact" },
        { name: "Already one", stdin: "1", expect: "0", match: "exact" },
        { name: "Twenty-seven", stdin: "27", expect: "111", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
steps = 0
while n != 1:
    if n % 2 == 0:
        n //= 2
    else:
        n = 3 * n + 1
    steps += 1
print(steps)`
    },
    {
      id: "medium-026",
      title: "Prime Factorizer",
      chapter: "python-algorithms",
      topics: ["functions", "numbers", "loops"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function prime_factors(n) that returns a list of the prime factors of n in increasing order, with each factor repeated as many times as it divides n. The probe reads an integer n (2 or more) and prints the factors separated by single spaces, so prime_factors(60) prints 2 2 3 5.",
      hint: "Divide out 2 while you can, then try odd divisors up to the square root of what is left; whatever remains above 1 is itself prime.",
      starter: String.raw`def prime_factors(n):
    ...  # TODO: return the ascending list of prime factors of n`,
      tests: [
        { name: "Factor 60", stdin: "60", expect: "2 2 3 5", match: "exact", probe: "n = int(input())\nprint(' '.join(map(str, prime_factors(n))))" },
        { name: "Factor 100", stdin: "100", expect: "2 2 5 5", match: "exact", probe: "n = int(input())\nprint(' '.join(map(str, prime_factors(n))))" },
        { name: "Prime input", stdin: "97", expect: "97", match: "exact", hidden: true, probe: "n = int(input())\nprint(' '.join(map(str, prime_factors(n))))" }
      ],
      probe: null,
      solution: String.raw`def prime_factors(n):
    factors = []
    d = 2
    while d * d <= n:
        while n % d == 0:
            factors.append(d)
            n //= d
        d += 1
    if n > 1:
        factors.append(n)
    return factors`
    },
    {
      id: "medium-027",
      title: "Second Largest",
      chapter: "python-data-structures",
      topics: ["functions", "lists"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function second_largest(nums) that takes a list of integers and returns the second largest distinct value, or None when the list has fewer than two distinct values. The probe reads a list of integers from one line and prints second_largest(nums), so repeated maximums are ignored.",
      hint: "Track the best and second-best values in one loop, and remember to skip values equal to the current best.",
      starter: String.raw`def second_largest(nums):
    ...  # TODO: return the second largest distinct value or None`,
      tests: [
        { name: "Duplicate max", stdin: "10 4 19 19 7", expect: "10", match: "exact", probe: "nums = list(map(int, input().split()))\nprint(second_largest(nums))" },
        { name: "Two values", stdin: "1 2", expect: "1", match: "exact", probe: "nums = list(map(int, input().split()))\nprint(second_largest(nums))" },
        { name: "All equal", stdin: "5 5 5", expect: "None", match: "exact", hidden: true, probe: "nums = list(map(int, input().split()))\nprint(second_largest(nums))" },
        { name: "Negatives", stdin: "-3 -1 -7", expect: "-3", match: "exact", hidden: true, probe: "nums = list(map(int, input().split()))\nprint(second_largest(nums))" }
      ],
      probe: null,
      solution: String.raw`def second_largest(nums):
    best = None
    second = None
    for n in nums:
        if best is None or n > best:
            second = best
            best = n
        elif n != best and (second is None or n > second):
            second = n
    return second`
    },
    {
      id: "medium-028",
      title: "Min and Max Without Builtins",
      chapter: "python-data-structures",
      topics: ["lists", "loops"],
      difficulty: "medium",
      xp: 20,
      brief: "Read a list of integers from one line and find the smallest and largest values using your own single loop; the min() and max() functions are not allowed. Print Min: X on the first line and Max: Y on the second, where X and Y are the values you found.",
      hint: "Start both trackers at the first element, then compare each following element against both of them.",
      starter: String.raw`nums = list(map(int, input().split()))
# TODO: track smallest and largest yourself; no min() or max()`,
      tests: [
        { name: "Mixed values", stdin: "3 9 -2 7", expect: "Min: -2\nMax: 9", match: "exact" },
        { name: "All equal", stdin: "5 5 5", expect: "Min: 5\nMax: 5", match: "exact" },
        { name: "Single value", stdin: "42", expect: "Min: 42\nMax: 42", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`nums = list(map(int, input().split()))
mn = nums[0]
mx = nums[0]
for n in nums[1:]:
    if n < mn:
        mn = n
    if n > mx:
        mx = n
print('Min: ' + str(mn))
print('Max: ' + str(mx))`
    }
  ];
  N.csChallengeChunks = N.csChallengeChunks || [];
  N.csChallengeChunks.push(ITEMS);
})(window.NERDLYY = window.NERDLYY || {});
