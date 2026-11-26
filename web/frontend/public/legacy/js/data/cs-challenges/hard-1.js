/* Nerdlyy CS challenges — Hard tier, part 1 (validated against CPython) */
(function (N) {
  'use strict';
  var ITEMS = [
    {
      id: "hard-001",
      title: "Binary Search Probes",
      chapter: "python-algorithms",
      topics: ["searching", "binary-search", "lists"],
      difficulty: "hard",
      xp: 40,
      brief: "You are given a sorted list of n integers and a target. Run a classic binary search (lo starts at 0, hi at n-1, mid = (lo+hi)//2) and print one line per probe exactly as: `lo=L hi=H mid=M -> V OP T` where V is arr[mid], T is the target and OP is <, > or ==. Stop as soon as a probe compares equal. Then print `Found T at index I in K probes` on success or `T not found after K probes` on failure; K counts every probe line printed (always the word `probes`, even for K = 1).",
      hint: "One while loop is enough: recompute mid each iteration, print the probe line, then move lo or hi. Count the iterations in a variable as you go.",
      starter: String.raw`# Binary search that shows its work.
n = int(input())
arr = list(map(int, input().split()))
target = int(input())

lo = 0
hi = n - 1
probes = 0

# While the window is valid:
#   compute mid, bump probes, print the probe line,
#   then move lo or hi (or stop on a match).
`,
      tests: [
        { name: "Finds the target in the middle", stdin: "9\n2 5 8 12 16 23 38 56 72\n23\n", expect: "lo=0 hi=8 mid=4 -> 16 < 23\nlo=5 hi=8 mid=6 -> 38 > 23\nlo=5 hi=5 mid=5 -> 23 == 23\nFound 23 at index 5 in 3 probes", match: "exact" },
        { name: "Single-element list", stdin: "1\n5\n5\n", expect: "lo=0 hi=0 mid=0 -> 5 == 5\nFound 5 at index 0 in 1 probes", match: "exact" },
        { name: "Missing target probes to exhaustion", stdin: "9\n2 5 8 12 16 23 38 56 72\n70\n", expect: "lo=0 hi=8 mid=4 -> 16 < 70\nlo=5 hi=8 mid=6 -> 38 < 70\nlo=7 hi=8 mid=7 -> 56 < 70\nlo=8 hi=8 mid=8 -> 72 > 70\n70 not found after 4 probes", hidden: true },
        { name: "Target at the very start", stdin: "9\n2 5 8 12 16 23 38 56 72\n2\n", expect: "lo=0 hi=8 mid=4 -> 16 > 2\nlo=0 hi=3 mid=1 -> 5 > 2\nlo=0 hi=0 mid=0 -> 2 == 2\nFound 2 at index 0 in 3 probes", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
arr = list(map(int, input().split()))
target = int(input())
lo, hi = 0, n - 1
probes = 0
found = -1
while lo <= hi:
    mid = (lo + hi) // 2
    probes += 1
    v = arr[mid]
    if v == target:
        print(f"lo={lo} hi={hi} mid={mid} -> {v} == {target}")
        found = mid
        break
    if v < target:
        print(f"lo={lo} hi={hi} mid={mid} -> {v} < {target}")
        lo = mid + 1
    else:
        print(f"lo={lo} hi={hi} mid={mid} -> {v} > {target}")
        hi = mid - 1
if found >= 0:
    print(f"Found {target} at index {found} in {probes} probes")
else:
    print(f"{target} not found after {probes} probes")
`
    },
    {
      id: "hard-002",
      title: "First and Last Occurrence",
      chapter: "python-algorithms",
      topics: ["searching", "binary-search"],
      difficulty: "hard",
      xp: 40,
      brief: "Given a sorted list of n integers that may contain duplicates and q queries, report where each query value lives. For every query print exactly `V occurs from I to J, count = C` where I and J are the first and last indexes of V and C is how many times it appears, or `V not found` if the value is absent. Each query must be answered with two O(log n) boundary binary searches.",
      hint: "Write one helper that finds the leftmost match and mirror it for the rightmost: after hitting a match, keep narrowing instead of stopping.",
      starter: String.raw`# Leftmost and rightmost binary search.
n = int(input())
arr = list(map(int, input().split()))
q = int(input())

def first_index(arr, x):
    # smallest i with arr[i] == x, else -1
    ...

def last_index(arr, x):
    # largest i with arr[i] == x, else -1
    ...

for _ in range(q):
    v = int(input())
    ...
`,
      tests: [
        { name: "Duplicate run and a miss", stdin: "8\n1 2 2 2 3 4 4 5\n3\n2\n4\n6\n", expect: "2 occurs from 1 to 3, count = 3\n4 occurs from 5 to 6, count = 2\n6 not found", match: "exact" },
        { name: "Singletons and absent small value", stdin: "8\n1 2 2 2 3 4 4 5\n3\n1\n5\n0\n", expect: "1 occurs from 0 to 0, count = 1\n5 occurs from 7 to 7, count = 1\n0 not found", match: "exact" },
        { name: "Whole array is one value", stdin: "4\n7 7 7 7\n1\n7\n", expect: "7 occurs from 0 to 3, count = 4", hidden: true }
      ],
      probe: null,
      solution: String.raw`def first_index(arr, x):
    lo, hi, ans = 0, len(arr) - 1, -1
    while lo <= hi:
        mid = (lo + hi) // 2
        if arr[mid] == x:
            ans = mid
            hi = mid - 1
        elif arr[mid] < x:
            lo = mid + 1
        else:
            hi = mid - 1
    return ans

def last_index(arr, x):
    lo, hi, ans = 0, len(arr) - 1, -1
    while lo <= hi:
        mid = (lo + hi) // 2
        if arr[mid] == x:
            ans = mid
            lo = mid + 1
        elif arr[mid] < x:
            lo = mid + 1
        else:
            hi = mid - 1
    return ans

n = int(input())
arr = list(map(int, input().split()))
q = int(input())
for _ in range(q):
    v = int(input())
    i = first_index(arr, v)
    if i == -1:
        print(f"{v} not found")
    else:
        j = last_index(arr, v)
        print(f"{v} occurs from {i} to {j}, count = {j - i + 1}")
`
    },
    {
      id: "hard-003",
      title: "Search a Rotated Array",
      chapter: "python-algorithms",
      topics: ["searching", "binary-search", "lists"],
      difficulty: "hard",
      xp: 40,
      brief: "A sorted array of n distinct integers was rotated at an unknown pivot, e.g. 4 5 6 7 0 1 2. Read n, the array, and a target, then print just the index of the target, or -1 if it is absent. A clever O(log n) binary search can do this: at every step one half of the window is still properly sorted, so decide which half is sorted and whether the target lies inside it.",
      hint: "At any mid, compare arr[lo] with arr[mid] to learn which side is sorted. Then a single range check tells you whether to search that side or the other one.",
      starter: String.raw`# Rotated sorted array — one half is always sorted.
n = int(input())
arr = list(map(int, input().split()))
target = int(input())

lo, hi = 0, n - 1
ans = -1

# loop: is the left half sorted? is the target inside it?
print(ans)
`,
      tests: [
        { name: "Pivot in the middle", stdin: "7\n4 5 6 7 0 1 2\n0\n", expect: "4", match: "exact" },
        { name: "Target in the second half", stdin: "5\n3 4 5 1 2\n5\n", expect: "2", match: "exact" },
        { name: "Absent target", stdin: "7\n4 5 6 7 0 1 2\n3\n", expect: "-1", hidden: true },
        { name: "No rotation, single element", stdin: "1\n1\n1\n", expect: "0", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
arr = list(map(int, input().split()))
target = int(input())
lo, hi = 0, n - 1
ans = -1
while lo <= hi:
    mid = (lo + hi) // 2
    if arr[mid] == target:
        ans = mid
        break
    if arr[lo] <= arr[mid]:
        if arr[lo] <= target < arr[mid]:
            hi = mid - 1
        else:
            lo = mid + 1
    else:
        if arr[mid] < target <= arr[hi]:
            lo = mid + 1
        else:
            hi = mid - 1
print(ans)
`
    },
    {
      id: "hard-004",
      title: "Insertion Point",
      chapter: "python-algorithms",
      topics: ["searching", "binary-search", "lists"],
      difficulty: "hard",
      xp: 40,
      brief: "Read a sorted list of n integers and a target. Print a single integer: the index where the target is found, or — if it is missing — the index where it should be inserted so the list stays sorted. The answer for a target smaller than every element is 0, and for one larger than every element it is n.",
      hint: "Search for the first index whose value is greater than or equal to the target; that index doubles as the insert position.",
      starter: String.raw`# Find where target lives — or belongs.
n = int(input())
arr = list(map(int, input().split()))
target = int(input())

lo, hi = 0, n
# invariant: everything before lo is < target,
# everything from hi onwards is >= target
`,
      tests: [
        { name: "Already present", stdin: "4\n1 3 5 7\n5\n", expect: "2", match: "exact" },
        { name: "Past the end", stdin: "4\n1 3 5 7\n8\n", expect: "4", match: "exact" },
        { name: "Between two elements", stdin: "4\n1 3 5 7\n4\n", expect: "2", hidden: true },
        { name: "Before everything", stdin: "4\n1 3 5 7\n0\n", expect: "0", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
arr = list(map(int, input().split()))
target = int(input())
lo, hi = 0, n
while lo < hi:
    mid = (lo + hi) // 2
    if arr[mid] < target:
        lo = mid + 1
    else:
        hi = mid
print(lo)
`
    },
    {
      id: "hard-005",
      title: "Integer Square Root",
      chapter: "python-algorithms",
      topics: ["searching", "binary-search", "math"],
      difficulty: "hard",
      xp: 40,
      brief: "Implement `def isqrt(n):` that returns the integer square root of a non-negative integer n — the largest whole number x with x * x <= n — using binary search. No math.sqrt and no ** 0.5 allowed. The grader's driver reads a count T, then T values of n (each can be up to two billion), and prints one answer per line.",
      hint: "Binary search the answer between 0 and n, remembering the biggest mid whose square is still <= n.",
      starter: String.raw`# Integer square root by binary search.
def isqrt(n):
    # largest whole x with x * x <= n
    ...
`,
      tests: [
        { name: "Perfect square, non-square, zero", stdin: "3\n16\n17\n0\n", expect: "4\n4\n0", match: "exact" },
        { name: "Just below a square", stdin: "2\n99\n100\n", expect: "9\n10", match: "exact" },
        { name: "Small and huge inputs", stdin: "2\n1\n2147395599\n", expect: "1\n46339", hidden: true }
      ],
      probe: String.raw`t = int(input())
for _ in range(t):
    print(isqrt(int(input())))
`,
      solution: String.raw`def isqrt(n):
    lo, hi = 0, n
    best = 0
    while lo <= hi:
        mid = (lo + hi) // 2
        if mid * mid <= n:
            best = mid
            lo = mid + 1
        else:
            hi = mid - 1
    return best
`
    },
    {
      id: "hard-006",
      title: "Peak Element",
      chapter: "python-algorithms",
      topics: ["searching", "binary-search", "lists"],
      difficulty: "hard",
      xp: 40,
      brief: "A bitonic list of n distinct integers rises strictly, then falls strictly; neighbours outside the list count as -infinity, so a list sorted one way has its peak at an end and such a peak is always unique. Read n and the list, then print exactly `Peak V at index I` where V is the peak value and I its index. A binary search comparing arr[mid] with arr[mid + 1] finds it in O(log n).",
      hint: "If arr[mid] < arr[mid + 1] you are on the rising slope, so the peak lies to the right; otherwise it is at mid or to the left.",
      starter: String.raw`# Bitonic peak — compare arr[mid] with arr[mid + 1].
n = int(input())
arr = list(map(int, input().split()))

lo, hi = 0, n - 1
# narrow the window until lo == hi
`,
      tests: [
        { name: "Rise then fall", stdin: "7\n1 3 8 12 9 5 2\n", expect: "Peak 12 at index 3", match: "exact" },
        { name: "Only downhill", stdin: "6\n9 7 5 3 1 0\n", expect: "Peak 9 at index 0", match: "exact" },
        { name: "Only uphill", stdin: "5\n10 20 30 40 50\n", expect: "Peak 50 at index 4", hidden: true },
        { name: "Short bitonic list", stdin: "4\n2 4 6 3\n", expect: "Peak 6 at index 2", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
arr = list(map(int, input().split()))
lo, hi = 0, n - 1
while lo < hi:
    mid = (lo + hi) // 2
    if arr[mid] < arr[mid + 1]:
        lo = mid + 1
    else:
        hi = mid
print(f"Peak {arr[lo]} at index {lo}")
`
    },
    {
      id: "hard-007",
      title: "Bubble Sort Passes",
      chapter: "python-algorithms",
      topics: ["sorting", "loops", "lists"],
      difficulty: "hard",
      xp: 40,
      brief: "Simulate bubble sort on a list of n integers. Run exactly n-1 passes; in each pass compare every adjacent pair from the start and swap when the left one is bigger. After each pass print the whole list space-separated on its own line, even if nothing changed. Finally print `Sorted in K swaps` where K is the total number of adjacent swaps performed.",
      hint: "After pass p the last p elements are already in place, so the inner loop can shrink each time. Count a swap only when two elements actually trade places.",
      starter: String.raw`# Bubble sort, one printed snapshot per pass.
n = int(input())
arr = list(map(int, input().split()))

swaps = 0
# for each pass, for each adjacent pair...
`,
      tests: [
        { name: "Typical shuffle", stdin: "5\n5 1 4 2 8\n", expect: "1 4 2 5 8\n1 2 4 5 8\n1 2 4 5 8\n1 2 4 5 8\nSorted in 4 swaps", match: "exact" },
        { name: "Already sorted", stdin: "3\n1 2 3\n", expect: "1 2 3\n1 2 3\nSorted in 0 swaps", match: "exact" },
        { name: "Reverse sorted", stdin: "3\n3 2 1\n", expect: "2 1 3\n1 2 3\nSorted in 3 swaps", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
arr = list(map(int, input().split()))
swaps = 0
for p in range(n - 1):
    for i in range(n - 1 - p):
        if arr[i] > arr[i + 1]:
            arr[i], arr[i + 1] = arr[i + 1], arr[i]
            swaps += 1
    print(" ".join(map(str, arr)))
print(f"Sorted in {swaps} swaps")
`
    },
    {
      id: "hard-008",
      title: "Selection Sort Passes",
      chapter: "python-algorithms",
      topics: ["sorting", "loops", "lists"],
      difficulty: "hard",
      xp: 40,
      brief: "Simulate selection sort on a list of n integers. In each pass i from 0 to n-2, find the index of the minimum of arr[i:], swap that element with arr[i] (skip the swap if it is already in place), then print the whole list space-separated on its own line. After the last pass print `Total swaps: K`, counting only passes that actually swapped.",
      hint: "Track the index of the minimum, not just its value, and remember to skip the swap when the minimum is already at position i.",
      starter: String.raw`# Selection sort, one printed snapshot per pass.
n = int(input())
arr = list(map(int, input().split()))

swaps = 0
# find the minimum of the unsorted part, swap it into place
`,
      tests: [
        { name: "Classic example", stdin: "5\n64 25 12 22 11\n", expect: "11 25 12 22 64\n11 12 25 22 64\n11 12 22 25 64\n11 12 22 25 64\nTotal swaps: 3", match: "exact" },
        { name: "Two elements", stdin: "2\n2 1\n", expect: "1 2\nTotal swaps: 1", match: "exact" },
        { name: "Reverse sorted", stdin: "5\n5 4 3 2 1\n", expect: "1 4 3 2 5\n1 2 3 4 5\n1 2 3 4 5\n1 2 3 4 5\nTotal swaps: 2", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
arr = list(map(int, input().split()))
swaps = 0
for i in range(n - 1):
    min_idx = i
    for j in range(i + 1, n):
        if arr[j] < arr[min_idx]:
            min_idx = j
    if min_idx != i:
        arr[i], arr[min_idx] = arr[min_idx], arr[i]
        swaps += 1
    print(" ".join(map(str, arr)))
print(f"Total swaps: {swaps}")
`
    },
    {
      id: "hard-009",
      title: "Insertion Sort Passes",
      chapter: "python-algorithms",
      topics: ["sorting", "loops", "lists"],
      difficulty: "hard",
      xp: 40,
      brief: "Simulate insertion sort on a list of n integers. For each element from index 1 to n-1, shift every bigger element one step right until the key drops into place, then print the whole list space-separated on its own line. After the final insertion print `Shifts: K` where K is the total number of single-position shifts performed (a swap-free insert shifts nothing).",
      hint: "Everything left of the key is already sorted; shift elements greater than the key one step right, then drop the key into the gap.",
      starter: String.raw`# Insertion sort, one printed snapshot per insertion.
n = int(input())
arr = list(map(int, input().split()))

shifts = 0
# shift bigger elements right, drop the key in
`,
      tests: [
        { name: "Mixed list", stdin: "4\n7 3 5 2\n", expect: "3 7 5 2\n3 5 7 2\n2 3 5 7\nShifts: 5", match: "exact" },
        { name: "Already sorted", stdin: "4\n1 2 3 4\n", expect: "1 2 3 4\n1 2 3 4\n1 2 3 4\nShifts: 0", match: "exact" },
        { name: "Reverse sorted", stdin: "4\n4 3 2 1\n", expect: "3 4 2 1\n2 3 4 1\n1 2 3 4\nShifts: 6", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
arr = list(map(int, input().split()))
shifts = 0
for i in range(1, n):
    key = arr[i]
    j = i - 1
    while j >= 0 and arr[j] > key:
        arr[j + 1] = arr[j]
        shifts += 1
        j -= 1
    arr[j + 1] = key
    print(" ".join(map(str, arr)))
print(f"Shifts: {shifts}")
`
    },
    {
      id: "hard-010",
      title: "Merge Two Sorted Lists",
      chapter: "python-algorithms",
      topics: ["sorting", "merging", "lists"],
      difficulty: "hard",
      xp: 40,
      brief: "Read two sorted lists and merge them into one sorted list without calling sort() or sorted(). Input layout: line 1 is n, line 2 holds the n values of list A, line 3 is m, line 4 holds the m values of list B. Walk two pointers, always taking the smaller current value, and take from A on ties. Print the merged list space-separated on one line. n or m may be 0 (the matching value line is then empty).",
      hint: "Keep one pointer per list; when one list empties, copy the rest of the other. Comparing with <= makes ties come out in the right order.",
      starter: String.raw`# Merge two sorted lists without sort().
n = int(input())
a = list(map(int, input().split()))
m = int(input())
b = list(map(int, input().split()))

i, j = 0, 0
merged = []
# take the smaller head; ties go to a
`,
      tests: [
        { name: "Alternating values", stdin: "3\n1 3 5\n3\n2 4 6\n", expect: "1 2 3 4 5 6", match: "exact" },
        { name: "Unequal lengths", stdin: "2\n2 9\n3\n1 10 20\n", expect: "1 2 9 10 20", match: "exact" },
        { name: "Duplicates across lists", stdin: "4\n1 2 2 5\n3\n2 3 7\n", expect: "1 2 2 2 3 5 7", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
a = list(map(int, input().split()))
m = int(input())
b = list(map(int, input().split()))
i = j = 0
out = []
while i < n and j < m:
    if a[i] <= b[j]:
        out.append(a[i])
        i += 1
    else:
        out.append(b[j])
        j += 1
while i < n:
    out.append(a[i])
    i += 1
while j < m:
    out.append(b[j])
    j += 1
print(" ".join(map(str, out)))
`
    },
    {
      id: "hard-011",
      title: "Tournament Rankings",
      chapter: "python-algorithms",
      topics: ["sorting", "tuples", "ranking"],
      difficulty: "hard",
      xp: 40,
      brief: "Rank n students from a contest. Line 1 is n; the next n lines are `name marks` where marks is an integer. Order the students by marks descending, breaking ties by name ascending, and assign competition ranks: equal marks share the same rank and the next rank skips ahead (1, 1, 3, 4). Print one line per student as `R. Name Marks` — rank, a dot, a space, the name, a space, the marks.",
      hint: "Sort with a tuple key first, then walk the sorted list handing out ranks — the rank only changes when the marks change.",
      starter: String.raw`# Contest rankings with shared ranks.
n = int(input())
students = []
for _ in range(n):
    name, marks = input().split()
    students.append((name, int(marks)))

# sort by (-marks, name), then hand out ranks
`,
      tests: [
        { name: "Ties at the top", stdin: "4\nAyesha 95\nBilal 88\nSara 95\nDanial 70\n", expect: "1. Ayesha 95\n1. Sara 95\n3. Bilal 88\n4. Danial 70", match: "exact" },
        { name: "Ties in the middle", stdin: "5\nBeena 91\nHina 91\nTariq 77\nFaisal 60\nAdeel 77\n", expect: "1. Beena 91\n1. Hina 91\n3. Adeel 77\n3. Tariq 77\n5. Faisal 60", match: "exact" },
        { name: "Three-way tie", stdin: "3\nZara 50\nAhmed 50\nNoor 50\n", expect: "1. Ahmed 50\n1. Noor 50\n1. Zara 50", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
students = []
for _ in range(n):
    parts = input().split()
    students.append((parts[0], int(parts[1])))
students.sort(key=lambda s: (-s[1], s[0]))
prev = None
rank = 0
for i, (name, marks) in enumerate(students, 1):
    if marks != prev:
        rank = i
        prev = marks
    print(f"{rank}. {name} {marks}")
`
    },
    {
      id: "hard-012",
      title: "Sort by Frequency",
      chapter: "python-algorithms",
      topics: ["sorting", "dicts"],
      difficulty: "hard",
      xp: 40,
      brief: "Implement `def frequency_sort(nums):` that returns the distinct values of nums as a list ordered by descending frequency, breaking ties by ascending value; each distinct value appears once in the result. The grader's driver reads n, then the n integers on one line, then prints the returned list space-separated.",
      hint: "Count with a dict first, then sort the keys with a key function that looks up each value's count.",
      starter: String.raw`# Order values by how often they appear.
def frequency_sort(nums):
    # count first, then sort the distinct values
    ...
`,
      tests: [
        { name: "Counts break the order", stdin: "8\n4 1 2 2 3 3 3 4\n", expect: "3 2 4 1", match: "exact" },
        { name: "All the same", stdin: "5\n7 7 7 7 7\n", expect: "7", match: "exact" },
        { name: "Ties go to the smaller value", stdin: "5\n5 5 4 4 6\n", expect: "4 5 6", hidden: true },
        { name: "Three-way frequency tie", stdin: "7\n2 1 1 2 3 3 4\n", expect: "1 2 3 4", hidden: true }
      ],
      probe: String.raw`n = int(input())
nums = list(map(int, input().split()))
print(" ".join(map(str, frequency_sort(nums))))
`,
      solution: String.raw`def frequency_sort(nums):
    counts = {}
    for x in nums:
        counts[x] = counts.get(x, 0) + 1
    return sorted(counts, key=lambda v: (-counts[v], v))
`
    },
    {
      id: "hard-013",
      title: "Anagram Detector",
      chapter: "python-io-strings",
      topics: ["strings", "dicts"],
      difficulty: "hard",
      xp: 40,
      brief: "Implement `def is_anagram(a, b):` that returns True when the two phrases are anagrams of each other, ignoring letter case and spaces (no punctuation appears in the tests). The grader's driver reads T, then T pairs of lines, and prints True or False for each pair.",
      hint: "Normalise both strings (lowercase, drop spaces), then compare their letter counts — one dict per string works well.",
      starter: String.raw`# Anagram test, case and spaces ignored.
def is_anagram(a, b):
    # normalise both strings, then compare letter counts
    ...
`,
      tests: [
        { name: "Classic pairs", stdin: "2\nListen\nSilent\nhello\nworld\n", expect: "True\nFalse", match: "exact" },
        { name: "Spaces and case do not matter", stdin: "2\nDormitory\nDirty Room\nAstronomer\nMoon starer\n", expect: "True\nTrue", match: "exact" },
        { name: "Same letters, different counts", stdin: "1\naab\nabb\n", expect: "False", hidden: true }
      ],
      probe: String.raw`t = int(input())
for _ in range(t):
    a = input()
    b = input()
    print(is_anagram(a, b))
`,
      solution: String.raw`def is_anagram(a, b):
    ca, cb = {}, {}
    for ch in a.lower():
        if ch != " ":
            ca[ch] = ca.get(ch, 0) + 1
    for ch in b.lower():
        if ch != " ":
            cb[ch] = cb.get(ch, 0) + 1
    return ca == cb
`
    },
    {
      id: "hard-014",
      title: "Longest Word Hunt",
      chapter: "python-io-strings",
      topics: ["strings", "loops"],
      difficulty: "hard",
      xp: 40,
      brief: "Read one line of text and find its longest word. A word is a maximal run of letters a-z or A-Z; digits and punctuation act as separators and never belong to a word. Print exactly `Longest word: W (L letters)` where W is the word and L its length. If several words tie for the longest, report the one that appears first in the text.",
      hint: "Scan character by character, building the current word; when a non-letter arrives, compare the finished word with your best so far.",
      starter: String.raw`# Longest word in a line of text.
sentence = input()

best = ""
best_len = 0
word = ""

for ch in sentence + " ":
    # build words letter by letter; flush on non-letters
    ...
`,
      tests: [
        { name: "Pangram sentence", stdin: "The quick brown fox jumps over the lazy dog\n", expect: "Longest word: quick (5 letters)", match: "exact" },
        { name: "Short words only", stdin: "To be or not to be\n", expect: "Longest word: not (3 letters)", match: "exact" },
        { name: "Punctuation is not part of a word", stdin: "Wow!!! Superb, amazing performance.\n", expect: "Longest word: performance (11 letters)", hidden: true },
        { name: "One clear winner", stdin: "CS is fun and challenging sometimes\n", expect: "Longest word: challenging (11 letters)", hidden: true }
      ],
      probe: null,
      solution: String.raw`sentence = input()
best = ""
best_len = 0
word = ""
for ch in sentence + " ":
    if ch.isalpha():
        word += ch
    elif word:
        if len(word) > best_len:
            best = word
            best_len = len(word)
        word = ""
print(f"Longest word: {best} ({best_len} letters)")
`
    },
    {
      id: "hard-015",
      title: "Run-Length Encoder",
      chapter: "python-io-strings",
      topics: ["strings", "encoding"],
      difficulty: "hard",
      xp: 40,
      brief: "Read a string of lowercase letters and print its run-length encoding: each maximal run of one repeated character becomes that character followed by the run length. For example aaabcc becomes a3b1c2. Runs of length 1 still get a count, and runs of the same character that are separated by other characters are encoded separately.",
      hint: "Walk with an index; use an inner loop to find where the current run ends, then jump the index forward to the run's end.",
      starter: String.raw`# Run-length encoding.
s = input()

parts = []
i = 0
# for each run: measure its length, append char + str(len)
`,
      tests: [
        { name: "Mixed runs", stdin: "aaabcc\n", expect: "a3b1c2", match: "exact" },
        { name: "All singles", stdin: "abc\n", expect: "a1b1c1", match: "exact" },
        { name: "Repeating pattern", stdin: "aabbaa\n", expect: "a2b2a2", hidden: true },
        { name: "Two-digit run length", stdin: "zzzzzzzzzzzz\n", expect: "z12", hidden: true }
      ],
      probe: null,
      solution: String.raw`s = input()
result = []
i = 0
while i < len(s):
    j = i
    while j < len(s) and s[j] == s[i]:
        j += 1
    result.append(s[i] + str(j - i))
    i = j
print("".join(result))
`
    },
    {
      id: "hard-016",
      title: "Run-Length Decoder",
      chapter: "python-io-strings",
      topics: ["strings", "encoding"],
      difficulty: "hard",
      xp: 40,
      brief: "Read a run-length encoded string — a sequence of pairs, each a letter followed by a positive count that may have several digits (e.g. x10) — and print the decoded string. For example a3b1c2 decodes to aaabcc. Every letter in the input is followed by at least one digit.",
      hint: "Read one letter, then keep consuming digits to build its (possibly multi-digit) count before multiplying the letter out.",
      starter: String.raw`# Run-length decoding: char then (multi-digit) count.
s = input()

out = []
i = 0
# read one letter, then all following digits
`,
      tests: [
        { name: "Basic decode", stdin: "a3b1c2\n", expect: "aaabcc", match: "exact" },
        { name: "Character repeated later", stdin: "a2b2a2\n", expect: "aabbaa", match: "exact" },
        { name: "Multi-digit count", stdin: "x10\n", expect: "xxxxxxxxxx", hidden: true },
        { name: "Single letters mixed in", stdin: "q1z3\n", expect: "qzzz", hidden: true }
      ],
      probe: null,
      solution: String.raw`s = input()
result = []
i = 0
while i < len(s):
    ch = s[i]
    i += 1
    num = ""
    while i < len(s) and s[i].isdigit():
        num += s[i]
        i += 1
    result.append(ch * int(num))
print("".join(result))
`
    },
    {
      id: "hard-017",
      title: "Overlapping Substring Count",
      chapter: "python-io-strings",
      topics: ["strings", "searching"],
      difficulty: "hard",
      xp: 40,
      brief: "Implement `def count_occurrences(text, pattern):` that counts how many times pattern occurs in text, allowing overlapping matches (aaaa contains aa three times). The grader's driver reads T, then T pairs of lines (text, then pattern), and prints one count per pair. A pattern longer than its text counts as 0 occurrences.",
      hint: "Slide a window of len(pattern) across every possible starting index — overlaps just mean the start moves one step at a time.",
      starter: String.raw`# Count overlapping matches.
def count_occurrences(text, pattern):
    # slide a window one step at a time
    ...
`,
      tests: [
        { name: "Overlaps matter", stdin: "2\naaaa\naa\nhello world hello\nhello\n", expect: "3\n2", match: "exact" },
        { name: "Scattered matches", stdin: "1\nmississippi\nissi\n", expect: "2", match: "exact" },
        { name: "Alternating pattern", stdin: "1\nabababa\naba\n", expect: "3", hidden: true },
        { name: "No match at all", stdin: "1\nabc\nxyz\n", expect: "0", hidden: true }
      ],
      probe: String.raw`t = int(input())
for _ in range(t):
    text = input()
    pattern = input()
    print(count_occurrences(text, pattern))
`,
      solution: String.raw`def count_occurrences(text, pattern):
    count = 0
    for i in range(len(text) - len(pattern) + 1):
        if text[i:i + len(pattern)] == pattern:
            count += 1
    return count
`
    },
    {
      id: "hard-018",
      title: "Phone Number Formatter",
      chapter: "python-io-strings",
      topics: ["strings", "validation"],
      difficulty: "hard",
      xp: 40,
      brief: "Read one raw line that is meant to be a Pakistani mobile number; it may mix digits with spaces or dashes. First strip everything that is not a digit. If what remains has exactly 11 digits and starts with 0, print it in international form `+92 XYZ PQRSTUVW` — drop the leading 0, then group the next 3 digits and the final 7 digits with single spaces (03001234567 becomes +92 300 1234567). Otherwise print `Invalid number`.",
      hint: "Build the digit string first with a loop over the characters, then validate the length and the leading digit before formatting.",
      starter: String.raw`# Clean up a messy mobile number.
raw = input()

digits = ""
# keep only digit characters, then validate and format
`,
      tests: [
        { name: "Clean local number", stdin: "03001234567\n", expect: "+92 300 1234567", match: "exact" },
        { name: "Dashes to strip", stdin: "0300-1234567\n", expect: "+92 300 1234567", match: "exact" },
        { name: "Spaces to strip", stdin: "0333 555 1234\n", expect: "+92 333 5551234", hidden: true },
        { name: "Too short", stdin: "03001234\n", expect: "Invalid number", hidden: true }
      ],
      probe: null,
      solution: String.raw`raw = input()
digits = ""
for ch in raw:
    if ch.isdigit():
        digits += ch
if len(digits) == 11 and digits[0] == "0":
    print(f"+92 {digits[1:4]} {digits[4:]}")
else:
    print("Invalid number")
`
    },
    {
      id: "hard-019",
      title: "Recursive Digit Sum",
      chapter: "python-functions",
      topics: ["recursion", "math"],
      difficulty: "hard",
      xp: 40,
      brief: "Implement `def digit_sum(n):` that returns the sum of the decimal digits of a non-negative integer n using recursion only — no loops and no string conversion. The grader's driver reads T, then T values (each up to 10^18), and prints one answer per line. digit_sum(0) must return 0.",
      hint: "The recursive case is n % 10 plus digit_sum(n // 10); make sure the base case handles every single-digit number including 0.",
      starter: String.raw`# Digit sum, recursion only.
def digit_sum(n):
    # base case first, then n % 10 + digit_sum(n // 10)
    ...
`,
      tests: [
        { name: "Multi-digit numbers and zero", stdin: "3\n9875\n5\n0\n", expect: "29\n5\n0", match: "exact" },
        { name: "Nine digits", stdin: "1\n123456789\n", expect: "45", match: "exact" },
        { name: "Zeros inside the number", stdin: "1\n1000000\n", expect: "1", hidden: true },
        { name: "Very large number", stdin: "1\n999999999999999999\n", expect: "162", hidden: true }
      ],
      probe: String.raw`t = int(input())
for _ in range(t):
    print(digit_sum(int(input())))
`,
      solution: String.raw`def digit_sum(n):
    if n < 10:
        return n
    return n % 10 + digit_sum(n // 10)
`
    },
    {
      id: "hard-020",
      title: "Recursive String Reversal",
      chapter: "python-functions",
      topics: ["recursion", "strings"],
      difficulty: "hard",
      xp: 40,
      brief: "Implement `def reverse(s):` that returns the reversed string by calling itself on a shorter string — no loops and no slicing shortcuts like s[::-1]. The grader's driver reads T, then T lines, and prints each line reversed. An empty line reverses to an empty line, and a palindrome stays the same.",
      hint: "The empty string and single characters reverse to themselves; otherwise reverse everything after the first character and glue the first character on the end.",
      starter: String.raw`# Reverse a string, recursively.
def reverse(s):
    # base case: empty or single character
    ...
`,
      tests: [
        { name: "Simple words", stdin: "2\npython\nNerdlyy\n", expect: "nohtyp\nyyldreN", match: "exact" },
        { name: "Single character and palindrome", stdin: "2\na\nracecar\n", expect: "a\nracecar", match: "exact" },
        { name: "Empty line", stdin: "1\n\n", expect: "", hidden: true },
        { name: "Mixed content", stdin: "1\nPy3 is fun!\n", expect: "!nuf si 3yP", hidden: true }
      ],
      probe: String.raw`t = int(input())
for _ in range(t):
    print(reverse(input()))
`,
      solution: String.raw`def reverse(s):
    if len(s) <= 1:
        return s
    return reverse(s[1:]) + s[0]
`
    }
  ];
  N.csChallengeChunks = N.csChallengeChunks || [];
  N.csChallengeChunks.push(ITEMS);
})(window.NERDLYY = window.NERDLYY || {});
