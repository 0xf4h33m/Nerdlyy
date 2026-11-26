/* Nerdlyy CS challenges — Extreme/Brutal tier (validated against CPython) */
(function (N) {
  'use strict';
  var ITEMS = [
    {
      id: 'brutal-001',
      title: '0/1 Knapsack',
      chapter: 'python-algorithms',
      topics: ['dp', 'knapsack'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Line 1: "n W" (1 <= n <= 50, 0 <= W <= 500). Each of the next n lines: "weight value" with positive weight and non-negative value. Each item may be taken at most once. Print the maximum total value whose total weight is at most W.',
      hint: 'Roll a 1-D dp array of size W+1 over the items. Iterate the capacity DOWNWARD so every item is used at most once: dp[c] = max(dp[c], dp[c-w] + v).',
      starter: String.raw`
def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n, cap = int(data[0]), int(data[1])
    items = []
    for i in range(n):
        w, v = int(data[2 + 2 * i]), int(data[3 + 2 * i])
        items.append((w, v))
    dp = [0] * (cap + 1)
    # TODO: one downward capacity pass per item
    print(dp[cap])

main()`,
      tests: [
        { name: 'Classic table', stdin: '4 7\n1 1\n3 4\n4 5\n5 7\n', expect: '9', match: 'exact' },
        { name: 'Greedy trap', stdin: '3 4\n2 3\n2 4\n3 60\n', expect: '60', match: 'exact', hidden: true },
        { name: 'Zero capacity', stdin: '2 0\n5 10\n6 20\n', expect: '0', match: 'exact', hidden: true },
        { name: 'Small items fill up', stdin: '3 5\n2 3\n2 4\n1 2\n', expect: '9', match: 'exact' }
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
    n, cap = int(data[0]), int(data[1])
    items = []
    for i in range(n):
        w, v = int(data[2 + 2 * i]), int(data[3 + 2 * i])
        items.append((w, v))
    dp = [0] * (cap + 1)
    for w, v in items:
        for c in range(cap, w - 1, -1):
            if dp[c - w] + v > dp[c]:
                dp[c] = dp[c - w] + v
    print(dp[cap])

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-002',
      title: 'Longest Increasing Subsequence',
      chapter: 'python-algorithms',
      topics: ['dp', 'subsequences'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Line 1: n (1 <= n <= 2000). Line 2: n integers. Print the length of the longest strictly increasing subsequence (elements must grow in value, equal neighbours do not count).',
      hint: 'dp[i] = 1 + max(dp[j] for j < i with a[j] < a[i]). The O(n^2) table is plenty here; the bisect trick is a bonus.',
      starter: String.raw`
def lis_length(a):
    # TODO: O(n^2) dp over best subsequence ending at each index
    return 0

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n = int(data[0])
    a = list(map(int, data[1:1 + n]))
    print(lis_length(a))

main()`,
      tests: [
        { name: 'Classic example', stdin: '8\n10 9 2 5 3 7 101 18\n', expect: '4', match: 'exact' },
        { name: 'Strictly decreasing', stdin: '6\n5 4 3 2 1\n', expect: '1', match: 'exact' },
        { name: 'Duplicates are not increasing', stdin: '7\n1 3 3 2 4 4 5\n', expect: '4', match: 'exact', hidden: true },
        { name: 'Single element', stdin: '1\n42\n', expect: '1', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def lis_length(a):
    n = len(a)
    dp = [1] * n
    for i in range(n):
        for j in range(i):
            if a[j] < a[i] and dp[j] + 1 > dp[i]:
                dp[i] = dp[j] + 1
    return max(dp)

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n = int(data[0])
    a = list(map(int, data[1:1 + n]))
    print(lis_length(a))

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-003',
      title: 'Edit Distance',
      chapter: 'python-algorithms',
      topics: ['dp', 'strings'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Read two lowercase words on separate lines (up to 500 characters each). Print the Levenshtein distance: the minimum number of single-character insertions, deletions or substitutions that turn the first word into the second.',
      hint: 'Two-row DP: cur[j] = prev[j-1] if characters match, else 1 + min(prev[j], cur[j-1], prev[j-1]). Keep only the previous row to stay O(len(b)) in memory.',
      starter: String.raw`
def edit_distance(a, b):
    # TODO: rolling two-row Levenshtein table
    return 0

def main():
    a = input().strip()
    b = input().strip()
    print(edit_distance(a, b))

main()`,
      tests: [
        { name: 'Kitten to sitting', stdin: 'kitten\nsitting\n', expect: '3', match: 'exact' },
        { name: 'Flaw to lawn', stdin: 'flaw\nlawn\n', expect: '2', match: 'exact' },
        { name: 'Identical words', stdin: 'python\npython\n', expect: '0', match: 'exact', hidden: true },
        { name: 'The heavyweight pair', stdin: 'intention\nexecution\n', expect: '5', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def edit_distance(a, b):
    m, n = len(a), len(b)
    prev = list(range(n + 1))
    for i in range(1, m + 1):
        cur = [i] + [0] * n
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                cur[j] = prev[j - 1]
            else:
                cur[j] = 1 + min(prev[j], cur[j - 1], prev[j - 1])
        prev = cur
    return prev[n]

def main():
    a = input().strip()
    b = input().strip()
    print(edit_distance(a, b))

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-004',
      title: 'Grid Paths With Obstacles',
      chapter: 'python-algorithms',
      topics: ['dp', 'grids'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Line 1: "r c" (1 <= r, c <= 100). The next r lines are the grid: . is open, # is blocked. Count the paths from the top-left cell to the bottom-right cell moving only right or down, modulo 1000000007. If the start or the end cell is blocked the answer is 0.',
      hint: 'Sweep row by row with a 1-D dp: blocked cells reset to 0, every other cell adds the value from above (already in dp[j]) and from the left (dp[j-1]).',
      starter: String.raw`
MOD = 10**9 + 7

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    r, c = int(data[0]), int(data[1])
    grid = data[2:2 + r]
    dp = [0] * c
    # TODO: handle blocked cells, accumulate right/down paths
    print(dp[c - 1] % MOD)

main()`,
      tests: [
        { name: 'Around the wall', stdin: '3 3\n...\n.#.\n...\n', expect: '2', match: 'exact' },
        { name: 'Single cell', stdin: '1 1\n.\n', expect: '1', match: 'exact' },
        { name: 'Blocked start', stdin: '2 2\n#.\n..\n', expect: '0', match: 'exact', hidden: true },
        { name: 'Open two by three', stdin: '2 3\n...\n...\n', expect: '3', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
MOD = 10**9 + 7

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    r, c = int(data[0]), int(data[1])
    grid = data[2:2 + r]
    if grid[0][0] == '#' or grid[r - 1][c - 1] == '#':
        print(0)
        return
    dp = [0] * c
    dp[0] = 1
    for i in range(r):
        for j in range(c):
            if grid[i][j] == '#':
                dp[j] = 0
            elif j > 0:
                dp[j] = (dp[j] + dp[j - 1]) % MOD
    print(dp[c - 1])

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-005',
      title: 'Coin Change Ways',
      chapter: 'python-algorithms',
      topics: ['dp', 'counting'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Line 1: the amount A (0 <= A <= 1000). Line 2: distinct coin denominations (unlimited supply). Print the number of distinct combinations that make A, where order does not matter (2+3 and 3+2 are the same combination). There is exactly one way to make 0: take nothing.',
      hint: 'Loop the coins in the OUTER loop and the amounts in the inner loop — that counts combinations. Swapping the loops would count ordered sequences instead.',
      starter: String.raw`
def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    amount = int(data[0])
    coins = sorted(set(map(int, data[1:])))
    dp = [0] * (amount + 1)
    dp[0] = 1
    # TODO: coins outside, amounts inside
    print(dp[amount])

main()`,
      tests: [
        { name: 'Classic five', stdin: '5\n1 2 5\n', expect: '4', match: 'exact' },
        { name: 'No way', stdin: '3\n2\n', expect: '0', match: 'exact' },
        { name: 'Four coins', stdin: '10\n2 3 5 6\n', expect: '5', match: 'exact', hidden: true },
        { name: 'The empty combination', stdin: '0\n1 2\n', expect: '1', match: 'exact', hidden: true }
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
    amount = int(data[0])
    coins = sorted(set(map(int, data[1:])))
    dp = [0] * (amount + 1)
    dp[0] = 1
    for c in coins:
        for x in range(c, amount + 1):
            dp[x] += dp[x - c]
    print(dp[amount])

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-006',
      title: 'BFS Shortest Path, Lex Smallest',
      chapter: 'python-algorithms',
      topics: ['bfs', 'graphs', 'greedy'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Line 1: "n m s t" (nodes numbered 1..n). Next m lines: undirected edges "u v". Print the shortest distance from s to t, then the lexicographically smallest shortest path on the second line (node ids space separated). If t is unreachable print exactly UNREACHABLE and nothing else. If s equals t the distance is 0 and the path is just s.',
      hint: 'BFS from t to get dist-to-t for every node. Then walk from s, always stepping to the smallest-numbered neighbour whose distance is exactly one less — that greedy walk is the lexicographically smallest shortest path.',
      starter: String.raw`
def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n, m, s, t = int(data[0]), int(data[1]), int(data[2]), int(data[3])
    adj = [[] for _ in range(n + 1)]
    pos = 4
    for _ in range(m):
        u, v = int(data[pos]), int(data[pos + 1])
        pos += 2
        adj[u].append(v)
        adj[v].append(u)
    # TODO: BFS from t, then greedy walk from s
    pass

main()`,
      tests: [
        { name: 'Tie between two routes', stdin: '5 5 1 5\n1 2\n1 3\n2 4\n3 4\n4 5\n', expect: '3\n1 2 4 5', match: 'exact' },
        { name: 'Shortcut wins', stdin: '5 6 1 5\n1 2\n1 3\n2 4\n3 4\n4 5\n1 4\n', expect: '2\n1 4 5', match: 'exact', hidden: true },
        { name: 'Start equals target', stdin: '4 2 2 2\n1 2\n3 4\n', expect: '0\n2', match: 'exact', hidden: true },
        { name: 'Disconnected', stdin: '3 1 1 3\n1 2\n', expect: 'UNREACHABLE', match: 'exact', hidden: true }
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
    n, m, s, t = int(data[0]), int(data[1]), int(data[2]), int(data[3])
    adj = [[] for _ in range(n + 1)]
    pos = 4
    for _ in range(m):
        u, v = int(data[pos]), int(data[pos + 1])
        pos += 2
        adj[u].append(v)
        adj[v].append(u)
    dist = [-1] * (n + 1)
    dist[t] = 0
    dq = [t]           # plain list + front pointer = O(1) queue, no imports
    qi = 0
    while qi < len(dq):
        u = dq[qi]
        qi += 1
        for w in adj[u]:
            if dist[w] == -1:
                dist[w] = dist[u] + 1
                dq.append(w)
    if dist[s] == -1:
        print('UNREACHABLE')
        return
    path = [s]
    cur = s
    while cur != t:
        best = None
        for w in adj[cur]:
            if dist[w] == dist[cur] - 1:
                if best is None or w < best:
                    best = w
        cur = best
        path.append(cur)
    print(dist[s])
    print(' '.join(map(str, path)))

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-007',
      title: 'Connected Components',
      chapter: 'python-data-structures',
      topics: ['dfs', 'graphs', 'stacks'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Line 1: "n m" (nodes 1..n). Next m lines: undirected edges "u v". Print "COMPONENTS: k" where k is the number of connected components, then "SIZES: ..." with the component sizes in ascending order, space separated. An explicit stack (iterative DFS) or BFS both work — deep recursion is not needed.',
      hint: 'Iterate start nodes 1..n; whenever one is unvisited, flood its component with an explicit stack and count the popped nodes. Collect sizes, sort, print.',
      starter: String.raw`
def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n, m = int(data[0]), int(data[1])
    adj = [[] for _ in range(n + 1)]
    pos = 2
    for _ in range(m):
        u, v = int(data[pos]), int(data[pos + 1])
        pos += 2
        adj[u].append(v)
        adj[v].append(u)
    # TODO: flood-fill every unvisited node, collect component sizes
    pass

main()`,
      tests: [
        { name: 'Triangles and a loner', stdin: '7 5\n1 2\n2 3\n4 5\n5 6\n6 4\n', expect: 'COMPONENTS: 3\nSIZES: 1 3 3', match: 'exact' },
        { name: 'One long chain', stdin: '5 4\n1 2\n2 3\n3 4\n4 5\n', expect: 'COMPONENTS: 1\nSIZES: 5', match: 'exact', hidden: true },
        { name: 'No edges at all', stdin: '4 0\n', expect: 'COMPONENTS: 4\nSIZES: 1 1 1 1', match: 'exact', hidden: true }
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
    n, m = int(data[0]), int(data[1])
    adj = [[] for _ in range(n + 1)]
    pos = 2
    for _ in range(m):
        u, v = int(data[pos]), int(data[pos + 1])
        pos += 2
        adj[u].append(v)
        adj[v].append(u)
    seen = [False] * (n + 1)
    sizes = []
    for start in range(1, n + 1):
        if not seen[start]:
            stack = [start]
            seen[start] = True
            size = 0
            while stack:
                u = stack.pop()
                size += 1
                for w in adj[u]:
                    if not seen[w]:
                        seen[w] = True
                        stack.append(w)
            sizes.append(size)
    sizes.sort()
    print('COMPONENTS:', len(sizes))
    print('SIZES:', ' '.join(map(str, sizes)))

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-008',
      title: 'Topological Sort, Kahn',
      chapter: 'python-algorithms',
      topics: ['topological-sort', 'graphs', 'indegree'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Line 1: "n m" (nodes 1..n). Next m lines: directed edges "u v" meaning u must come before v. Print the lexicographically smallest topological order (space separated, always pick the smallest node whose prerequisites are all placed). If no valid order exists print exactly CYCLE.',
      hint: 'Kahn with a minimum pick: keep the zero-indegree nodes in a sorted structure (or rescan for the smallest). Decrease indegrees as you emit nodes; if fewer than n nodes come out, a cycle remains.',
      starter: String.raw`
def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n, m = int(data[0]), int(data[1])
    adj = [[] for _ in range(n + 1)]
    indeg = [0] * (n + 1)
    pos = 2
    for _ in range(m):
        u, v = int(data[pos]), int(data[pos + 1])
        pos += 2
        adj[u].append(v)
        indeg[v] += 1
    # TODO: repeatedly emit the smallest ready node
    pass

main()`,
      tests: [
        { name: 'Two sources fight it out', stdin: '6 6\n6 3\n6 1\n5 1\n5 2\n3 4\n1 4\n', expect: '5 2 6 1 3 4', match: 'exact' },
        { name: 'Straight line backwards', stdin: '4 3\n4 3\n3 2\n2 1\n', expect: '4 3 2 1', match: 'exact', hidden: true },
        { name: 'Triangle deadlock', stdin: '3 3\n1 2\n2 3\n3 1\n', expect: 'CYCLE', match: 'exact', hidden: true }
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
    n, m = int(data[0]), int(data[1])
    adj = [[] for _ in range(n + 1)]
    indeg = [0] * (n + 1)
    pos = 2
    for _ in range(m):
        u, v = int(data[pos]), int(data[pos + 1])
        pos += 2
        adj[u].append(v)
        indeg[v] += 1
    order = []
    done = [False] * (n + 1)
    for _ in range(n):
        pick = 0
        for v in range(1, n + 1):
            if not done[v] and indeg[v] == 0:
                pick = v
                break
        if pick == 0:
            print('CYCLE')
            return
        done[pick] = True
        order.append(pick)
        for v in adj[pick]:
            indeg[v] -= 1
    print(' '.join(map(str, order)))

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-009',
      title: 'Cycle Detection',
      chapter: 'python-data-structures',
      topics: ['union-find', 'graphs'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Line 1: "n m" (nodes 1..n, undirected simple graph — no parallel edges; a self-loop u u counts as a cycle). Next m lines: edges "u v". Print CYCLE if the graph contains at least one cycle, otherwise print ACYCLIC.',
      hint: 'Union-Find: for every edge, find the roots of both endpoints. Equal roots mean the edge closes a cycle; otherwise union them. Path halving keeps the finds fast.',
      starter: String.raw`
def find(parent, x):
    # TODO: follow parent pointers with path halving
    return x

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n, m = int(data[0]), int(data[1])
    parent = list(range(n + 1))
    has_cycle = False
    pos = 2
    for _ in range(m):
        u, v = int(data[pos]), int(data[pos + 1])
        pos += 2
        # TODO: union the roots, flag a cycle when they already match
        pass
    print('CYCLE' if has_cycle else 'ACYCLIC')

main()`,
      tests: [
        { name: 'Square closes on itself', stdin: '4 4\n1 2\n2 3\n3 4\n4 1\n', expect: 'CYCLE', match: 'exact' },
        { name: 'Plain tree', stdin: '4 3\n1 2\n2 3\n3 4\n', expect: 'ACYCLIC', match: 'exact' },
        { name: 'Self-loop counts', stdin: '3 2\n1 1\n2 3\n', expect: 'CYCLE', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def find(parent, x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x

def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n, m = int(data[0]), int(data[1])
    parent = list(range(n + 1))
    has_cycle = False
    pos = 2
    for _ in range(m):
        u, v = int(data[pos]), int(data[pos + 1])
        pos += 2
        ru, rv = find(parent, u), find(parent, v)
        if ru == rv:
            has_cycle = True
        else:
            parent[ru] = rv
    print('CYCLE' if has_cycle else 'ACYCLIC')

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-010',
      title: 'N-Queens Counter',
      chapter: 'python-functions',
      topics: ['backtracking', 'recursion'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Read n (1 <= n <= 6). Count the ways to place n queens on an n by n board so that no two share a row, column or diagonal, and print that number. Backtracking row by row with three occupied-arrays (columns, both diagonal directions) is the intended approach.',
      hint: 'Place queens one row at a time. For row r and column c the two diagonals are r - c + n and r + c — mark all three tracks on the way in, unmark on the way out.',
      starter: String.raw`
def count_queens(n):
    cols = [False] * n
    diag1 = [False] * (2 * n)  # r - c + n
    diag2 = [False] * (2 * n)  # r + c
    count = 0
    # TODO: recursive placement with backtracking
    return count

def main():
    n = int(input())
    print(count_queens(n))

main()`,
      tests: [
        { name: 'Four queens', stdin: '4\n', expect: '2', match: 'exact' },
        { name: 'Five queens', stdin: '5\n', expect: '10', match: 'exact' },
        { name: 'Six queens', stdin: '6\n', expect: '4', match: 'exact', hidden: true },
        { name: 'Impossible two', stdin: '2\n', expect: '0', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def count_queens(n):
    cols = [False] * n
    diag1 = [False] * (2 * n)  # r - c + n
    diag2 = [False] * (2 * n)  # r + c
    count = 0

    def place(r):
        nonlocal count
        if r == n:
            count += 1
            return
        for c in range(n):
            if cols[c] or diag1[r - c + n] or diag2[r + c]:
                continue
            cols[c] = diag1[r - c + n] = diag2[r + c] = True
            place(r + 1)
            cols[c] = diag1[r - c + n] = diag2[r + c] = False

    place(0)
    return count

def main():
    n = int(input())
    print(count_queens(n))

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-011',
      title: 'Beautiful Permutations',
      chapter: 'python-algorithms',
      topics: ['backtracking', 'permutations'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'A permutation of 1..n is beautiful when the absolute difference of every adjacent pair is at least 2 (no neighbours like 4,5 or 2,3). Read n (1 <= n <= 7) and print how many beautiful permutations exist. For n=4 the two beautiful ones are 2 4 1 3 and 3 1 4 2.',
      hint: 'Backtrack: try each unused value after the previous one, pruning as soon as abs(x - prev) < 2. The pruning keeps the tiny search space snappy even at n = 7.',
      starter: String.raw`
def count_beautiful(n):
    used = [False] * (n + 1)
    count = 0
    # TODO: recursive build with the neighbour constraint
    return count

def main():
    n = int(input())
    print(count_beautiful(n))

main()`,
      tests: [
        { name: 'Four values', stdin: '4\n', expect: '2', match: 'exact' },
        { name: 'Five values', stdin: '5\n', expect: '14', match: 'exact' },
        { name: 'Six values', stdin: '6\n', expect: '90', match: 'exact', hidden: true },
        { name: 'Two values fail', stdin: '2\n', expect: '0', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def count_beautiful(n):
    used = [False] * (n + 1)
    count = 0

    def go(prev, placed):
        nonlocal count
        if placed == n:
            count += 1
            return
        for x in range(1, n + 1):
            if not used[x] and (placed == 0 or abs(x - prev) >= 2):
                used[x] = True
                go(x, placed + 1)
                used[x] = False

    go(0, 0)
    return count

def main():
    n = int(input())
    print(count_beautiful(n))

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-012',
      title: 'Sudoku Validator',
      chapter: 'python-data-structures',
      topics: ['validation', 'sets', 'matrices'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Read 9 lines of 9 characters: digits 1-9 or . for an empty cell. Verify no digit repeats within any row, column or 3x3 box (empty cells are ignored). Report order matters: scan all rows top to bottom first, then all columns left to right, then the boxes in reading order (left to right, top to bottom). Print VALID if nothing repeats, otherwise the first violation as ROW r, COL c or BOX b with 1-based indices.',
      hint: 'One set per unit, add digits as you meet them; a digit already in the set is the violation. Three sequential sweeps with early return give the required precedence for free.',
      starter: String.raw`
def main():
    grid = [input().strip() for _ in range(9)]
    # TODO: rows, then columns, then boxes — first violation wins
    print('VALID')

main()`,
      tests: [
        { name: 'Valid partial board', stdin: '53..7....\n6..195...\n.98....6.\n8...6...3\n4..8.3..1\n7...2...6\n.6....28.\n...419..5\n....8..79\n', expect: 'VALID', match: 'exact' },
        { name: 'Row clash', stdin: '53..7....\n6..195...\n.98.6..6.\n8...6...3\n4..8.3..1\n7...2...6\n.6....28.\n...419..5\n....8..79\n', expect: 'ROW 3', match: 'exact' },
        { name: 'Box clash only', stdin: '53..7....\n6..195...\n398....6.\n8...6...3\n4..8.3..1\n7...2...6\n.6....28.\n...419..5\n....8..79\n', expect: 'BOX 1', match: 'exact', hidden: true },
        { name: 'Column clash', stdin: '53..7....\n6..195...\n.98....6.\n8...6...3\n4..8.3..1\n7...2...3\n.6....28.\n...419..5\n....8..79\n', expect: 'COL 9', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def main():
    grid = [input().strip() for _ in range(9)]
    for r in range(9):
        seen = set()
        for c in range(9):
            ch = grid[r][c]
            if ch != '.':
                if ch in seen:
                    print('ROW', r + 1)
                    return
                seen.add(ch)
    for c in range(9):
        seen = set()
        for r in range(9):
            ch = grid[r][c]
            if ch != '.':
                if ch in seen:
                    print('COL', c + 1)
                    return
                seen.add(ch)
    for b in range(9):
        br, bc = (b // 3) * 3, (b % 3) * 3
        seen = set()
        for i in range(br, br + 3):
            for j in range(bc, bc + 3):
                ch = grid[i][j]
                if ch != '.':
                    if ch in seen:
                        print('BOX', b + 1)
                        return
                    seen.add(ch)
    print('VALID')

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-013',
      title: 'Parenthesized Expression Evaluator',
      chapter: 'python-algorithms',
      topics: ['recursive-descent', 'parsing', 'precedence'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Read one line: an arithmetic expression with non-negative integers, the operators + - *, parentheses, and possible spaces. Usual precedence: * before + and -, parentheses override everything. Unary minus never appears. Print the integer result (inputs fit comfortably in Python ints). A recursive-descent parser is the intended tool; eval() is banned.',
      hint: 'Grammar: expression := term ((+|-) term)*; term := factor (* factor)*; factor := number | ( expression ). Keep the position in a one-element list or a mutable index so the nested helpers advance it.',
      starter: String.raw`
def evaluate(expr):
    s = expr.replace(' ', '')
    pos = [0]
    # TODO: expression / term / factor helpers
    return 0

def main():
    line = input().strip()
    print(evaluate(line))

main()`,
      tests: [
        { name: 'Precedence with brackets', stdin: '2*(3+4)-5\n', expect: '9', match: 'exact' },
        { name: 'Two sums multiplied', stdin: '(1+2)*(3+4)\n', expect: '21', match: 'exact', hidden: true },
        { name: 'Triple factors', stdin: '(2+3)*(4-1)*(2)\n', expect: '30', match: 'exact', hidden: true },
        {
          name: 'Probe the parser',
          stdin: '2*(3+4)\n',
          expect: '14\nPROBE 21',
          match: 'exact',
          probe: String.raw`print(evaluate('2*(3+4)'))
print('PROBE', evaluate('(1+2)*(3+4)'))`
        }
      ],
      probe: null,
      solution: String.raw`
def evaluate(expr):
    s = expr.replace(' ', '')
    pos = [0]

    def parse_expression():
        value = parse_term()
        while pos[0] < len(s) and s[pos[0]] in '+-':
            op = s[pos[0]]
            pos[0] += 1
            rhs = parse_term()
            value = value + rhs if op == '+' else value - rhs
        return value

    def parse_term():
        value = parse_factor()
        while pos[0] < len(s) and s[pos[0]] == '*':
            pos[0] += 1
            value = value * parse_factor()
        return value

    def parse_factor():
        if s[pos[0]] == '(':
            pos[0] += 1
            value = parse_expression()
            pos[0] += 1  # consume ')'
            return value
        num = 0
        while pos[0] < len(s) and s[pos[0]].isdigit():
            num = num * 10 + int(s[pos[0]])
            pos[0] += 1
        return num

    return parse_expression()

def main():
    line = input().strip()
    print(evaluate(line))

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-014',
      title: 'CSV Record Aggregator',
      chapter: 'python-data-analysis',
      topics: ['parsing', 'aggregation', 'csv'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Each input line has the shape "name,category,amount": two word fields and an integer amount (a leading - is allowed, surrounding spaces allowed). Lines that do not have exactly 3 non-empty name/category fields with a valid integer amount are malformed and are skipped and counted (completely blank lines are ignored without counting). Print one line per category in alphabetical order as "category total", then a final line "SKIPPED: k" with the number of malformed lines.',
      hint: 'Split on commas, strip each field, validate with str.isdigit plus a leading-minus case, then aggregate in a dict. sorted() over the dict keys gives the output order.',
      starter: String.raw`
def is_int(s):
    # TODO: optional sign, then digits
    return False

def main():
    totals = {}
    skipped = 0
    while True:
        try:
            raw = input()
        except EOFError:
            break
        # TODO: parse, validate, aggregate
        pass
    # TODO: print sorted categories, then SKIPPED: k
    pass

main()`,
      tests: [
        { name: 'Mixed records', stdin: 'alice,food,120\nbob,food,-30\ncarol,books,45\nbad line,books\ndave,toys,10\neve,,5\n', expect: 'books 45\nfood 90\ntoys 10\nSKIPPED: 2', match: 'exact' },
        { name: 'Nothing survives', stdin: 'x,y\na,b,c,d\n', expect: 'SKIPPED: 2', match: 'exact', hidden: true },
        { name: 'All negative', stdin: 'a,t,-5\nb,t,-6\n', expect: 't -11\nSKIPPED: 0', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def is_int(s):
    if s and s[0] in '+-':
        return len(s) > 1 and s[1:].isdigit()
    return s.isdigit()

def main():
    totals = {}
    skipped = 0
    while True:
        try:
            raw = input()
        except EOFError:
            break
        parts = [p.strip() for p in raw.split(',')]
        if len(parts) != 3 or not parts[0] or not parts[1] or not is_int(parts[2]):
            if raw.strip():
                skipped += 1
            continue
        name, cat, amt = parts
        totals[cat] = totals.get(cat, 0) + int(amt)
    for cat in sorted(totals):
        print(cat, totals[cat])
    print('SKIPPED:', skipped)

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-015',
      title: 'Bank Queue Simulation',
      chapter: 'python-data-structures',
      topics: ['queues', 'simulation', 'sorting'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Line 1: n. Next n lines: "name arrival service" (non-negative integers, names are single words). One teller serves customers in order of arrival time — ties broken by input order — starting the service at max(arrival, when the teller becomes free). Print one line per customer in service order: "name start end".',
      hint: 'Sort customers by (arrival, input index), keep a single running "free at" clock, and stamp each customer with start = max(arrival, free) and end = start + service.',
      starter: String.raw`
def main():
    data = []
    while True:
        try:
            data += input().split()
        except EOFError:
            break
    n = int(data[0])
    customers = []
    for i in range(n):
        name = data[1 + 3 * i]
        arrival = int(data[2 + 3 * i])
        service = int(data[3 + 3 * i])
        customers.append((arrival, i, name, service))
    # TODO: sort, run the single teller clock, print service order
    pass

main()`,
      tests: [
        { name: 'Morning rush', stdin: '4\nali 0 5\nsara 2 3\ndan 5 2\nzoe 7 1\n', expect: 'ali 0 5\nsara 5 8\ndan 8 10\nzoe 10 11', match: 'exact' },
        { name: 'Arrivals out of order', stdin: '3\nzoe 10 1\nali 0 5\ndan 2 3\n', expect: 'ali 0 5\ndan 5 8\nzoe 10 11', match: 'exact', hidden: true },
        { name: 'Simultaneous arrivals', stdin: '2\nbob 0 2\namy 0 3\n', expect: 'bob 0 2\namy 2 5', match: 'exact', hidden: true }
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
    n = int(data[0])
    customers = []
    for i in range(n):
        name = data[1 + 3 * i]
        arrival = int(data[2 + 3 * i])
        service = int(data[3 + 3 * i])
        customers.append((arrival, i, name, service))
    customers.sort()
    free = 0
    for arrival, i, name, service in customers:
        start = max(arrival, free)
        end = start + service
        print(name, start, end)
        free = end

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-016',
      title: 'JSON-Lite Flat Parser',
      chapter: 'python-io-strings',
      topics: ['parsing', 'tokenizing', 'json'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Read one line: a flat JSON object — { "key": value, ... } — whose values are double-quoted strings (no escapes), integers (optional leading -), true, false or null. Whitespace may appear between tokens. Parse it by hand (json module banned). Print one line per entry sorted by key: "key = value (type)" where type is string, number, boolean or null (booleans print as true/false, nulls as null). If the line is malformed print exactly PARSE ERROR.',
      hint: 'Skip whitespace, expect the braces and colons at the right spots, and classify each value by its first character. After every value the next meaningful character must be , or } — anything else is malformed.',
      starter: String.raw`
def parse(s):
    # TODO: hand-rolled flat JSON parser, None on any malformation
    return None

def main():
    line = input().strip()
    obj = parse(line)
    if obj is None:
        print('PARSE ERROR')
        return
    for k in sorted(obj):
        v, t = obj[k]
        # TODO: render booleans and nulls, print "key = value (type)"
        pass

main()`,
      tests: [
        { name: 'All four value kinds', stdin: '{"name": "ali", "age": 25, "active": true, "note": null}\n', expect: 'active = true (boolean)\nage = 25 (number)\nname = ali (string)\nnote = null (null)', match: 'exact' },
        { name: 'Broken object', stdin: '{"a": }\n', expect: 'PARSE ERROR', match: 'exact' },
        { name: 'Negative number', stdin: '{"score": -12}\n', expect: 'score = -12 (number)', match: 'exact', hidden: true },
        { name: 'Messy whitespace', stdin: ' { "b" : 2 , "a" : "x" } \n', expect: 'a = x (string)\nb = 2 (number)', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def parse(s):
    n = len(s)

    def ws(i):
        while i < n and s[i] in ' \t':
            i += 1
        return i

    i = ws(0)
    if i >= n or s[i] != '{':
        return None
    i = ws(i + 1)
    obj = {}
    if i < n and s[i] == '}':
        return obj
    while True:
        i = ws(i)
        if i >= n or s[i] != '"':
            return None
        j = s.find('"', i + 1)
        if j == -1:
            return None
        key = s[i + 1:j]
        i = ws(j + 1)
        if i >= n or s[i] != ':':
            return None
        i = ws(i + 1)
        if i >= n:
            return None
        if s[i] == '"':
            j = s.find('"', i + 1)
            if j == -1:
                return None
            val, typ, i = s[i + 1:j], 'string', j + 1
        elif s[i:i + 4] == 'true':
            val, typ, i = True, 'boolean', i + 4
        elif s[i:i + 5] == 'false':
            val, typ, i = False, 'boolean', i + 5
        elif s[i:i + 4] == 'null':
            val, typ, i = None, 'null', i + 4
        else:
            j = i
            if j < n and s[j] in '+-':
                j += 1
            start = j
            while j < n and s[j].isdigit():
                j += 1
            if j == start or (j == start + 1 and s[i] in '+-'):
                return None
            val, typ, i = int(s[i:j]), 'number', j
        i = ws(i)
        if key in obj:
            return None
        obj[key] = (val, typ)
        if i < n and s[i] == ',':
            i += 1
            continue
        if i < n and s[i] == '}':
            return obj
        return None

def main():
    line = input().strip()
    obj = parse(line)
    if obj is None:
        print('PARSE ERROR')
        return
    for k in sorted(obj):
        v, t = obj[k]
        if t == 'boolean':
            v = 'true' if v else 'false'
        elif t == 'null':
            v = 'null'
        print(k, '=', v, '(' + t + ')')

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-017',
      title: 'Line Diff Lite',
      chapter: 'python-algorithms',
      topics: ['lcs', 'dp', 'strings'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Input: a line n1, then n1 lines of text A (they may contain spaces), then a line n2, then n2 lines of text B. Compute the longest common subsequence of the line sequences. Print three lines: "LCS: k", "DELETE: d" (lines of A missing from the LCS, so d = n1 - k) and "INSERT: i" (lines of B not in the LCS, so i = n2 - k).',
      hint: 'Classic LCS table where one unit is a whole line compared with ==. Rolling rows keep memory tiny: cur[j] = prev[j-1] + 1 on a match, else max(prev[j], cur[j-1]).',
      starter: String.raw`
def lcs_len(a, b):
    # TODO: rolling-row LCS over whole lines
    return 0

def main():
    data = []
    while True:
        try:
            data.append(input())
        except EOFError:
            break
    idx = 0
    n1 = int(data[idx].strip()); idx += 1
    a = data[idx:idx + n1]; idx += n1
    n2 = int(data[idx].strip()); idx += 1
    b = data[idx:idx + n2]
    k = lcs_len(a, b)
    print('LCS:', k)
    print('DELETE:', n1 - k)
    print('INSERT:', n2 - k)

main()`,
      tests: [
        { name: 'One line edited', stdin: "3\ndef greet(name):\n    print('hi')\n    return name\n3\ndef greet(name):\n    print('hello')\n    return name\n", expect: 'LCS: 2\nDELETE: 1\nINSERT: 1', match: 'exact' },
        { name: 'Rewritten list', stdin: '3\nalpha\nbeta\ngamma\n4\nbeta\ndelta\ngamma\nepsilon\n', expect: 'LCS: 2\nDELETE: 1\nINSERT: 2', match: 'exact', hidden: true },
        { name: 'Identical inputs', stdin: '2\nx\ny\n2\nx\ny\n', expect: 'LCS: 2\nDELETE: 0\nINSERT: 0', match: 'exact', hidden: true },
        { name: 'Empty second text', stdin: '3\na\nb\nc\n0\n', expect: 'LCS: 0\nDELETE: 3\nINSERT: 0', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def lcs_len(a, b):
    prev = [0] * (len(b) + 1)
    for x in a:
        cur = [0] * (len(b) + 1)
        for j, y in enumerate(b, 1):
            if x == y:
                cur[j] = prev[j - 1] + 1
            else:
                cur[j] = cur[j - 1] if cur[j - 1] > prev[j] else prev[j]
        prev = cur
    return prev[len(b)]

def main():
    data = []
    while True:
        try:
            data.append(input())
        except EOFError:
            break
    idx = 0
    n1 = int(data[idx].strip()); idx += 1
    a = data[idx:idx + n1]; idx += n1
    n2 = int(data[idx].strip()); idx += 1
    b = data[idx:idx + n2]
    k = lcs_len(a, b)
    print('LCS:', k)
    print('DELETE:', n1 - k)
    print('INSERT:', n2 - k)

main()`,
      timeLimit: 30000
    },
    {
      id: 'brutal-018',
      title: 'Bignum Addition',
      chapter: 'python-io-strings',
      topics: ['big-numbers', 'digit-arrays', 'carry'],
      difficulty: 'brutal',
      xp: 150,
      brief: 'Two lines, each a non-negative decimal integer of up to 500 digits (no leading zeros; the number zero is written as 0). Print the sum. The spirit of the task: process digit by digit with a carry — do not lean on Python big ints (int(a) + int(b) would be cheating).',
      hint: 'Walk both strings from the last character backwards, add digits ord(c) - 48 plus carry, emit s % 10 and keep s // 10. One final carry extends the result by a digit.',
      starter: String.raw`
def add_big(a, b):
    # TODO: reverse walk with carry, build the result digits
    return ''

def main():
    a = input().strip()
    b = input().strip()
    print(add_big(a, b))

main()`,
      tests: [
        { name: 'Carry avalanche', stdin: '99999999999999999999\n1\n', expect: '100000000000000000000', match: 'exact' },
        { name: 'Zeros', stdin: '0\n0\n', expect: '0', match: 'exact' },
        { name: 'Two long partners', stdin: '123456789123456789\n987654321987654321\n', expect: '1111111111111111110', match: 'exact', hidden: true },
        { name: 'Single digits', stdin: '5\n7\n', expect: '12', match: 'exact', hidden: true }
      ],
      probe: null,
      solution: String.raw`
def add_big(a, b):
    i, j = len(a) - 1, len(b) - 1
    carry = 0
    out = []
    while i >= 0 or j >= 0 or carry:
        s = carry
        if i >= 0:
            s += ord(a[i]) - 48
            i -= 1
        if j >= 0:
            s += ord(b[j]) - 48
            j -= 1
        out.append(chr(s % 10 + 48))
        carry = s // 10
    return ''.join(reversed(out))

def main():
    a = input().strip()
    b = input().strip()
    print(add_big(a, b))

main()`,
      timeLimit: 30000
    }
  ];
  N.csChallengeChunks = N.csChallengeChunks || [];
  N.csChallengeChunks.push(ITEMS);
})(window.NERDLYY = window.NERDLYY || {});
