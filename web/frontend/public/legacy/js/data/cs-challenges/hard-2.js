/* Nerdlyy CS challenges — Hard tier, part 2 (validated against CPython) */
(function (N) {
  'use strict';
  var ITEMS = [
    {
      id: "hard-021",
      title: "Tower of Hanoi Moves",
      chapter: "python-functions",
      topics: ["recursion", "simulation"],
      difficulty: "hard",
      xp: 40,
      brief: "Solve the Tower of Hanoi for n disks (n <= 4) stacked on rod A, moving them all to rod C using rod B as the spare: one disk at a time, never a bigger disk on a smaller one. Print every move in order as `Move disk D from X to Y`, then print `Total moves: K` where K is 2^n - 1. Disk 1 is the smallest.",
      hint: "To move n disks from X to Y, first move n-1 disks onto the spare rod, then move disk n, then move the n-1 back on top. Collect move strings in a list as you recurse.",
      starter: String.raw`# Tower of Hanoi — print every move, then the total.
moves = []

def hanoi(k, src, dst, aux):
    ...

n = int(input())
hanoi(n, "A", "C", "B")
for m in moves:
    print(m)
`,
      tests: [
        { name: "Two disks", stdin: "2\n", expect: "Move disk 1 from A to B\nMove disk 2 from A to C\nMove disk 1 from B to C\nTotal moves: 3", match: "exact" },
        { name: "One disk", stdin: "1\n", expect: "Move disk 1 from A to C\nTotal moves: 1", match: "exact" },
        { name: "Three disks", stdin: "3\n", expect: "Move disk 1 from A to C\nMove disk 2 from A to B\nMove disk 1 from C to B\nMove disk 3 from A to C\nMove disk 1 from B to A\nMove disk 2 from B to C\nMove disk 1 from A to C\nTotal moves: 7", hidden: true },
        { name: "Four disks", stdin: "4\n", expect: "Move disk 1 from A to B\nMove disk 2 from A to C\nMove disk 1 from B to C\nMove disk 3 from A to B\nMove disk 1 from C to A\nMove disk 2 from C to B\nMove disk 1 from A to B\nMove disk 4 from A to C\nMove disk 1 from B to C\nMove disk 2 from B to A\nMove disk 1 from C to A\nMove disk 3 from B to C\nMove disk 1 from A to B\nMove disk 2 from A to C\nMove disk 1 from B to C\nTotal moves: 15", hidden: true }
      ],
      probe: null,
      solution: String.raw`moves = []

def hanoi(k, src, dst, aux):
    if k == 0:
        return
    hanoi(k - 1, src, aux, dst)
    moves.append(f"Move disk {k} from {src} to {dst}")
    hanoi(k - 1, aux, dst, src)

n = int(input())
hanoi(n, "A", "C", "B")
for m in moves:
    print(m)
print(f"Total moves: {len(moves)}")
`
    },
    {
      id: "hard-022",
      title: "Recursive Fast Power",
      chapter: "python-functions",
      topics: ["recursion", "math"],
      difficulty: "hard",
      xp: 40,
      brief: "Implement `def power(a, b):` that returns a raised to the non-negative integer b using recursive fast exponentiation: square the half-exponent result and add one extra factor of a when b is odd (a naive recursion that multiplies b times also fits the limits, but the halving way is the point). The grader's driver reads T, then T lines of `a b`, and prints one result per line. a may be negative.",
      hint: "power(a, 0) is 1; otherwise compute power(a, b // 2) once, square it, and multiply by a again only if b is odd.",
      starter: String.raw`# Fast exponentiation by halving.
def power(a, b):
    # b == 0 -> 1; square the half-result; fix odd exponents
    ...
`,
      tests: [
        { name: "Powers of two and zero exponent", stdin: "2\n2 10\n5 0\n", expect: "1024\n1", match: "exact" },
        { name: "Small odd exponent", stdin: "1\n7 3\n", expect: "343", match: "exact" },
        { name: "Big exponents", stdin: "2\n3 7\n2 62\n", expect: "2187\n4611686018427387904", hidden: true },
        { name: "Negative base", stdin: "1\n-2 5\n", expect: "-32", hidden: true }
      ],
      probe: String.raw`t = int(input())
for _ in range(t):
    a, b = map(int, input().split())
    print(power(a, b))
`,
      solution: String.raw`def power(a, b):
    if b == 0:
        return 1
    half = power(a, b // 2)
    if b % 2 == 0:
        return half * half
    return half * half * a
`
    },
    {
      id: "hard-023",
      title: "Recursive Binary Search",
      chapter: "python-functions",
      topics: ["recursion", "searching", "binary-search"],
      difficulty: "hard",
      xp: 40,
      brief: "Implement `def bsearch(arr, target, lo, hi):` that recursively binary searches the sorted list arr for target within indexes lo..hi and returns the index where it is found, or -1 if it is absent. The grader's driver reads n, then the n sorted values on one line, then the target, and prints the returned index.",
      hint: "Base case: lo > hi means the target is not there. Otherwise compare arr[mid] and recurse into whichever half could still contain it.",
      starter: String.raw`# Binary search, written recursively.
def bsearch(arr, target, lo, hi):
    # lo > hi -> absent; otherwise recurse into one half
    ...
`,
      tests: [
        { name: "Middle hit", stdin: "9\n2 5 8 12 16 23 38 56 72\n23\n", expect: "5", match: "exact" },
        { name: "First element", stdin: "6\n1 3 5 7 9 11\n1\n", expect: "0", match: "exact" },
        { name: "Last element", stdin: "6\n1 3 5 7 9 11\n11\n", expect: "5", hidden: true },
        { name: "Miss", stdin: "9\n2 5 8 12 16 23 38 56 72\n70\n", expect: "-1", hidden: true }
      ],
      probe: String.raw`n = int(input())
arr = list(map(int, input().split()))
target = int(input())
print(bsearch(arr, target, 0, n - 1))
`,
      solution: String.raw`def bsearch(arr, target, lo, hi):
    if lo > hi:
        return -1
    mid = (lo + hi) // 2
    if arr[mid] == target:
        return mid
    if arr[mid] < target:
        return bsearch(arr, target, mid + 1, hi)
    return bsearch(arr, target, lo, mid - 1)
`
    },
    {
      id: "hard-024",
      title: "Fibonacci Call Counter",
      chapter: "python-functions",
      topics: ["recursion", "analysis"],
      difficulty: "hard",
      xp: 40,
      brief: "Consider the naive recursion fib(n) that returns 1 when n <= 1 and otherwise fib(n-1) + fib(n-2). Implement `def fib_calls(n):` that returns how many times fib gets called in total when computing fib(n) that way, including the very first call — without ever defining fib itself. The pattern: fib_calls(0) and fib_calls(1) are 1, and fib_calls(n) = fib_calls(n-1) + fib_calls(n-2) + 1. The grader's driver reads T, then T values n (0 <= n <= 25), and prints one answer per line.",
      hint: "Counting calls mirrors fib itself: one call for the current n plus everything the two sub-calls make. Write the recurrence and trust it.",
      starter: String.raw`# How many calls does naive fib make?
def fib_calls(n):
    # n <= 1 -> 1 call; otherwise add the two sub-calls plus this one
    ...
`,
      tests: [
        { name: "Small cases", stdin: "3\n0\n1\n5\n", expect: "1\n1\n15", match: "exact" },
        { name: "Eight", stdin: "1\n8\n", expect: "67", match: "exact" },
        { name: "Ten and twenty", stdin: "2\n10\n20\n", expect: "177\n21891", hidden: true },
        { name: "Twenty-five", stdin: "1\n25\n", expect: "242785", hidden: true }
      ],
      probe: String.raw`t = int(input())
for _ in range(t):
    print(fib_calls(int(input())))
`,
      solution: String.raw`def fib_calls(n):
    if n <= 1:
        return 1
    return fib_calls(n - 1) + fib_calls(n - 2) + 1
`
    },
    {
      id: "hard-025",
      title: "Matrix Addition",
      chapter: "python-data-structures",
      topics: ["matrices", "lists"],
      difficulty: "hard",
      xp: 40,
      brief: "Add two r x c integer matrices. Line 1 holds r and c; the next r lines hold matrix A (c numbers each); the final r lines hold matrix B the same way. Print the sum matrix as r lines with the numbers on each row separated by single spaces.",
      hint: "Read both matrices into lists of lists first; the output value at (i, j) is just a[i][j] + b[i][j].",
      starter: String.raw`# Add two matrices.
r, c = map(int, input().split())
a = [list(map(int, input().split())) for _ in range(r)]
b = [list(map(int, input().split())) for _ in range(r)]

# print a[i][j] + b[i][j], row by row
`,
      tests: [
        { name: "Two by two", stdin: "2 2\n1 2\n3 4\n5 6\n7 8\n", expect: "6 8\n10 12", match: "exact" },
        { name: "Single row", stdin: "1 4\n5 5 5 5\n-5 0 5 10\n", expect: "0 5 10 15", match: "exact" },
        { name: "Three by three with negatives", stdin: "3 3\n1 -2 3\n4 5 -6\n-7 8 9\n9 8 -7\n-6 5 4\n3 -2 1\n", expect: "10 6 -4\n-2 10 -2\n-4 6 10", hidden: true }
      ],
      probe: null,
      solution: String.raw`r, c = map(int, input().split())
a = [list(map(int, input().split())) for _ in range(r)]
b = [list(map(int, input().split())) for _ in range(r)]
for i in range(r):
    print(" ".join(str(a[i][j] + b[i][j]) for j in range(c)))
`
    },
    {
      id: "hard-026",
      title: "Matrix Multiplication",
      chapter: "python-data-structures",
      topics: ["matrices", "lists"],
      difficulty: "hard",
      xp: 40,
      brief: "Multiply two matrices. Line 1 holds r1 and c1 followed by r1 rows of matrix A; then a line with r2 and c2 followed by r2 rows of matrix B; c1 always equals r2. Print the product A x B as r1 lines of c2 space-separated numbers, where entry (i, j) is the dot product of row i of A with column j of B.",
      hint: "Three nested loops: i over rows of A, j over columns of B, k over the shared dimension, accumulating a[i][k] * b[k][j].",
      starter: String.raw`# Matrix product — triple loop.
r1, c1 = map(int, input().split())
a = [list(map(int, input().split())) for _ in range(r1)]
r2, c2 = map(int, input().split())
b = [list(map(int, input().split())) for _ in range(r2)]

# entry (i, j) = sum over k of a[i][k] * b[k][j]
`,
      tests: [
        { name: "Rectangular product", stdin: "2 3\n1 2 3\n4 5 6\n3 2\n7 8\n9 10\n11 12\n", expect: "58 64\n139 154", match: "exact" },
        { name: "Row times column", stdin: "1 2\n2 3\n2 1\n4\n5\n", expect: "23", match: "exact" },
        { name: "Identity check", stdin: "2 2\n3 1\n2 4\n2 2\n1 0\n0 1\n", expect: "3 1\n2 4", hidden: true },
        { name: "Three by three", stdin: "3 3\n1 2 3\n4 5 6\n7 8 9\n3 3\n9 8 7\n6 5 4\n3 2 1\n", expect: "30 24 18\n84 69 54\n138 114 90", hidden: true }
      ],
      probe: null,
      solution: String.raw`r1, c1 = map(int, input().split())
a = [list(map(int, input().split())) for _ in range(r1)]
r2, c2 = map(int, input().split())
b = [list(map(int, input().split())) for _ in range(r2)]
for i in range(r1):
    row = []
    for j in range(c2):
        s = 0
        for k in range(c1):
            s += a[i][k] * b[k][j]
        row.append(s)
    print(" ".join(map(str, row)))
`
    },
    {
      id: "hard-027",
      title: "Transpose and Trace",
      chapter: "python-data-structures",
      topics: ["matrices", "lists"],
      difficulty: "hard",
      xp: 40,
      brief: "Read a square n x n matrix: line 1 is n, then n lines of n numbers each. First print the transpose — n lines where line j contains column j of the original, numbers space-separated — then print exactly `Trace: T` where T is the sum of the main-diagonal elements.",
      hint: "Element (i, j) of the transpose is element (j, i) of the original; the trace only needs the diagonal cells m[i][i].",
      starter: String.raw`# Transpose, then trace.
n = int(input())
m = [list(map(int, input().split())) for _ in range(n)]

# line j of the transpose is column j of m
`,
      tests: [
        { name: "Two by two", stdin: "2\n1 2\n3 4\n", expect: "1 3\n2 4\nTrace: 5", match: "exact" },
        { name: "Negative entries", stdin: "2\n5 -1\n3 7\n", expect: "5 3\n-1 7\nTrace: 12", match: "exact" },
        { name: "Three by three diagonal", stdin: "3\n1 0 0\n0 2 0\n0 0 3\n", expect: "1 0 0\n0 2 0\n0 0 3\nTrace: 6", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
m = [list(map(int, input().split())) for _ in range(n)]
for j in range(n):
    print(" ".join(str(m[i][j]) for i in range(n)))
print(f"Trace: {sum(m[i][i] for i in range(n))}")
`
    },
    {
      id: "hard-028",
      title: "Prefix Sum Queries",
      chapter: "python-data-structures",
      topics: ["lists", "prefix-sums"],
      difficulty: "hard",
      xp: 40,
      brief: "Read a list of n integers, then answer q range-sum queries the fast way. Line 1 is n, line 2 holds the n values, line 3 is q, then each of q lines holds `l r` (0-based, inclusive). Build a prefix-sum table once so every query is O(1), and print one integer per query: the sum of the elements from index l to r.",
      hint: "Build pre where pre[i] is the sum of the first i elements; then the range l..r is pre[r + 1] - pre[l].",
      starter: String.raw`# Range sums the fast way.
n = int(input())
arr = list(map(int, input().split()))

pre = [0] * (n + 1)
# fill pre, then answer each query in O(1)
`,
      tests: [
        { name: "Whole range and slices", stdin: "6\n2 4 6 8 10 12\n3\n0 5\n1 3\n2 2\n", expect: "42\n18\n6", match: "exact" },
        { name: "Negative numbers", stdin: "4\n-1 -2 -3 -4\n2\n0 1\n1 3\n", expect: "-3\n-9", match: "exact" },
        { name: "Ones everywhere", stdin: "5\n1 1 1 1 1\n2\n0 4\n3 4\n", expect: "5\n2", hidden: true },
        { name: "Single element", stdin: "1\n42\n1\n0 0\n", expect: "42", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
arr = list(map(int, input().split()))
pre = [0] * (n + 1)
for i in range(n):
    pre[i + 1] = pre[i] + arr[i]
q = int(input())
for _ in range(q):
    l, r = map(int, input().split())
    print(pre[r + 1] - pre[l])
`
    },
    {
      id: "hard-029",
      title: "Two Sum Indices",
      chapter: "python-data-structures",
      topics: ["lists", "dicts", "searching"],
      difficulty: "hard",
      xp: 40,
      brief: "Implement `def two_sum(nums, target):` that returns a list [i, j] with i < j such that nums[i] + nums[j] equals target; every test has exactly one such pair. A single pass with a dict of seen value -> index is enough. The grader's driver reads n, then the n integers on one line, then the target, and prints the two indices space-separated.",
      hint: "Walk once, and before storing each value check whether target - value has been seen already; if so, you have your pair.",
      starter: String.raw`# One pass, one dict.
def two_sum(nums, target):
    # remember value -> index as you go
    ...
`,
      tests: [
        { name: "Classic pair", stdin: "4\n2 7 11 15\n9\n", expect: "0 1", match: "exact" },
        { name: "Pair at the end", stdin: "3\n3 2 4\n6\n", expect: "1 2", match: "exact" },
        { name: "Duplicate values", stdin: "2\n3 3\n6\n", expect: "0 1", hidden: true },
        { name: "All negative", stdin: "5\n-1 -2 -3 -4 -5\n-8\n", expect: "2 4", hidden: true }
      ],
      probe: String.raw`n = int(input())
nums = list(map(int, input().split()))
target = int(input())
i, j = two_sum(nums, target)
print(i, j)
`,
      solution: String.raw`def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
    return []
`
    },
    {
      id: "hard-030",
      title: "Flatten the Nest",
      chapter: "python-data-structures",
      topics: ["lists", "recursion"],
      difficulty: "hard",
      xp: 40,
      brief: "Implement `def flatten(items):` that takes a list whose elements may themselves be lists nested to any depth (the innermost values are integers) and returns one flat list in left-to-right order. The grader's driver reads a single line holding a bracketed nested list such as [1 2 [3 [4 5] 6] 7] — integers separated by spaces, empty groups [ ] allowed — builds the nested structure for you, and prints your flattened list space-separated.",
      hint: "Think recursively: for each element, if it is a list, extend the result with flatten(element); otherwise append it. isinstance(x, list) is your friend.",
      starter: String.raw`# Flatten lists nested to any depth.
def flatten(items):
    # list elements: recurse; anything else: append
    ...
`,
      tests: [
        { name: "One level of nesting", stdin: "[1 2 [3 4] 5]\n", expect: "1 2 3 4 5", match: "exact" },
        { name: "Empty subgroup", stdin: "[[10 20] 30 [] 40]\n", expect: "10 20 30 40", match: "exact" },
        { name: "Five levels deep", stdin: "[1 [2 [3 [4 [5]]]]]\n", expect: "1 2 3 4 5", hidden: true },
        { name: "Negative numbers", stdin: "[-1 [-2 3] 4]\n", expect: "-1 -2 3 4", hidden: true }
      ],
      probe: String.raw`def _build(tokens, i):
    items = []
    i += 1
    while tokens[i] != "]":
        if tokens[i] == "[":
            sub, i = _build(tokens, i)
            items.append(sub)
        else:
            items.append(int(tokens[i]))
            i += 1
    return items, i + 1

line = input().replace("[", "[ ").replace("]", " ]")
nested, _ = _build(line.split(), 0)
print(" ".join(map(str, flatten(nested))))
`,
      solution: String.raw`def flatten(items):
    flat = []
    for x in items:
        if isinstance(x, list):
            flat.extend(flatten(x))
        else:
            flat.append(x)
    return flat
`
    },
    {
      id: "hard-031",
      title: "Group by First Letter",
      chapter: "python-data-structures",
      topics: ["dicts", "strings", "grouping"],
      difficulty: "hard",
      xp: 40,
      brief: "Read n lowercase words (line 1 is n, then one word per line) and group them by their first letter. Print one line per group, the first letters in alphabetical order, each formatted `letter: w1 w2 ...` — the letter, a colon, a space, then the group's words sorted alphabetically. Duplicate words are kept in the output.",
      hint: "A dict of lists keyed by the first letter does the grouping; remember sorted() both for the letters and for each word list.",
      starter: String.raw`# Group words by their first letter.
n = int(input())
groups = {}
for _ in range(n):
    w = input().strip()
    # file w under w[0]

# print each group: letter first, then its sorted words
`,
      tests: [
        { name: "Three groups", stdin: "6\napple\nbanana\navocado\ncherry\nblueberry\napricot\n", expect: "a: apple apricot avocado\nb: banana blueberry\nc: cherry", match: "exact" },
        { name: "Duplicates kept", stdin: "3\nant\nant\nbee\n", expect: "a: ant ant\nb: bee", match: "exact" },
        { name: "Two groups", stdin: "4\nkite\nking\nlion\nkiwi\n", expect: "k: king kite kiwi\nl: lion", hidden: true },
        { name: "Lone word", stdin: "1\nzebra\n", expect: "z: zebra", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
groups = {}
for _ in range(n):
    w = input().strip()
    groups.setdefault(w[0], []).append(w)
for letter in sorted(groups):
    print(f"{letter}: " + " ".join(sorted(groups[letter])))
`
    },
    {
      id: "hard-032",
      title: "Dictionary Inversion",
      chapter: "python-data-structures",
      topics: ["dicts", "tuples"],
      difficulty: "hard",
      xp: 40,
      brief: "Implement `def invert(d):` that turns a dict mapping key -> value into a dict mapping value -> sorted list of the keys that had that value. The grader's driver reads n, then n lines of `key value` where value is an integer, then prints the inverted dict as one line per value in ascending value order: `V: k1 k2 ...` with the keys sorted alphabetically.",
      hint: "setdefault is the neat way to grow a list inside a dict — one pass to collect the keys, one pass to sort each list.",
      starter: String.raw`# Value -> list of keys.
def invert(d):
    # collect keys per value, then sort each list
    ...
`,
      tests: [
        { name: "Shared values", stdin: "4\nali 10\nsara 20\nbilal 10\nnoor 20\n", expect: "10: ali bilal\n20: noor sara", match: "exact" },
        { name: "Single entry", stdin: "1\na 7\n", expect: "7: a", match: "exact" },
        { name: "Everyone equal", stdin: "3\nx 5\ny 5\nz 5\n", expect: "5: x y z", hidden: true },
        { name: "Several values", stdin: "5\npear 2\nplum 1\npeach 2\nfig 3\ndate 1\n", expect: "1: date plum\n2: peach pear\n3: fig", hidden: true }
      ],
      probe: String.raw`n = int(input())
d = {}
for _ in range(n):
    parts = input().split()
    d[parts[0]] = int(parts[1])
inv = invert(d)
for v in sorted(inv):
    print(f"{v}: " + " ".join(inv[v]))
`,
      solution: String.raw`def invert(d):
    inv = {}
    for key, value in d.items():
        inv.setdefault(value, []).append(key)
    for value in inv:
        inv[value].sort()
    return inv
`
    },
    {
      id: "hard-033",
      title: "Most Frequent Value",
      chapter: "python-data-structures",
      topics: ["dicts", "counting"],
      difficulty: "hard",
      xp: 40,
      brief: "Implement `def most_frequent(nums):` that returns the value occurring most often in the list; if several values tie for the highest count, return the smallest one. The grader's driver reads n, then the n integers on one line, and prints the answer.",
      hint: "Count with a dict, then scan the keys in sorted order keeping the first one whose count is strictly greater than the best so far.",
      starter: String.raw`# Most frequent, ties to the smallest.
def most_frequent(nums):
    # count, then scan keys in sorted order
    ...
`,
      tests: [
        { name: "Clear winner", stdin: "7\n1 3 2 3 4 3 2\n", expect: "3", match: "exact" },
        { name: "Single value", stdin: "1\n7\n", expect: "7", match: "exact" },
        { name: "Majority of fours", stdin: "6\n5 5 4 4 4 1\n", expect: "4", hidden: true },
        { name: "Tie picks the smallest", stdin: "4\n2 2 3 3\n", expect: "2", hidden: true }
      ],
      probe: String.raw`n = int(input())
nums = list(map(int, input().split()))
print(most_frequent(nums))
`,
      solution: String.raw`def most_frequent(nums):
    counts = {}
    for x in nums:
        counts[x] = counts.get(x, 0) + 1
    best = None
    best_count = 0
    for x in sorted(counts):
        if counts[x] > best_count:
            best = x
            best_count = counts[x]
    return best
`
    },
    {
      id: "hard-034",
      title: "Common Ground",
      chapter: "python-data-structures",
      topics: ["sets", "lists"],
      difficulty: "hard",
      xp: 40,
      brief: "Implement `def common_elements(lists):` that takes a list of k lists and returns the sorted list of values that appear in every one of them, each reported once. The grader's driver reads k, then k lines each starting with the sublist length m followed by m integers, and prints the result space-separated — or `None` (capital N) if the lists share nothing.",
      hint: "Start from set(lists[0]) and intersect the remaining sets one by one; sorted() at the end tidies the order.",
      starter: String.raw`# Values present in every list.
def common_elements(lists):
    # start from set(lists[0]) and intersect the rest
    ...
`,
      tests: [
        { name: "Two shared values", stdin: "3\n4 1 2 3 4\n2 2 3 5\n3 3 2 2\n", expect: "2 3", match: "exact" },
        { name: "Triple fives", stdin: "3\n3 5 5 5\n1 5\n2 5 5\n", expect: "5", match: "exact" },
        { name: "Nothing in common", stdin: "2\n3 1 2 3\n3 4 5 6\n", expect: "None", hidden: true },
        { name: "Negatives count too", stdin: "4\n3 -1 0 2\n3 0 -1 7\n3 0 -1 -1\n3 9 0 -1\n", expect: "-1 0", hidden: true }
      ],
      probe: String.raw`k = int(input())
lists = []
for _ in range(k):
    parts = list(map(int, input().split()))
    lists.append(parts[1:])
result = common_elements(lists)
print(" ".join(map(str, result)) if result else "None")
`,
      solution: String.raw`def common_elements(lists):
    common = set(lists[0])
    for lst in lists[1:]:
        common &= set(lst)
    return sorted(common)
`
    },
    {
      id: "hard-035",
      title: "Attendance Tracker",
      chapter: "python-data-structures",
      topics: ["dicts", "counting"],
      difficulty: "hard",
      xp: 40,
      brief: "Process n attendance records (line 1 is n, then n lines of `name P` or `name A`). For every student print exactly `name P/T` — present days out of total records — sorted by student name. Then print `Defaulters: ...` listing, in name order, every student with at least one absence separated by spaces, or `Defaulters: none` if everybody was always present.",
      hint: "One dict mapping name to [present, total] handles everything; compute the defaulters line in a second pass over the sorted names.",
      starter: String.raw`# Attendance: name -> [present, total].
n = int(input())
data = {}
for _ in range(n):
    name, status = input().split()
    # update the counters

# report sorted by name, then the defaulters line
`,
      tests: [
        { name: "Two students slip up", stdin: "6\nAli P\nSara A\nAli A\nSara P\nAli P\nOmar P\n", expect: "Ali 2/3\nOmar 1/1\nSara 1/2\nDefaulters: Ali Sara", match: "exact" },
        { name: "Everyone present", stdin: "3\nA P\nB P\nC P\n", expect: "A 1/1\nB 1/1\nC 1/1\nDefaulters: none", match: "exact" },
        { name: "Two defaulters", stdin: "4\nX A\nY A\nX P\nY P\n", expect: "X 1/2\nY 1/2\nDefaulters: X Y", hidden: true },
        { name: "Same student all week", stdin: "5\nZ A\nZ A\nZ A\nZ P\nZ A\n", expect: "Z 1/5\nDefaulters: Z", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
data = {}
for _ in range(n):
    name, status = input().split()
    if name not in data:
        data[name] = [0, 0]
    data[name][1] += 1
    if status == "P":
        data[name][0] += 1
for name in sorted(data):
    p, t = data[name]
    print(f"{name} {p}/{t}")
defaulters = [name for name in sorted(data) if data[name][0] < data[name][1]]
print("Defaulters: " + (" ".join(defaulters) if defaulters else "none"))
`
    },
    {
      id: "hard-036",
      title: "Grade Report Card",
      chapter: "python-data-analysis",
      topics: ["analysis", "sorting"],
      difficulty: "hard",
      xp: 40,
      brief: "Read n students (line 1 is n, then n lines of `name m1 m2 m3` with integer marks in three subjects). Print one line per student, ordered by average mark descending with ties broken by name ascending, formatted `Name A` where A is the student's average to exactly 1 decimal place. Finally print `Class average: A`, where the class average is the mean of the per-student averages, also to exactly 1 decimal place.",
      hint: "Compute each average, sort by (-average, name), then format with :.1f — the class average is the mean of the averages you just printed.",
      starter: String.raw`# Grade report.
n = int(input())
rows = []
for _ in range(n):
    parts = input().split()
    name = parts[0]
    marks = list(map(int, parts[1:]))
    # average, store

# sort by (-average, name) and print, then the class line
`,
      tests: [
        { name: "Three students", stdin: "3\nAli 80 90 70\nSara 95 85 90\nBilal 60 75 90\n", expect: "Sara 90.0\nAli 80.0\nBilal 75.0\nClass average: 81.7", match: "exact" },
        { name: "Perfect tie", stdin: "2\nA 50 50 50\nB 40 60 50\n", expect: "A 50.0\nB 50.0\nClass average: 50.0", match: "exact" },
        { name: "Perfect scores", stdin: "2\nX 100 100 100\nY 100 99 100\n", expect: "X 100.0\nY 99.7\nClass average: 99.8", hidden: true },
        { name: "Four-way field", stdin: "4\nK 70 80 80\nL 65 70 95\nM 90 90 90\nN 55 60 65\n", expect: "M 90.0\nK 76.7\nL 76.7\nN 60.0\nClass average: 75.8", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
rows = []
for _ in range(n):
    parts = input().split()
    name = parts[0]
    marks = list(map(int, parts[1:]))
    rows.append((name, sum(marks) / len(marks)))
rows.sort(key=lambda r: (-r[1], r[0]))
total = 0.0
for name, avg in rows:
    print(f"{name} {avg:.1f}")
    total += avg
print(f"Class average: {total / n:.1f}")
`
    },
    {
      id: "hard-037",
      title: "Inventory Manager",
      chapter: "python-loops",
      topics: ["simulation", "dicts"],
      difficulty: "hard",
      xp: 40,
      brief: "Manage a small shop. Line 1 holds n and m; the next n lines hold `product qty` for the starting stock; then come m transactions `product delta`, where a positive delta is a restock and a negative one is a sale. Apply the transactions in order: a sale that would push the stock below zero is skipped and counted. Finish by printing every product's final stock sorted by product name as `product qty`, then `Skipped sales: K`. Transactions naming unknown products are ignored entirely (not counted as skipped).",
      hint: "A dict for the stock plus one loop over the transactions; check the sale rule before applying a negative delta, and remember int('+3') parses fine.",
      starter: String.raw`# Shop inventory with rules.
n, m = map(int, input().split())
stock = {}
for _ in range(n):
    parts = input().split()
    stock[parts[0]] = int(parts[1])

skipped = 0
# apply each transaction, watching for negative stock
`,
      tests: [
        { name: "One skipped sale", stdin: "2 4\npens 10\nbooks 5\npens -4\nbooks -6\npens -6\nbooks +3\n", expect: "books 8\npens 0\nSkipped sales: 1", match: "exact" },
        { name: "Restock and sell", stdin: "3 2\na 1\nb 2\nc 3\nb -2\na +1\n", expect: "a 2\nb 0\nc 3\nSkipped sales: 0", match: "exact" },
        { name: "Sale blocked then recovered", stdin: "1 3\nitem 0\nitem -1\nitem +5\nitem -5\n", expect: "item 0\nSkipped sales: 1", hidden: true },
        { name: "Unknown product ignored", stdin: "1 2\nx 5\ny -3\nx -2\n", expect: "x 3\nSkipped sales: 0", hidden: true }
      ],
      probe: null,
      solution: String.raw`n, m = map(int, input().split())
stock = {}
for _ in range(n):
    parts = input().split()
    stock[parts[0]] = int(parts[1])
skipped = 0
for _ in range(m):
    parts = input().split()
    product = parts[0]
    delta = int(parts[1])
    if product not in stock:
        continue
    if delta < 0 and stock[product] + delta < 0:
        skipped += 1
        continue
    stock[product] += delta
for product in sorted(stock):
    print(f"{product} {stock[product]}")
print(f"Skipped sales: {skipped}")
`
    },
    {
      id: "hard-038",
      title: "Top-K Words",
      chapter: "python-data-analysis",
      topics: ["dicts", "analysis", "strings"],
      difficulty: "hard",
      xp: 40,
      brief: "Read line 1 holding n and k, then a line of n lowercase words separated by spaces. Print the top k most frequent words, one per line as `word count`, ordered by count descending with ties broken alphabetically ascending. Print fewer than k lines if the text has fewer distinct words than k.",
      hint: "Count the words with a dict, sort the items by (-count, word), then print only the first k.",
      starter: String.raw`# Top-k words by frequency.
n, k = map(int, input().split())
words = input().split()

counts = {}
# count, sort by (-count, word), print the first k
`,
      tests: [
        { name: "Clear top three", stdin: "10 3\napple banana apple cherry banana apple date cherry apple egg\n", expect: "apple 4\nbanana 2\ncherry 2", match: "exact" },
        { name: "All distinct", stdin: "3 3\none two three\n", expect: "one 1\nthree 1\ntwo 1", match: "exact" },
        { name: "Z dominates", stdin: "7 2\nx y x y z z z\n", expect: "z 3\nx 2", hidden: true },
        { name: "K larger than the vocabulary", stdin: "6 5\na a b b c c\n", expect: "a 2\nb 2\nc 2", hidden: true }
      ],
      probe: null,
      solution: String.raw`n, k = map(int, input().split())
words = input().split()
counts = {}
for w in words:
    counts[w] = counts.get(w, 0) + 1
ranked = sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))
for w, c in ranked[:k]:
    print(f"{w} {c}")
`
    },
    {
      id: "hard-039",
      title: "Dataset Statistics",
      chapter: "python-data-analysis",
      topics: ["analysis", "math"],
      difficulty: "hard",
      xp: 40,
      brief: "Read n (line 1) and n integers (line 2), then print a five-line report: `Mean: X`, `Median: X` and `StdDev: X` with X to exactly 2 decimal places, then `Min: X` and `Max: X` as plain integers. The median is the middle value for odd n and the average of the two middle values for even n; StdDev is the population standard deviation, sqrt of the mean of squared deviations.",
      hint: "Sort a copy of the data for the median; mean and variance are one-liners with sum(). Keep the mean as a float throughout.",
      starter: String.raw`# Five statistics, three of them formatted.

n = int(input())
nums = list(map(int, input().split()))

# mean, median (sort a copy), min, max, population stddev
`,
      tests: [
        { name: "Classic dataset", stdin: "8\n2 4 4 4 5 5 7 9\n", expect: "Mean: 5.00\nMedian: 4.50\nMin: 2\nMax: 9\nStdDev: 2.00", match: "exact" },
        { name: "Constant data", stdin: "6\n10 10 10 10 10 10\n", expect: "Mean: 10.00\nMedian: 10.00\nMin: 10\nMax: 10\nStdDev: 0.00", match: "exact" },
        { name: "Even count", stdin: "4\n1 2 3 4\n", expect: "Mean: 2.50\nMedian: 2.50\nMin: 1\nMax: 4\nStdDev: 1.12", hidden: true },
        { name: "Odd count rounding", stdin: "3\n1 5 7\n", expect: "Mean: 4.33\nMedian: 5.00\nMin: 1\nMax: 7\nStdDev: 2.49", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
nums = list(map(int, input().split()))
mean = sum(nums) / n
s = sorted(nums)
if n % 2 == 1:
    median = float(s[n // 2])
else:
    median = (s[n // 2 - 1] + s[n // 2]) / 2
variance = sum((x - mean) ** 2 for x in nums) / n
print(f"Mean: {mean:.2f}")
print(f"Median: {median:.2f}")
print(f"Min: {min(nums)}")
print(f"Max: {max(nums)}")
print(f"StdDev: {variance ** 0.5:.2f}")
`
    },
    {
      id: "hard-040",
      title: "ASCII Bar Chart",
      chapter: "python-data-analysis",
      topics: ["analysis", "strings", "loops"],
      difficulty: "hard",
      xp: 40,
      brief: "Read n (line 1), then n lines each holding `label count` where count is an integer from 1 to 20. Print a horizontal bar chart: one line per category, ordered by count descending with ties broken by label ascending, each formatted `label: BAR (count)` where BAR is count copies of the # character. Example: `python: ####### (7)`.",
      hint: "Sort by (-count, label), then build each bar with '#' * count.",
      starter: String.raw`# Bar chart from counts.
n = int(input())
items = []
for _ in range(n):
    label, count = input().split()
    items.append((label, int(count)))

# sort by (-count, label), then draw '#' * count
`,
      tests: [
        { name: "Languages", stdin: "4\npython 7\njava 4\nc 9\ngo 2\n", expect: "c: ######### (9)\npython: ####### (7)\njava: #### (4)\ngo: ## (2)", match: "exact" },
        { name: "Single row", stdin: "1\nsolo 12\n", expect: "solo: ############ (12)", match: "exact" },
        { name: "Tie at the top", stdin: "3\na 5\nb 3\nc 5\n", expect: "a: ##### (5)\nc: ##### (5)\nb: ### (3)", hidden: true },
        { name: "Longer labels", stdin: "3\nhamza 6\nzainab 6\nali 2\n", expect: "hamza: ###### (6)\nzainab: ###### (6)\nali: ## (2)", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
items = []
for _ in range(n):
    parts = input().split()
    items.append((parts[0], int(parts[1])))
items.sort(key=lambda p: (-p[1], p[0]))
for label, count in items:
    print(f"{label}: {'#' * count} ({count})")
`
    }
  ];
  N.csChallengeChunks = N.csChallengeChunks || [];
  N.csChallengeChunks.push(ITEMS);
})(window.NERDLYY = window.NERDLYY || {});
