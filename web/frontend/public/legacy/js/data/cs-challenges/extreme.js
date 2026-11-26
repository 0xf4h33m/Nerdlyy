/* Nerdlyy CS challenges — Extreme/Brutal tier (validated against CPython) */
(function (N) {
  'use strict';
  var ITEMS = [
    {
      id: 'extreme-001',
      title: 'Sliding Window Maximum',
      chapter: 'python-algorithms',
      topics: ['sliding-window', 'queues'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Read line 1 as "n k" and line 2 as n integers. Print the maximum of every contiguous window of size k, all on one line, separated by single spaces — exactly n - k + 1 numbers. Constraints: 1 <= k <= n <= 200000. An O(n) sliding-window scan over a list of indices is expected; recomputing every window from scratch is too slow.',
      hint: 'Keep a list of indices whose values are in decreasing order, plus a front pointer you advance instead of popping. The index at the front pointer is always the current maximum: pop smaller values from the back when a new value arrives, and advance the front pointer once it falls outside the window.',
      starter: String.raw`
def sliding_max(a, k):
    dq = []   # window of indices, values kept decreasing
    qh = 0    # front pointer into dq
    out = []
    # TODO: for each index i, maintain the window and collect window maxima
    return out

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n, k = int(data[0]), int(data[1])
    a = list(map(int, data[2:2 + n]))
    print(' '.join(map(str, sliding_max(a, k))))

main()`,
      tests: [
        { name: 'Basic run', stdin: '8 3\n1 3 -1 -3 5 3 6 7\n', expect: '3 3 5 5 6 7', match: 'exact' },
        { name: 'Whole array is one window', stdin: '5 5\n4 9 2 9 1\n', expect: '9', match: 'exact' },
        { name: 'Single-size windows', stdin: '4 1\n2 7 1 7\n', expect: '2 7 1 7', match: 'exact', hidden: true },
        { name: 'Negative values', stdin: '6 2\n-5 -1 -9 -2 -8 -3\n', expect: '-1 -1 -2 -2 -3', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def sliding_max(a, k):
    dq = []   # window of indices, values kept decreasing
    qh = 0    # front pointer into dq
    out = []
    for i, x in enumerate(a):
        while qh < len(dq) and a[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if dq[qh] <= i - k:
            qh += 1
        if i >= k - 1:
            out.append(a[dq[qh]])
    return out

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n, k = int(data[0]), int(data[1])
    a = list(map(int, data[2:2 + n]))
    print(' '.join(map(str, sliding_max(a, k))))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-002',
      title: 'Sliding Window Sums',
      chapter: 'python-algorithms',
      topics: ['sliding-window', 'prefix-sum'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Read line 1 as "n k" and line 2 as n integers. Print the sum of every contiguous window of size k on one line, space separated — exactly n - k + 1 sums. Use the running update sum_new = sum_old + a[i] - a[i-k] instead of recomputing each window.',
      hint: 'Compute the first window sum once, then slide: add the entering element and subtract the leaving one. One pass, O(n).',
      starter: String.raw`
def window_sums(a, k):
    out = []
    # TODO: build the first sum, then slide the window
    return out

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n, k = int(data[0]), int(data[1])
    a = list(map(int, data[2:2 + n]))
    print(' '.join(map(str, window_sums(a, k))))

main()`,
      tests: [
        { name: 'Basic run', stdin: '8 3\n1 2 3 4 5 6 7 8\n', expect: '6 9 12 15 18 21', match: 'exact' },
        { name: 'Single window', stdin: '3 3\n5 5 5\n', expect: '15', match: 'exact' },
        { name: 'Step of one', stdin: '4 1\n3 1 4 1\n', expect: '3 1 4 1', match: 'exact', hidden: true },
        { name: 'Negative drift', stdin: '5 2\n-1 -2 -3 -4 -5\n', expect: '-3 -5 -7 -9', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def window_sums(a, k):
    s = sum(a[:k])
    out = [s]
    for i in range(k, len(a)):
        s += a[i] - a[i - k]
        out.append(s)
    return out

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n, k = int(data[0]), int(data[1])
    a = list(map(int, data[2:2 + n]))
    print(' '.join(map(str, window_sums(a, k))))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-003',
      title: 'Bracket Balance and Depth',
      chapter: 'python-data-structures',
      topics: ['stack', 'strings'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Read one line containing only the brackets ( ) [ ] { }. If the sequence is balanced, print "BALANCED depth=D" where D is the maximum nesting depth ever reached (0 for an empty line). Otherwise print "UNBALANCED pos=P" where P is the 1-based position of the first closing bracket that cannot be matched; if no such closing bracket exists, P is the position of the earliest (bottom-of-stack) unmatched opening bracket.',
      hint: 'Push (char, position) on every opener and track the current depth. On a closer, check the top of the stack. Whatever is left in the stack at the end reports itself through its stored position.',
      starter: String.raw`
PAIRS = {')': '(', ']': '[', '}': '{'}

def scan(s):
    stack = []  # (char, 1-based position)
    max_depth = 0
    # TODO: return 'BALANCED depth=D' or 'UNBALANCED pos=P'
    return 'BALANCED depth=0'

def main():
    s = input()
    print(scan(s))

main()`,
      tests: [
        { name: 'Balanced with depth', stdin: '(){[]}()\n', expect: 'BALANCED depth=2', match: 'exact' },
        { name: 'Wrong closer', stdin: '([)]\n', expect: 'UNBALANCED pos=3', match: 'exact' },
        { name: 'Leftover opener', stdin: '(((\n', expect: 'UNBALANCED pos=1', match: 'exact', hidden: true },
        {
          name: 'Probe the scanner directly',
          stdin: '([{}])\n',
          expect: 'BALANCED depth=3\nPROBE BALANCED depth=2',
          match: 'exact',
          probe: String.raw`print(scan('([{}])'))
print('PROBE', scan('({})'))`
        }
      ],
      probe: null,
      solution: String.raw`
PAIRS = {')': '(', ']': '[', '}': '{'}

def scan(s):
    stack = []  # (char, 1-based position)
    depth = 0
    max_depth = 0
    for i, ch in enumerate(s):
        if ch in '([{':
            stack.append((ch, i + 1))
            depth += 1
            if depth > max_depth:
                max_depth = depth
        else:
            if not stack or stack[-1][0] != PAIRS[ch]:
                return 'UNBALANCED pos=%d' % (i + 1)
            stack.pop()
            depth -= 1
    if stack:
        return 'UNBALANCED pos=%d' % stack[0][1]
    return 'BALANCED depth=%d' % max_depth

def main():
    s = input()
    print(scan(s))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-004',
      title: 'Undo and Redo Editor',
      chapter: 'python-data-structures',
      topics: ['stack', 'simulation'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'The text is a sequence of space-separated words. Process commands, one per line: "TYPE w" appends word w; "UNDO" removes the most recent word still present; "REDO" re-appplies the most recently undone word; "PRINT" prints the current text on one line, or <EMPTY> if it has no words. A new TYPE wipes the redo stack. UNDO or REDO with nothing to do is silently ignored.',
      hint: 'Two stacks: the text acts as the undo stack, and a second stack holds undone words for redo. Push to the redo stack on UNDO, pop from it on REDO, clear it on TYPE.',
      starter: String.raw`
def main():
    text = []   # current words (doubles as the undo stack)
    redo = []   # undone words
    while True:
        try:
            raw = input()
        except EOFError:
            break
        parts = raw.split()
        if not parts:
            continue
        cmd = parts[0]
        # TODO: implement TYPE / UNDO / REDO / PRINT
        pass

main()`,
      tests: [
        { name: 'Type, undo, redo', stdin: 'TYPE hello\nTYPE world\nPRINT\nUNDO\nPRINT\nREDO\nPRINT\n', expect: 'hello world\nhello\nhello world', match: 'exact' },
        { name: 'Empty operations are safe', stdin: 'UNDO\nPRINT\nTYPE a\nTYPE b\nUNDO\nUNDO\nUNDO\nPRINT\nREDO\nPRINT\n', expect: '<EMPTY>\n<EMPTY>\na', match: 'exact', hidden: true },
        { name: 'Typing clears redo', stdin: 'TYPE a\nTYPE b\nUNDO\nTYPE c\nREDO\nPRINT\nUNDO\nPRINT\n', expect: 'a c\na', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def main():
    text = []   # current words (doubles as the undo stack)
    redo = []   # undone words
    while True:
        try:
            raw = input()
        except EOFError:
            break
        parts = raw.split()
        if not parts:
            continue
        cmd = parts[0]
        if cmd == 'TYPE':
            text.append(parts[1])
            redo = []
        elif cmd == 'UNDO':
            if text:
                redo.append(text.pop())
        elif cmd == 'REDO':
            if redo:
                text.append(redo.pop())
        elif cmd == 'PRINT':
            print(' '.join(text) if text else '<EMPTY>')

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-005',
      title: 'Print Queue Simulation',
      chapter: 'python-data-structures',
      topics: ['queue', 'data-structures'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Process commands, one per line: "ENQUEUE name" adds name to the back of the queue; "DEQUEUE" serves the front and prints "SERVED name", or prints EMPTY if the queue is empty; "FRONT" prints the front name or EMPTY; "SIZE" prints the number of waiting jobs. Names are single words.',
      hint: 'Keep the waiting jobs in a plain list and remember the index of the front job — serving a job is just advancing that index. Never use list.pop(0): shifting every element one step is O(n).',
      starter: String.raw`
def main():
    q = []
    qh = 0   # front of the queue
    while True:
        try:
            raw = input()
        except EOFError:
            break
        parts = raw.split()
        if not parts:
            continue
        cmd = parts[0]
        # TODO: ENQUEUE / DEQUEUE / FRONT / SIZE
        pass

main()`,
      tests: [
        { name: 'Full service round', stdin: 'ENQUEUE ali\nENQUEUE sara\nFRONT\nSIZE\nDEQUEUE\nDEQUEUE\nDEQUEUE\nFRONT\nSIZE\n', expect: 'ali\n2\nSERVED ali\nSERVED sara\nEMPTY\nEMPTY\n0', match: 'exact' },
        { name: 'Operations on empty queue', stdin: 'SIZE\nDEQUEUE\nENQUEUE z\nFRONT\nDEQUEUE\nSIZE\n', expect: '0\nEMPTY\nz\nSERVED z\n0', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def main():
    q = []
    qh = 0   # front of the queue; serving a job advances the pointer
    while True:
        try:
            raw = input()
        except EOFError:
            break
        parts = raw.split()
        if not parts:
            continue
        cmd = parts[0]
        if cmd == 'ENQUEUE':
            q.append(parts[1])
        elif cmd == 'DEQUEUE':
            if qh < len(q):
                print('SERVED ' + q[qh])
                qh += 1
            else:
                print('EMPTY')
        elif cmd == 'FRONT':
            print(q[qh] if qh < len(q) else 'EMPTY')
        elif cmd == 'SIZE':
            print(len(q) - qh)

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-006',
      title: 'Climbing Stairs, Memoized',
      chapter: 'python-functions',
      topics: ['recursion', 'memoization', 'dp'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'You climb n stairs taking steps of 1, 2 or 3 stairs at a time. Read n (1 <= n <= 30) and print the number of distinct step sequences that reach exactly n. ways(0) counts as 1 (stand still). Use recursion with a memo dictionary so each subproblem is solved once.',
      hint: 'ways(n) = ways(n-1) + ways(n-2) + ways(n-3), with ways(0) = 1 and ways(negative) = 0. A dict keyed by n turns exponential recursion into linear time.',
      starter: String.raw`
def ways(n, memo):
    # TODO: base cases, then 1-step + 2-step + 3-step with memo lookup
    pass

def main():
    n = int(input())
    print(ways(n, {}))

main()`,
      tests: [
        { name: 'Four stairs', stdin: '4\n', expect: '7', match: 'exact' },
        { name: 'Eight stairs', stdin: '8\n', expect: '81', match: 'exact' },
        { name: 'Ten stairs', stdin: '10\n', expect: '274', match: 'exact', hidden: true },
        { name: 'Single stair', stdin: '1\n', expect: '1', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def ways(n, memo):
    if n == 0:
        return 1
    if n < 0:
        return 0
    if n in memo:
        return memo[n]
    memo[n] = ways(n - 1, memo) + ways(n - 2, memo) + ways(n - 3, memo)
    return memo[n]

def main():
    n = int(input())
    print(ways(n, {}))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-007',
      title: 'Minimum Coins, Memoized',
      chapter: 'python-algorithms',
      topics: ['memoization', 'dp', 'recursion'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Line 1 is the target amount A (0 <= A <= 5000). Line 2 lists the coin denominations (unlimited supply of each). Print the minimum number of coins that make exactly A, or -1 if it is impossible. Making 0 needs 0 coins. Memoize on the remaining amount.',
      hint: 'best(a) = 1 + min over coins of best(a - c). Memoize failures too (None), not only successes — otherwise the same dead end is re-explored many times.',
      starter: String.raw`
def min_coins(amount, coins, memo):
    # TODO: return 0, None (impossible) or the minimum coin count
    pass

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    amount = int(data[0])
    coins = sorted(set(map(int, data[1:])))
    res = min_coins(amount, coins, {})
    print(res if res is not None else -1)

main()`,
      tests: [
        { name: 'Classic mix', stdin: '11\n1 5 6\n', expect: '2', match: 'exact' },
        { name: 'Impossible', stdin: '3\n2 4\n', expect: '-1', match: 'exact' },
        { name: 'Beat the greedy choice', stdin: '63\n1 5 10 21\n', expect: '3', match: 'exact', hidden: true },
        { name: 'Zero amount', stdin: '0\n1 2\n', expect: '0', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def min_coins(amount, coins, memo):
    if amount == 0:
        return 0
    if amount < 0:
        return None
    if amount in memo:
        return memo[amount]
    best = None
    for c in coins:
        sub = min_coins(amount - c, coins, memo)
        if sub is not None and (best is None or sub + 1 < best):
            best = sub + 1
    memo[amount] = best
    return best

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    amount = int(data[0])
    coins = sorted(set(map(int, data[1:])))
    res = min_coins(amount, coins, {})
    print(res if res is not None else -1)

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-008',
      title: 'Greedy Interval Scheduling',
      chapter: 'python-algorithms',
      topics: ['greedy', 'sorting', 'intervals'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Line 1 is n; each of the next n lines is "start end". Two intervals are compatible if one finishes at or before the other starts (touching endpoints are allowed). Print the size of the largest set of pairwise compatible intervals. The classic greedy: sort by end time and take every interval that starts at or after the last chosen end.',
      hint: 'Sorting by end time (not by start or length) is what makes the greedy optimal: the earliest-finishing compatible interval can always be part of some optimal solution.',
      starter: String.raw`
def max_intervals(intervals):
    # TODO: sort by end, sweep once, count compatible picks
    return 0

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n = int(data[0])
    intervals = []
    for i in range(n):
        s, e = int(data[1 + 2 * i]), int(data[2 + 2 * i])
        intervals.append((s, e))
    print(max_intervals(intervals))

main()`,
      tests: [
        { name: 'Overlapping mess', stdin: '6\n1 3\n2 5\n4 7\n3 8\n5 9\n8 10\n', expect: '3', match: 'exact' },
        { name: 'Touching endpoints', stdin: '3\n1 2\n2 3\n3 4\n', expect: '3', match: 'exact' },
        { name: 'One interval', stdin: '1\n0 100\n', expect: '1', match: 'exact', hidden: true },
        { name: 'Short beats long', stdin: '4\n1 10\n2 3\n4 5\n6 7\n', expect: '3', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def max_intervals(intervals):
    ordered = sorted(intervals, key=lambda iv: (iv[1], iv[0]))
    count = 0
    last_end = None
    for s, e in ordered:
        if last_end is None or s >= last_end:
            count += 1
            last_end = e
    return count

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n = int(data[0])
    intervals = []
    for i in range(n):
        s, e = int(data[1 + 2 * i]), int(data[2 + 2 * i])
        intervals.append((s, e))
    print(max_intervals(intervals))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-009',
      title: 'Sieve of Eratosthenes',
      chapter: 'python-algorithms',
      topics: ['primes', 'sieve'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Read n (2 <= n <= 1000). Print "COUNT: c" with the number of primes up to and including n, then "LIST: p1 p2 ..." with all primes in increasing order, space separated. Build a boolean sieve and cross out multiples starting at i*i.',
      hint: 'Mark 0 and 1 as non-prime, then for every i from 2 while i*i <= n, if i is still marked prime, cross out i*i, i*i+i, i*i+2i ... Only survivors stay True.',
      starter: String.raw`
def sieve(n):
    is_prime = [True] * (n + 1)
    # TODO: cross out 0, 1 and all multiples, then collect survivors
    return []

def main():
    n = int(input())
    primes = sieve(n)
    print('COUNT:', len(primes))
    print('LIST:', ' '.join(map(str, primes)))

main()`,
      tests: [
        { name: 'Up to fifty', stdin: '50\n', expect: 'COUNT: 15\nLIST: 2 3 5 7 11 13 17 19 23 29 31 37 41 43 47', match: 'exact' },
        { name: 'Smallest input', stdin: '2\n', expect: 'COUNT: 1\nLIST: 2', match: 'exact' },
        { name: 'Up to one hundred', stdin: '100\n', expect: 'COUNT: 25\nLIST: 2 3 5 7 11 13 17 19 23 29 31 37 41 43 47 53 59 61 67 71 73 79 83 89 97', match: 'exact', hidden: true },
        {
          name: 'Probe the sieve table',
          stdin: '30\n',
          expect: 'COUNT: 10\nLIST: 2 3 5 7 11 13 17 19 23 29\nPROBE 29',
          match: 'exact',
          probe: String.raw`primes = sieve(30)
print('COUNT:', len(primes))
print('LIST:', ' '.join(map(str, primes)))
print('PROBE', sieve(50)[9])`
        }
      ],
      probe: null,
      solution: String.raw`
def sieve(n):
    is_prime = [True] * (n + 1)
    is_prime[0] = False
    if n >= 1:
        is_prime[1] = False
    i = 2
    while i * i <= n:
        if is_prime[i]:
            for j in range(i * i, n + 1, i):
                is_prime[j] = False
        i += 1
    return [x for x in range(2, n + 1) if is_prime[x]]

def main():
    n = int(input())
    primes = sieve(n)
    print('COUNT:', len(primes))
    print('LIST:', ' '.join(map(str, primes)))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-010',
      title: 'Small Matrix Multiplication',
      chapter: 'python-data-structures',
      topics: ['matrices', 'nested-lists'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Input: a line "r1 c1", then r1 rows of c1 integers, then a line "r2 c2", then r2 rows of c2 integers. Column count of A equals row count of B. Print the product matrix A x B, one row per line, entries separated by single spaces. Dimensions are at most 6.',
      hint: 'Triple loop: C[i][j] = sum of A[i][k] * B[k][j] for k in range(c1). Build rows with a list comprehension and join with spaces.',
      starter: String.raw`
def read_matrix(data, pos):
    r, c = int(data[pos]), int(data[pos + 1])
    pos += 2
    m = []
    for _ in range(r):
        m.append([int(x) for x in data[pos:pos + c]])
        pos += c
    return m, pos

def multiply(a, b):
    # TODO: return the product matrix
    return []

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    a, pos = read_matrix(data, 0)
    b, _ = read_matrix(data, pos)
    for row in multiply(a, b):
        print(' '.join(map(str, row)))

main()`,
      tests: [
        { name: 'Two by two', stdin: '2 2\n1 2\n3 4\n2 2\n5 6\n7 8\n', expect: '19 22\n43 50', match: 'exact' },
        { name: 'One by one', stdin: '1 1\n7\n1 1\n9\n', expect: '63', match: 'exact' },
        { name: 'Rectangular shapes', stdin: '2 3\n1 2 3\n4 5 6\n3 2\n7 8\n9 10\n11 12\n', expect: '58 64\n139 154', match: 'exact', hidden: true },
        { name: 'Identity-like negatives', stdin: '2 2\n-1 0\n0 1\n2 2\n3 4\n5 6\n', expect: '-3 -4\n5 6', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def read_matrix(data, pos):
    r, c = int(data[pos]), int(data[pos + 1])
    pos += 2
    m = []
    for _ in range(r):
        m.append([int(x) for x in data[pos:pos + c]])
        pos += c
    return m, pos

def multiply(a, b):
    r1, c1, c2 = len(a), len(b), len(b[0])
    return [[sum(a[i][k] * b[k][j] for k in range(c1)) for j in range(c2)]
            for i in range(r1)]

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    a, pos = read_matrix(data, 0)
    b, _ = read_matrix(data, pos)
    for row in multiply(a, b):
        print(' '.join(map(str, row)))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-011',
      title: 'Expression Evaluation Without eval',
      chapter: 'python-algorithms',
      topics: ['parsing', 'tokenizing', 'precedence'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Read one line: an arithmetic expression of non-negative integers and the operators + - * (no parentheses, no unary minus, spaces possible). Multiplication binds tighter than addition and subtraction, which share the usual left-to-right level. Print the integer result. Building an evaluator is required — eval() is banned.',
      hint: 'Tokenize into numbers and operator characters first. Then make two passes: resolve every * pair in place, and finally fold the remaining + and - from left to right.',
      starter: String.raw`
def evaluate(expr):
    # TODO: tokenize, apply * first, then + and - left to right
    return 0

def main():
    line = input().strip()
    print(evaluate(line))

main()`,
      tests: [
        { name: 'Mixed precedence', stdin: '2+3*4-5\n', expect: '9', match: 'exact' },
        { name: 'Chained multiplication', stdin: '10*2+3*3\n', expect: '29', match: 'exact', hidden: true },
        { name: 'Repeated subtraction', stdin: '100-10*2-3\n', expect: '77', match: 'exact', hidden: true },
        {
          name: 'Probe the evaluator',
          stdin: '2+3*4\n',
          expect: '14\nPROBE 4',
          match: 'exact',
          probe: String.raw`print(evaluate('2+3*4'))
print('PROBE', evaluate('10-2*3'))`
        }
      ],
      probe: null,
      solution: String.raw`
def evaluate(expr):
    expr = expr.replace(' ', '')
    tokens = []
    num = ''
    for ch in expr:
        if ch.isdigit():
            num += ch
        else:
            tokens.append(int(num))
            num = ''
            tokens.append(ch)
    tokens.append(int(num))
    # Pass 1: fold multiplications in place.
    t = [tokens[0]]
    i = 1
    while i < len(tokens):
        op, v = tokens[i], tokens[i + 1]
        if op == '*':
            t[-1] = t[-1] * v
        else:
            t.append(op)
            t.append(v)
        i += 2
    # Pass 2: left-to-right additions and subtractions.
    total = t[0]
    i = 1
    while i < len(t):
        if t[i] == '+':
            total += t[i + 1]
        else:
            total -= t[i + 1]
        i += 2
    return total

def main():
    line = input().strip()
    print(evaluate(line))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-012',
      title: 'Roman Numerals: Decode',
      chapter: 'python-io-strings',
      topics: ['roman-numerals', 'parsing'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Read one line containing a valid Roman numeral in standard subtractive notation (letters I V X L C D M, subtractive pairs like IV, IX, XL, XC, CD, CM allowed). Print its integer value.',
      hint: 'Walk left to right: add the value of each letter, but subtract it when the next letter is worth more. One pass, no backtracking.',
      starter: String.raw`
VALUES = {'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000}

def roman_to_int(s):
    # TODO: one left-to-right pass with the lookahead rule
    return 0

def main():
    s = input().strip()
    print(roman_to_int(s))

main()`,
      tests: [
        { name: 'Subtractive chain', stdin: 'MCMXCIV\n', expect: '1994', match: 'exact' },
        { name: 'Simple repeats', stdin: 'III\n', expect: '3', match: 'exact' },
        { name: 'Fifty-eight', stdin: 'LVIII\n', expect: '58', match: 'exact', hidden: true },
        { name: 'Current year', stdin: 'MMXXV\n', expect: '2025', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
VALUES = {'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000}

def roman_to_int(s):
    total = 0
    for i, ch in enumerate(s):
        v = VALUES[ch]
        if i + 1 < len(s) and VALUES[s[i + 1]] > v:
            total -= v
        else:
            total += v
    return total

def main():
    s = input().strip()
    print(roman_to_int(s))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-013',
      title: 'Roman Numerals: Encode',
      chapter: 'python-io-strings',
      topics: ['roman-numerals', 'greedy'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Read an integer n with 1 <= n <= 3999. Print its Roman numeral in standard subtractive notation (the canonical form a dictionary would accept).',
      hint: 'Greedy over the value-symbol table including the subtractive pairs: 1000 M, 900 CM, 500 D, 400 CD, 100 C, 90 XC, 50 L, 40 XL, 10 X, 9 IX, 5 V, 4 IV, 1 I. Take the biggest symbol you can, repeat, continue.',
      starter: String.raw`
TABLE = [(1000, 'M'), (900, 'CM'), (500, 'D'), (400, 'CD'),
         (100, 'C'), (90, 'XC'), (50, 'L'), (40, 'XL'),
         (10, 'X'), (9, 'IX'), (5, 'V'), (4, 'IV'), (1, 'I')]

def int_to_roman(n):
    # TODO: greedy pass over TABLE
    return ''

def main():
    n = int(input())
    print(int_to_roman(n))

main()`,
      tests: [
        { name: 'Nineteen ninety-four', stdin: '1994\n', expect: 'MCMXCIV', match: 'exact' },
        { name: 'Maximum value', stdin: '3999\n', expect: 'MMMCMXCIX', match: 'exact' },
        { name: 'Fifty-eight', stdin: '58\n', expect: 'LVIII', match: 'exact', hidden: true },
        { name: 'Current year', stdin: '2025\n', expect: 'MMXXV', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
TABLE = [(1000, 'M'), (900, 'CM'), (500, 'D'), (400, 'CD'),
         (100, 'C'), (90, 'XC'), (50, 'L'), (40, 'XL'),
         (10, 'X'), (9, 'IX'), (5, 'V'), (4, 'IV'), (1, 'I')]

def int_to_roman(n):
    out = []
    for v, sym in TABLE:
        while n >= v:
            out.append(sym)
            n -= v
    return ''.join(out)

def main():
    n = int(input())
    print(int_to_roman(n))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-014',
      title: 'Run-Length Encoding',
      chapter: 'python-io-strings',
      topics: ['run-length', 'strings'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Read one line of lowercase letters (length 1 to 1000). Print its run-length encoding: every maximal run of equal letters becomes the letter followed by the run length, e.g. aaabbc becomes a3b2c1. Runs of length 1 keep the explicit 1.',
      hint: 'Two pointers i and j: advance j while s[j] == s[i], emit s[i] + str(j - i), then jump i to j.',
      starter: String.raw`
def rle_encode(s):
    # TODO: two-pointer run scan
    return ''

def main():
    s = input().strip()
    print(rle_encode(s))

main()`,
      tests: [
        { name: 'Mixed runs', stdin: 'aaabbc\n', expect: 'a3b2c1', match: 'exact' },
        { name: 'No repeats at all', stdin: 'abcd\n', expect: 'a1b1c1d1', match: 'exact' },
        { name: 'Long noisy string', stdin: 'wwwwaaadexxxxxx\n', expect: 'w4a3d1e1x6', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def rle_encode(s):
    out = []
    i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        out.append(s[i] + str(j - i))
        i = j
    return ''.join(out)

def main():
    s = input().strip()
    print(rle_encode(s))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-015',
      title: 'Run-Length Decoding',
      chapter: 'python-io-strings',
      topics: ['run-length', 'parsing'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Read one line: a valid run-length encoded string — a letter followed by its count (a positive integer, possibly multi-digit), repeated. Example: a12b3 expands to twelve a letters then three b letters. Print the decoded string (length at most 10000).',
      hint: 'Scan a letter, then greedily consume all following digits to build the count (note: appending digits one by one preserves multi-digit counts), then multiply the letter by int(count).',
      starter: String.raw`
def rle_decode(s):
    # TODO: letter + multi-digit count pairs
    return ''

def main():
    s = input().strip()
    print(rle_decode(s))

main()`,
      tests: [
        { name: 'Simple decode', stdin: 'a3b2c1\n', expect: 'aaabbc', match: 'exact' },
        { name: 'Multi-digit count', stdin: 'a12b3\n', expect: 'aaaaaaaaaaaabbb', match: 'exact' },
        { name: 'Trailing big count', stdin: 'x1y1z10\n', expect: 'xyzzzzzzzzzz', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def rle_decode(s):
    out = []
    i = 0
    while i < len(s):
        ch = s[i]
        i += 1
        num = ''
        while i < len(s) and s[i].isdigit():
            num += s[i]
            i += 1
        out.append(ch * int(num))
    return ''.join(out)

def main():
    s = input().strip()
    print(rle_decode(s))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-016',
      title: 'Look-and-Say Sequence',
      chapter: 'python-loops',
      topics: ['strings', 'simulation'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'The look-and-say sequence starts from a seed digit; every next term "reads aloud" the previous one as count-digit pairs: 1, 11, 21, 1211, 111221, ... Read a seed digit d (1-9) and k (1 <= k <= 20). Print the k-th term, where the seed itself is term 1. Each next term lists runs as <run length><digit>.',
      hint: 'The next-term function is run-length encoding with the count placed BEFORE the digit. Reuse your two-pointer run scan k - 1 times.',
      starter: String.raw`
def next_term(s):
    # TODO: runs as <length><digit>
    return ''

def main():
    d, k = input().split()
    k = int(k)
    t = d
    for _ in range(k - 1):
        t = next_term(t)
    print(t)

main()`,
      tests: [
        { name: 'Fifth term from one', stdin: '1 5\n', expect: '111221', match: 'exact' },
        { name: 'Seed three', stdin: '3 4\n', expect: '3113', match: 'exact' },
        { name: 'Eighth term from one', stdin: '1 8\n', expect: '1113213211', match: 'exact', hidden: true },
        { name: 'Second term', stdin: '5 2\n', expect: '15', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def next_term(s):
    out = []
    i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        out.append(str(j - i) + s[i])
        i = j
    return ''.join(out)

def main():
    d, k = input().split()
    k = int(k)
    t = d
    for _ in range(k - 1):
        t = next_term(t)
    print(t)

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-017',
      title: 'Spiral Matrix Traversal',
      chapter: 'python-data-structures',
      topics: ['matrices', 'simulation'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Read "r c" and then r*c integers (row by row). Print all elements in clockwise spiral order, starting at the top-left corner, on one line separated by spaces. Dimensions are at most 10 x 10.',
      hint: 'Maintain four fences: top, bottom, left, right. Consume top row, right column, bottom row, left column — checking after each fence whether it still makes sense — then shrink the fences inward.',
      starter: String.raw`
def spiral(matrix):
    out = []
    # TODO: four-fence boundary walk
    return out

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    r, c = int(data[0]), int(data[1])
    vals = list(map(int, data[2:2 + r * c]))
    matrix = [vals[i * c:(i + 1) * c] for i in range(r)]
    print(' '.join(map(str, spiral(matrix))))

main()`,
      tests: [
        { name: 'Three by three', stdin: '3 3\n1 2 3\n4 5 6\n7 8 9\n', expect: '1 2 3 6 9 8 7 4 5', match: 'exact' },
        { name: 'Single cell', stdin: '1 1\n5\n', expect: '5', match: 'exact' },
        { name: 'Wide rectangle', stdin: '3 4\n1 2 3 4\n5 6 7 8\n9 10 11 12\n', expect: '1 2 3 4 8 12 11 10 9 5 6 7', match: 'exact', hidden: true },
        { name: 'Single column', stdin: '4 1\n1 2 3 4\n', expect: '1 2 3 4', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def spiral(matrix):
    out = []
    top, bottom = 0, len(matrix) - 1
    left, right = 0, len(matrix[0]) - 1
    while top <= bottom and left <= right:
        for j in range(left, right + 1):
            out.append(matrix[top][j])
        for i in range(top + 1, bottom + 1):
            out.append(matrix[i][right])
        if top < bottom:
            for j in range(right - 1, left - 1, -1):
                out.append(matrix[bottom][j])
        if left < right:
            for i in range(bottom - 1, top, -1):
                out.append(matrix[i][left])
        top += 1
        bottom -= 1
        left += 1
        right -= 1
    return out

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    r, c = int(data[0]), int(data[1])
    vals = list(map(int, data[2:2 + r * c]))
    matrix = [vals[i * c:(i + 1) * c] for i in range(r)]
    print(' '.join(map(str, spiral(matrix))))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-018',
      title: 'Strictly Increasing Digits',
      chapter: 'python-loops',
      topics: ['digits', 'enumeration'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'A positive integer has strictly increasing digits when every digit is larger than the one before it (7, 19, 259 — but not 121 or 330). Read N (1 <= N <= 1000000) and print how many integers from 1 to N have strictly increasing digits.',
      hint: 'A simple enumeration loop is fine: convert each number to a string and compare neighbours. For extra speed you could build the numbers digit by digit instead of testing every integer.',
      starter: String.raw`
def strictly_increasing(s):
    # TODO: compare neighbouring digits
    return False

def main():
    n = int(input())
    count = 0
    for x in range(1, n + 1):
        if strictly_increasing(str(x)):
            count += 1
    print(count)

main()`,
      tests: [
        { name: 'Up to thirty', stdin: '30\n', expect: '24', match: 'exact' },
        { name: 'Up to one hundred', stdin: '100\n', expect: '45', match: 'exact' },
        { name: 'Up to one thousand', stdin: '1000\n', expect: '129', match: 'exact', hidden: true },
        { name: 'Up to five thousand', stdin: '5000\n', expect: '250', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def strictly_increasing(s):
    return all(s[i] < s[i + 1] for i in range(len(s) - 1))

def main():
    n = int(input())
    count = 0
    for x in range(1, n + 1):
        if strictly_increasing(str(x)):
            count += 1
    print(count)

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-019',
      title: 'Base Converter',
      chapter: 'python-algorithms',
      topics: ['base-conversion', 'math'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Line 1: "b t" with 2 <= b, t <= 36. Line 2: a non-negative number written in base b, using digits 0-9 and uppercase A-Z (at most 18 digits, no leading zeros). Print the same value written in base t, uppercase, with no leading zeros (the number zero prints as 0). Do the conversion through an integer value, not string tricks.',
      hint: 'Two helpers: to_decimal folds digits as v = v*b + digit_value; from_decimal repeatedly takes v % t and v //= t, collecting remainders in reverse.',
      starter: String.raw`
DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'

def to_decimal(s, b):
    # TODO: fold digits into an integer
    return 0

def from_decimal(v, t):
    # TODO: remainders, reversed
    return ''

def main():
    lines = []
    while True:
        try:
            lines += input().split()
        except EOFError:
            break
    b, t = int(lines[0]), int(lines[1])
    print(from_decimal(to_decimal(lines[2], b), t))

main()`,
      tests: [
        { name: 'Decimal to binary', stdin: '10 2\n255\n', expect: '11111111', match: 'exact' },
        { name: 'Binary to decimal', stdin: '2 10\n1010\n', expect: '10', match: 'exact', hidden: true },
        { name: 'Hex to base thirty-six', stdin: '16 36\nFF\n', expect: '73', match: 'exact', hidden: true },
        {
          name: 'Probe the writer',
          stdin: '10 16\n255\n',
          expect: 'FF\nPROBE 1K9',
          match: 'exact',
          probe: String.raw`print(from_decimal(to_decimal('255', 10), 16))
print('PROBE', from_decimal(2025, 36))`
        }
      ],
      probe: null,
      solution: String.raw`
DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'

def to_decimal(s, b):
    v = 0
    for ch in s:
        v = v * b + DIGITS.index(ch)
    return v

def from_decimal(v, t):
    if v == 0:
        return '0'
    out = []
    while v:
        out.append(DIGITS[v % t])
        v //= t
    return ''.join(reversed(out))

def main():
    lines = []
    while True:
        try:
            lines += input().split()
        except EOFError:
            break
    b, t = int(lines[0]), int(lines[1])
    print(from_decimal(to_decimal(lines[2], b), t))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-020',
      title: 'Prefix Sum Range Queries',
      chapter: 'python-algorithms',
      topics: ['prefix-sum', 'queries'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Line 1: "n q". Line 2: n integers. Then q lines, each "l r" with 1-based inclusive bounds. Print the sum of each range on its own line, in input order. Precompute a prefix array so each query costs O(1): sum(l, r) = prefix[r] - prefix[l-1].',
      hint: 'Let prefix[0] = 0 and prefix[i] = prefix[i-1] + a[i-1]. Then every range sum is a single subtraction — no loops per query.',
      starter: String.raw`
def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n, q = int(data[0]), int(data[1])
    a = list(map(int, data[2:2 + n]))
    # TODO: build prefix sums, answer each query with one subtraction
    pass

main()`,
      tests: [
        { name: 'Three queries', stdin: '5 3\n2 4 6 8 10\n1 3\n2 2\n1 5\n', expect: '12\n4\n30', match: 'exact' },
        { name: 'Negative territory', stdin: '4 2\n-1 -2 -3 -4\n1 4\n2 3\n', expect: '-10\n-5', match: 'exact', hidden: true },
        { name: 'Single element', stdin: '1 1\n7\n1 1\n', expect: '7', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n, q = int(data[0]), int(data[1])
    a = list(map(int, data[2:2 + n]))
    pre = [0]
    for x in a:
        pre.append(pre[-1] + x)
    pos = 2 + n
    out = []
    for _ in range(q):
        l, r = int(data[pos]), int(data[pos + 1])
        pos += 2
        out.append(str(pre[r] - pre[l - 1]))
    print('\n'.join(out))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-021',
      title: 'Two-Pointer Pair Scan',
      chapter: 'python-algorithms',
      topics: ['two-pointer', 'sorting'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Line 1: "n t". Line 2: n integers (any order). Count the pairs of positions i < j whose values sum to at most t and print that count. After sorting, one two-pointer sweep answers it in O(n log n) overall.',
      hint: 'Sort, then keep pointers lo and hi at the ends. If a[lo] + a[hi] <= t, every element between lo and hi also pairs with a[lo], so add hi - lo and advance lo; otherwise decrease hi.',
      starter: String.raw`
def count_pairs(a, t):
    a = sorted(a)
    # TODO: two-pointer sweep
    return 0

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n, t = int(data[0]), int(data[1])
    a = list(map(int, data[2:2 + n]))
    print(count_pairs(a, t))

main()`,
      tests: [
        { name: 'Small sweep', stdin: '5 6\n1 2 3 4 5\n', expect: '6', match: 'exact' },
        { name: 'Around zero', stdin: '4 0\n-2 -1 1 2\n', expect: '4', match: 'exact', hidden: true },
        { name: 'Duplicates count', stdin: '3 10\n5 5 5\n', expect: '3', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def count_pairs(a, t):
    a = sorted(a)
    n = len(a)
    count = 0
    lo, hi = 0, n - 1
    while lo < hi:
        if a[lo] + a[hi] <= t:
            count += hi - lo
            lo += 1
        else:
            hi -= 1
    return count

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n, t = int(data[0]), int(data[1])
    a = list(map(int, data[2:2 + n]))
    print(count_pairs(a, t))

main()`,
      timeLimit: 20000
    },
    {
      id: 'extreme-022',
      title: 'Run Squeeze',
      chapter: 'python-io-strings',
      topics: ['strings', 'compression'],
      difficulty: 'extreme',
      xp: 80,
      brief: 'Read k on line 1 (1 <= k <= 100) and a lowercase string s on line 2 (length 1 to 10000). Print s with every maximal run of equal characters truncated to at most k characters: for k=1, aaabbbcccab becomes abcab; for k=2, aaaa becomes aa; for k=3, aabbbba becomes aabbba.',
      hint: 'Find each run with two pointers, then append s[i] multiplied by min(k, run_length).',
      starter: String.raw`
def squeeze(s, k):
    # TODO: truncate every run to k characters
    return ''

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    k = int(data[0])
    s = data[1]
    print(squeeze(s, k))

main()`,
      tests: [
        { name: 'Squeeze to singles', stdin: '1\naaabbbcccab\n', expect: 'abcab', match: 'exact' },
        { name: 'Pairs survive', stdin: '2\naaaa\n', expect: 'aa', match: 'exact' },
        { name: 'Mixed runs', stdin: '3\naabbbba\n', expect: 'aabbba', match: 'exact', hidden: true },
        { name: 'K larger than any run', stdin: '5\naab\n', expect: 'aab', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def squeeze(s, k):
    out = []
    i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        out.append(s[i] * min(k, j - i))
        i = j
    return ''.join(out)

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    k = int(data[0])
    s = data[1]
    print(squeeze(s, k))

main()`,
      timeLimit: 20000
    }
  ];
  N.csChallengeChunks = N.csChallengeChunks || [];
  N.csChallengeChunks.push(ITEMS);
})(window.NERDLYY = window.NERDLYY || {});
