/* Nerdlyy CS challenges — Medium tier, part 2 (validated against CPython) */
(function (N) {
  'use strict';
  var ITEMS = [
    {
      id: "medium-029",
      title: "Rotate Right",
      chapter: "python-data-structures",
      topics: ["lists", "slicing"],
      difficulty: "medium",
      xp: 20,
      brief: "Read a list of integers from the first line and an integer k from the second line. Rotate the list to the right by k positions (the last k elements wrap around to the front) and print the result as integers separated by single spaces. If k is larger than the list length, rotate by k modulo the length.",
      hint: "Slicing does the heavy lifting: the answer is the last k elements followed by the rest.",
      starter: String.raw`nums = list(map(int, input().split()))
k = int(input())
# TODO: move the last k elements to the front`,
      tests: [
        { name: "Rotate by 2", stdin: "1 2 3 4 5\n2", expect: "4 5 1 2 3", match: "exact" },
        { name: "Full rotation", stdin: "10 20 30\n3", expect: "10 20 30", match: "exact" },
        { name: "k bigger than length", stdin: "1 2 3 4 5\n7", expect: "4 5 1 2 3", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`nums = list(map(int, input().split()))
k = int(input()) % len(nums)
rotated = nums[-k:] + nums[:-k] if k else nums
print(' '.join(map(str, rotated)))`
    },
    {
      id: "medium-030",
      title: "Remove All Occurrences",
      chapter: "python-data-structures",
      topics: ["lists", "loops"],
      difficulty: "medium",
      xp: 20,
      brief: "Read a list of integers from the first line and a target x from the second line. Print the list with every occurrence of x removed, integers separated by single spaces, keeping the remaining elements in their original order. If nothing remains, print exactly Empty.",
      hint: "Build a new list with a loop that skips values equal to x, then handle the empty case before joining.",
      starter: String.raw`nums = list(map(int, input().split()))
x = int(input())
# TODO: keep everything except x; print Empty if nothing survives`,
      tests: [
        { name: "Purge the fours", stdin: "4 7 4 9 4\n4", expect: "7 9", match: "exact" },
        { name: "Target absent", stdin: "1 2 3\n5", expect: "1 2 3", match: "exact" },
        { name: "Everything removed", stdin: "8 8\n8", expect: "Empty", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`nums = list(map(int, input().split()))
x = int(input())
kept = []
for n in nums:
    if n != x:
        kept.append(n)
if kept:
    print(' '.join(map(str, kept)))
else:
    print('Empty')`
    },
    {
      id: "medium-031",
      title: "Tuple Pair Swap",
      chapter: "python-data-structures",
      topics: ["tuples", "loops"],
      difficulty: "medium",
      xp: 20,
      brief: "Read a list of integers from one line, store it as a tuple, then swap every adjacent pair (positions 0 and 1, positions 2 and 3, and so on). If the tuple has an odd length, the last element stays in place. Print the swapped values as integers separated by single spaces.",
      hint: "Step through the indices in strides of 2 and append tuple elements in swapped order; keep the leftover tail for odd lengths.",
      starter: String.raw`nums = list(map(int, input().split()))
t = tuple(nums)
# TODO: swap neighbours pairwise; odd tail stays put`,
      tests: [
        { name: "Even length", stdin: "1 2 3 4", expect: "2 1 4 3", match: "exact" },
        { name: "Single element", stdin: "7", expect: "7", match: "exact" },
        { name: "Odd length", stdin: "1 2 3", expect: "2 1 3", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`nums = list(map(int, input().split()))
t = tuple(nums)
result = []
for i in range(0, len(t) - 1, 2):
    result.append(t[i + 1])
    result.append(t[i])
if len(t) % 2 == 1:
    result.append(t[-1])
print(' '.join(map(str, result)))`
    },
    {
      id: "medium-032",
      title: "Word Counter",
      chapter: "python-data-structures",
      topics: ["functions", "dictionaries"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function word_counts(words) that takes a list of words and returns a dictionary mapping each distinct word to how many times it appears. The probe reads a line of words and prints each distinct word as word:count on its own line, in order of first appearance.",
      hint: "Use a dictionary and the get method with a default of 0 to bump each word's count; dicts remember insertion order.",
      starter: String.raw`def word_counts(words):
    ...  # TODO: return a dict of word -> number of appearances`,
      tests: [
        { name: "Fruit salad", stdin: "apple banana apple cherry banana apple", expect: "apple:3\nbanana:2\ncherry:1", match: "exact", probe: "ws = input().split()\ncounts = word_counts(ws)\nfor w in counts:\n    print(f'{w}:{counts[w]}')" },
        { name: "Single word", stdin: "one", expect: "one:1", match: "exact", probe: "ws = input().split()\ncounts = word_counts(ws)\nfor w in counts:\n    print(f'{w}:{counts[w]}')" },
        { name: "Two letters", stdin: "a b a a b", expect: "a:3\nb:2", match: "exact", hidden: true, probe: "ws = input().split()\ncounts = word_counts(ws)\nfor w in counts:\n    print(f'{w}:{counts[w]}')" }
      ],
      probe: null,
      solution: String.raw`def word_counts(words):
    counts = {}
    for w in words:
        counts[w] = counts.get(w, 0) + 1
    return counts`
    },
    {
      id: "medium-033",
      title: "Intersection and Union",
      chapter: "python-data-structures",
      topics: ["sets", "lists"],
      difficulty: "medium",
      xp: 20,
      brief: "Read two lines, each containing integers, and treat them as sets. Print Intersection: X on the first line (the common values sorted increasingly, single spaces) and Union: Y on the second line (all values from either line, sorted, single spaces). Duplicates inside a line collapse to one value, and every test has at least one common value.",
      hint: "Build two sets, then print sorted(a & b) and sorted(a | b) joined with spaces.",
      starter: String.raw`a = set(map(int, input().split()))
b = set(map(int, input().split()))
# TODO: print the sorted intersection and union`,
      tests: [
        { name: "Overlap of two", stdin: "1 2 3 4\n3 4 5", expect: "Intersection: 3 4\nUnion: 1 2 3 4 5", match: "exact" },
        { name: "Duplicates collapse", stdin: "2 2 2\n2", expect: "Intersection: 2\nUnion: 2", match: "exact" },
        { name: "Single overlap", stdin: "5 6\n5 7", expect: "Intersection: 5\nUnion: 5 6 7", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`a = set(map(int, input().split()))
b = set(map(int, input().split()))
inter = sorted(a & b)
union = sorted(a | b)
print('Intersection: ' + ' '.join(map(str, inter)))
print('Union: ' + ' '.join(map(str, union)))`
    },
    {
      id: "medium-034",
      title: "Merge Sorted Lists",
      chapter: "python-data-structures",
      topics: ["lists", "sorting", "algorithms"],
      difficulty: "medium",
      xp: 20,
      brief: "Read two lines, each containing integers already sorted in increasing order, and merge them into one sorted list by walking both lists at once with two indices; the sort() and sorted() functions are not allowed. Print the merged integers separated by single spaces, keeping duplicates.",
      hint: "While both lists still have items, always take the smaller front element; afterwards append whatever is left over.",
      starter: String.raw`a = list(map(int, input().split()))
b = list(map(int, input().split()))
# TODO: two-pointer merge; no sort() or sorted()`,
      tests: [
        { name: "Interleaved merge", stdin: "1 3 5\n2 4 6", expect: "1 2 3 4 5 6", match: "exact" },
        { name: "One side first", stdin: "5 10\n1", expect: "1 5 10", match: "exact" },
        { name: "Duplicates kept", stdin: "1 1 2\n1 3", expect: "1 1 1 2 3", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`a = list(map(int, input().split()))
b = list(map(int, input().split()))
i = 0
j = 0
merged = []
while i < len(a) and j < len(b):
    if a[i] <= b[j]:
        merged.append(a[i])
        i += 1
    else:
        merged.append(b[j])
        j += 1
while i < len(a):
    merged.append(a[i])
    i += 1
while j < len(b):
    merged.append(b[j])
    j += 1
print(' '.join(map(str, merged)))`
    },
    {
      id: "medium-035",
      title: "Prime Probe",
      chapter: "python-functions",
      topics: ["functions", "numbers", "math"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function is_prime(n) that returns True if the positive integer n is prime and False otherwise. Remember that 1 is not prime. The probe reads an integer n and prints is_prime(n), which shows True or False.",
      hint: "Handle n < 2 first, then test divisors while d * d <= n and return False on the first hit.",
      starter: String.raw`def is_prime(n):
    ...  # TODO: return True when n has no divisor from 2 up to sqrt(n)`,
      tests: [
        { name: "Seven is prime", stdin: "7", expect: "True", match: "exact", probe: "n = int(input())\nprint(is_prime(n))" },
        { name: "One hundred is not", stdin: "100", expect: "False", match: "exact", probe: "n = int(input())\nprint(is_prime(n))" },
        { name: "One is not prime", stdin: "1", expect: "False", match: "exact", hidden: true, probe: "n = int(input())\nprint(is_prime(n))" },
        { name: "Ninety-seven", stdin: "97", expect: "True", match: "exact", hidden: true, probe: "n = int(input())\nprint(is_prime(n))" }
      ],
      probe: null,
      solution: String.raw`def is_prime(n):
    if n < 2:
        return False
    d = 2
    while d * d <= n:
        if n % d == 0:
            return False
        d += 1
    return True`
    },
    {
      id: "medium-036",
      title: "Letter Grade Function",
      chapter: "python-functions",
      topics: ["functions", "conditionals"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function grade(score) that maps a 0-100 exam score to a letter: A for 90 or more, B for 80-89, C for 70-79, D for 60-69 and F for anything below 60. The probe reads an integer score and prints grade(score).",
      hint: "A chain of if/elif checks from the highest band downwards returns the right letter every time.",
      starter: String.raw`def grade(score):
    ...  # TODO: return A, B, C, D or F using the band cutoffs`,
      tests: [
        { name: "Top band", stdin: "93", expect: "A", match: "exact", probe: "score = int(input())\nprint(grade(score))" },
        { name: "Failing score", stdin: "59", expect: "F", match: "exact", probe: "score = int(input())\nprint(grade(score))" },
        { name: "Middle band", stdin: "85", expect: "B", match: "exact", hidden: true, probe: "score = int(input())\nprint(grade(score))" },
        { name: "Boundary passes", stdin: "60", expect: "D", match: "exact", hidden: true, probe: "score = int(input())\nprint(grade(score))" }
      ],
      probe: null,
      solution: String.raw`def grade(score):
    if score >= 90:
        return 'A'
    elif score >= 80:
        return 'B'
    elif score >= 70:
        return 'C'
    elif score >= 60:
        return 'D'
    return 'F'`
    },
    {
      id: "medium-037",
      title: "Temperature Converter",
      chapter: "python-functions",
      topics: ["functions", "math"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function c_to_f(c) that converts a Celsius temperature to Fahrenheit using c * 9 / 5 + 32 and returns the result. The probe reads a Celsius value from one line and prints the converted temperature rounded to exactly 1 decimal place.",
      hint: "The function just returns the arithmetic; let the probe handle the printing format.",
      starter: String.raw`def c_to_f(c):
    ...  # TODO: return the Fahrenheit equivalent of c`,
      tests: [
        { name: "Body temperature", stdin: "37", expect: "98.6", match: "exact", probe: "c = float(input())\nprint(f'{c_to_f(c):.1f}')" },
        { name: "Boiling point", stdin: "100", expect: "212.0", match: "exact", probe: "c = float(input())\nprint(f'{c_to_f(c):.1f}')" },
        { name: "Freezing point", stdin: "0", expect: "32.0", match: "exact", hidden: true, probe: "c = float(input())\nprint(f'{c_to_f(c):.1f}')" },
        { name: "Crossover point", stdin: "-40", expect: "-40.0", match: "exact", hidden: true, probe: "c = float(input())\nprint(f'{c_to_f(c):.1f}')" }
      ],
      probe: null,
      solution: String.raw`def c_to_f(c):
    return c * 9 / 5 + 32`
    },
    {
      id: "medium-038",
      title: "Discount Calculator",
      chapter: "python-functions",
      topics: ["functions", "math"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function final_price(price, percent) that returns the price after taking percent percent off, rounded to 2 decimal places. The probe reads the original price on the first line and the discount percent on the second line, then prints final_price(price, percent) with exactly 2 decimal places.",
      hint: "Multiply the price by (100 - percent) / 100 and round the product to 2 places before returning it.",
      starter: String.raw`def final_price(price, percent):
    ...  # TODO: return price after percent% off, rounded to 2 dp`,
      tests: [
        { name: "Twentieth off", stdin: "250\n20", expect: "200.00", match: "exact", probe: "p = float(input())\nd = float(input())\nprint(f'{final_price(p, d):.2f}')" },
        { name: "Twelve and a half", stdin: "100\n12.5", expect: "87.50", match: "exact", probe: "p = float(input())\nd = float(input())\nprint(f'{final_price(p, d):.2f}')" },
        { name: "Pennies matter", stdin: "99.99\n10", expect: "89.99", match: "exact", hidden: true, probe: "p = float(input())\nd = float(input())\nprint(f'{final_price(p, d):.2f}')" }
      ],
      probe: null,
      solution: String.raw`def final_price(price, percent):
    return round(price * (100 - percent) / 100, 2)`
    },
    {
      id: "medium-039",
      title: "Vowel Counter Function",
      chapter: "python-functions",
      topics: ["functions", "strings"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function count_vowels(s) that returns how many vowels the string s contains, counting a, e, i, o and u case-insensitively. The probe reads a line of text and prints count_vowels(line).",
      hint: "Lowercase the string once, then add 1 for every character found in the string aeiou.",
      starter: String.raw`def count_vowels(s):
    ...  # TODO: return the number of vowels in s, any case`,
      tests: [
        { name: "Education", stdin: "Education", expect: "5", match: "exact", probe: "s = input()\nprint(count_vowels(s))" },
        { name: "Two words", stdin: "Hello World", expect: "3", match: "exact", probe: "s = input()\nprint(count_vowels(s))" },
        { name: "No vowels", stdin: "RHYTHM", expect: "0", match: "exact", hidden: true, probe: "s = input()\nprint(count_vowels(s))" },
        { name: "Vowel feast", stdin: "Sequoia", expect: "5", match: "exact", hidden: true, probe: "s = input()\nprint(count_vowels(s))" }
      ],
      probe: null,
      solution: String.raw`def count_vowels(s):
    total = 0
    for ch in s.lower():
        if ch in 'aeiou':
            total += 1
    return total`
    },
    {
      id: "medium-040",
      title: "Power Function",
      chapter: "python-functions",
      topics: ["functions", "loops", "math"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function power(base, exp) that returns base raised to the non-negative integer exponent exp using a loop of multiplications; the ** operator and the pow() function are not allowed. The probe reads base on the first line and exp on the second line, then prints power(base, exp).",
      hint: "Start a result at 1 and multiply it by base exactly exp times; exp 0 correctly gives 1.",
      starter: String.raw`def power(base, exp):
    ...  # TODO: multiply base by itself exp times; no ** or pow()`,
      tests: [
        { name: "Two to the ten", stdin: "2\n10", expect: "1024", match: "exact", probe: "b = int(input())\ne = int(input())\nprint(power(b, e))" },
        { name: "Anything to the zero", stdin: "7\n0", expect: "1", match: "exact", probe: "b = int(input())\ne = int(input())\nprint(power(b, e))" },
        { name: "Five cubed", stdin: "5\n3", expect: "125", match: "exact", hidden: true, probe: "b = int(input())\ne = int(input())\nprint(power(b, e))" },
        { name: "Three to the four", stdin: "3\n4", expect: "81", match: "exact", hidden: true, probe: "b = int(input())\ne = int(input())\nprint(power(b, e))" }
      ],
      probe: null,
      solution: String.raw`def power(base, exp):
    result = 1
    for _ in range(exp):
        result *= base
    return result`
    },
    {
      id: "medium-041",
      title: "Median Finder",
      chapter: "python-functions",
      topics: ["functions", "lists", "sorting"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function median(nums) that returns the median of a list of numbers: the middle value of the sorted list when the length is odd, and the average of the two middle values when it is even. The probe reads numbers from one line and prints the median rounded to exactly 1 decimal place.",
      hint: "Sort a copy of the list, find the middle index with //, and branch on whether the length is odd or even.",
      starter: String.raw`def median(nums):
    ...  # TODO: sort, then pick the middle (or average the two middles)`,
      tests: [
        { name: "Even count", stdin: "3 1 4 2", expect: "2.5", match: "exact", probe: "nums = [float(x) for x in input().split()]\nprint(f'{median(nums):.1f}')" },
        { name: "Odd count", stdin: "10 20 30", expect: "20.0", match: "exact", probe: "nums = [float(x) for x in input().split()]\nprint(f'{median(nums):.1f}')" },
        { name: "Single value", stdin: "7", expect: "7.0", match: "exact", hidden: true, probe: "nums = [float(x) for x in input().split()]\nprint(f'{median(nums):.1f}')" },
        { name: "Five values", stdin: "1 2 3 4 5", expect: "3.0", match: "exact", hidden: true, probe: "nums = [float(x) for x in input().split()]\nprint(f'{median(nums):.1f}')" }
      ],
      probe: null,
      solution: String.raw`def median(nums):
    values = sorted(nums)
    n = len(values)
    mid = n // 2
    if n % 2 == 1:
        return values[mid]
    return (values[mid - 1] + values[mid]) / 2`
    },
    {
      id: "medium-042",
      title: "Cumulative Sums",
      chapter: "python-algorithms",
      topics: ["functions", "lists", "algorithms"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function cumulative(nums) that returns a new list where element i is the sum of the first i+1 values of nums. The probe reads integers from one line and prints the cumulative sums separated by single spaces.",
      hint: "Keep one running total; append it to the result after adding each input value.",
      starter: String.raw`def cumulative(nums):
    ...  # TODO: return the running totals as a list`,
      tests: [
        { name: "Counting up", stdin: "1 2 3 4", expect: "1 3 6 10", match: "exact", probe: "nums = list(map(int, input().split()))\nprint(' '.join(map(str, cumulative(nums))))" },
        { name: "Single value", stdin: "2", expect: "2", match: "exact", probe: "nums = list(map(int, input().split()))\nprint(' '.join(map(str, cumulative(nums))))" },
        { name: "With negatives", stdin: "5 -5 5", expect: "5 0 5", match: "exact", hidden: true, probe: "nums = list(map(int, input().split()))\nprint(' '.join(map(str, cumulative(nums))))" }
      ],
      probe: null,
      solution: String.raw`def cumulative(nums):
    result = []
    total = 0
    for n in nums:
        total += n
        result.append(total)
    return result`
    },
    {
      id: "medium-043",
      title: "Run-Length Encoder",
      chapter: "python-algorithms",
      topics: ["functions", "strings", "algorithms"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function encode(s) that compresses a string of letters by replacing each run of the same character with one copy of the character followed by the run length, so aaabbc becomes a3b2c1; runs of length 1 still get the 1. The probe reads a word (no spaces) and prints encode(word).",
      hint: "Walk the string counting how far the current run extends, then append the character and the count before jumping past it.",
      starter: String.raw`def encode(s):
    ...  # TODO: turn runs of characters into character + count`,
      tests: [
        { name: "Classic compress", stdin: "aaabbc", expect: "a3b2c1", match: "exact", probe: "s = input()\nprint(encode(s))" },
        { name: "One long run", stdin: "zzzz", expect: "z4", match: "exact", probe: "s = input()\nprint(encode(s))" },
        { name: "No repeats", stdin: "abcd", expect: "a1b1c1d1", match: "exact", hidden: true, probe: "s = input()\nprint(encode(s))" }
      ],
      probe: null,
      solution: String.raw`def encode(s):
    result = ''
    i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        result += s[i] + str(j - i)
        i = j
    return result`
    },
    {
      id: "medium-044",
      title: "Max Tracker",
      chapter: "python-algorithms",
      topics: ["lists", "loops"],
      difficulty: "medium",
      xp: 20,
      brief: "Read a list of integers from one line and track the largest value and the 0-based index where it first appears, using a single loop and no max() function. Print Max: X on the first line and Index: Y on the second, where Y is the position of the first occurrence of the maximum.",
      hint: "Only update your tracker on a strictly greater value so the first occurrence wins on ties.",
      starter: String.raw`nums = list(map(int, input().split()))
# TODO: single loop tracking the max and its first index`,
      tests: [
        { name: "Tied max", stdin: "4 9 2 9", expect: "Max: 9\nIndex: 1", match: "exact" },
        { name: "Single value", stdin: "7", expect: "Max: 7\nIndex: 0", match: "exact" },
        { name: "All negative", stdin: "-5 -2 -9", expect: "Max: -2\nIndex: 1", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`nums = list(map(int, input().split()))
best = nums[0]
idx = 0
for i in range(1, len(nums)):
    if nums[i] > best:
        best = nums[i]
        idx = i
print('Max: ' + str(best))
print('Index: ' + str(idx))`
    },
    {
      id: "medium-045",
      title: "Fibonacci Terms",
      chapter: "python-algorithms",
      topics: ["loops", "numbers"],
      difficulty: "medium",
      xp: 20,
      brief: "Read an integer n (at least 1) and print the first n Fibonacci numbers on one line separated by single spaces, starting from 0 and 1. For n = 8 the output is 0 1 1 2 3 5 8 13.",
      hint: "Keep two variables a and b; print a, then slide the pair forward with a, b = b, a + b.",
      starter: String.raw`n = int(input())
# TODO: print the first n Fibonacci numbers, starting 0 1`,
      tests: [
        { name: "Eight terms", stdin: "8", expect: "0 1 1 2 3 5 8 13", match: "exact" },
        { name: "One term", stdin: "1", expect: "0", match: "exact" },
        { name: "Ten terms", stdin: "10", expect: "0 1 1 2 3 5 8 13 21 34", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
a, b = 0, 1
terms = []
for _ in range(n):
    terms.append(a)
    a, b = b, a + b
print(' '.join(map(str, terms)))`
    },
    {
      id: "medium-046",
      title: "One Bubble Pass",
      chapter: "python-algorithms",
      topics: ["lists", "sorting"],
      difficulty: "medium",
      xp: 20,
      brief: "Read a list of integers from one line and perform exactly one left-to-right pass of bubble sort: compare each adjacent pair from the start and swap the two values whenever the left one is larger. Print the list after that single pass, integers separated by single spaces.",
      hint: "Loop j from 0 to len(nums) - 2 and swap nums[j] with nums[j+1] when nums[j] is bigger; print once at the end.",
      starter: String.raw`nums = list(map(int, input().split()))
# TODO: exactly one bubble pass, then print the list`,
      tests: [
        { name: "Big bubble drifts", stdin: "5 1 4 2 8", expect: "1 4 2 5 8", match: "exact" },
        { name: "Already sorted", stdin: "1 2 3", expect: "1 2 3", match: "exact" },
        { name: "Reversed input", stdin: "3 2 1", expect: "2 1 3", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`nums = list(map(int, input().split()))
for j in range(len(nums) - 1):
    if nums[j] > nums[j + 1]:
        nums[j], nums[j + 1] = nums[j + 1], nums[j]
print(' '.join(map(str, nums)))`
    },
    {
      id: "medium-047",
      title: "Binary Search Probe",
      chapter: "python-algorithms",
      topics: ["algorithms", "searching", "lists"],
      difficulty: "medium",
      xp: 20,
      brief: "Read a sorted list of integers from the first line and a target from the second line. Run a standard binary search where lo starts at 0, hi starts at the last index and mid is (lo + hi) // 2, counting every loop iteration as one step. Print Index: X where X is the index of the target or -1 if it is absent, then Steps: Y with the number of iterations used.",
      hint: "Break as soon as nums[mid] equals the target; otherwise move lo past mid or hi before mid depending on the comparison.",
      starter: String.raw`nums = list(map(int, input().split()))
target = int(input())
# TODO: binary search with a step counter; report index then steps`,
      tests: [
        { name: "Middle-ish hit", stdin: "1 3 5 7 9 11\n7", expect: "Index: 3\nSteps: 3", match: "exact" },
        { name: "Last element", stdin: "1 3 5 7 9 11\n11", expect: "Index: 5\nSteps: 3", match: "exact" },
        { name: "Missing target", stdin: "1 3 5 7 9 11\n4", expect: "Index: -1\nSteps: 3", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`nums = list(map(int, input().split()))
target = int(input())
lo = 0
hi = len(nums) - 1
steps = 0
found = -1
while lo <= hi:
    steps += 1
    mid = (lo + hi) // 2
    if nums[mid] == target:
        found = mid
        break
    elif nums[mid] < target:
        lo = mid + 1
    else:
        hi = mid - 1
print('Index: ' + str(found))
print('Steps: ' + str(steps))`
    },
    {
      id: "medium-048",
      title: "Safe Divider",
      chapter: "python-exceptions",
      topics: ["exceptions", "math"],
      difficulty: "medium",
      xp: 20,
      brief: "Read integer a from the first line and integer b from the second line. Use try/except so the program prints Quotient: X and Remainder: Y with the values of a // b and a % b, and prints exactly Error: Division by zero when b is 0. Remember that // floors, so negative numbers round down.",
      hint: "Put the two divisions and their prints inside try, and catch ZeroDivisionError to emit the error message.",
      starter: String.raw`a = int(input())
b = int(input())
# TODO: try the division, catch ZeroDivisionError`,
      tests: [
        { name: "Plain division", stdin: "17\n5", expect: "Quotient: 3\nRemainder: 2", match: "exact" },
        { name: "Negative dividend", stdin: "-7\n2", expect: "Quotient: -4\nRemainder: 1", match: "exact" },
        { name: "Division by zero", stdin: "10\n0", expect: "Error: Division by zero", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`a = int(input())
b = int(input())
try:
    q = a // b
    r = a % b
    print('Quotient: ' + str(q))
    print('Remainder: ' + str(r))
except ZeroDivisionError:
    print('Error: Division by zero')`
    },
    {
      id: "medium-049",
      title: "Class Average",
      chapter: "python-data-analysis",
      topics: ["functions", "data-analysis"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function average(nums) that returns the mean of a list of numbers. The probe reads numbers from one line and prints the average rounded to exactly 2 decimal places.",
      hint: "Divide the sum by the length; format with :.2f only at printing time.",
      starter: String.raw`def average(nums):
    ...  # TODO: return the mean value of nums`,
      tests: [
        { name: "Simple mean", stdin: "10 20 30 40", expect: "25.00", match: "exact", probe: "nums = [float(x) for x in input().split()]\nprint(f'{average(nums):.2f}')" },
        { name: "One number", stdin: "7", expect: "7.00", match: "exact", probe: "nums = [float(x) for x in input().split()]\nprint(f'{average(nums):.2f}')" },
        { name: "Fractional mean", stdin: "1.5 2.5 3.5", expect: "2.50", match: "exact", hidden: true, probe: "nums = [float(x) for x in input().split()]\nprint(f'{average(nums):.2f}')" }
      ],
      probe: null,
      solution: String.raw`def average(nums):
    return sum(nums) / len(nums)`
    },
    {
      id: "medium-050",
      title: "Above Average Count",
      chapter: "python-data-analysis",
      topics: ["functions", "data-analysis"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function count_above_average(nums) that returns how many values in the list are strictly greater than the average of the list. The probe reads numbers from one line and prints the count. Values exactly equal to the average do not count.",
      hint: "Compute the average once, then run a counting loop that compares each value with strictly greater than.",
      starter: String.raw`def count_above_average(nums):
    ...  # TODO: count values strictly greater than the mean`,
      tests: [
        { name: "Half above", stdin: "10 20 30 40", expect: "2", match: "exact", probe: "nums = [float(x) for x in input().split()]\nprint(count_above_average(nums))" },
        { name: "Spread out", stdin: "1 2 3 4 5 6", expect: "3", match: "exact", probe: "nums = [float(x) for x in input().split()]\nprint(count_above_average(nums))" },
        { name: "All identical", stdin: "5 5 5 5", expect: "0", match: "exact", hidden: true, probe: "nums = [float(x) for x in input().split()]\nprint(count_above_average(nums))" }
      ],
      probe: null,
      solution: String.raw`def count_above_average(nums):
    avg = sum(nums) / len(nums)
    count = 0
    for n in nums:
        if n > avg:
            count += 1
    return count`
    },
    {
      id: "medium-051",
      title: "Range Report",
      chapter: "python-data-analysis",
      topics: ["data-analysis", "lists"],
      difficulty: "medium",
      xp: 20,
      brief: "Read a list of integers from one line and print three lines: Min: X, then Max: Y, then Range: Z, where Z is the difference between the maximum and the minimum. For a single value all three are that value and 0.",
      hint: "min() and max() are allowed here; the range is simply max minus min.",
      starter: String.raw`nums = list(map(int, input().split()))
# TODO: print Min, Max and Range lines`,
      tests: [
        { name: "Four values", stdin: "4 11 7 2", expect: "Min: 2\nMax: 11\nRange: 9", match: "exact" },
        { name: "Single value", stdin: "9", expect: "Min: 9\nMax: 9\nRange: 0", match: "exact" },
        { name: "Symmetric pair", stdin: "-5 5", expect: "Min: -5\nMax: 5\nRange: 10", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`nums = list(map(int, input().split()))
mn = min(nums)
mx = max(nums)
print('Min: ' + str(mn))
print('Max: ' + str(mx))
print('Range: ' + str(mx - mn))`
    },
    {
      id: "medium-052",
      title: "Weighted Score",
      chapter: "python-data-analysis",
      topics: ["data-analysis", "math"],
      difficulty: "medium",
      xp: 20,
      brief: "Read one line containing score/weight pairs: an alternating sequence of numeric scores and weights such as 80 0.4 90 0.6. Multiply each score by its weight, add all the products together, and print the weighted total rounded to exactly 1 decimal place.",
      hint: "Step through the value list two at a time (indices 0 and 1, then 2 and 3, ...) multiplying neighbours as you go.",
      starter: String.raw`values = list(map(float, input().split()))
# TODO: pair up score and weight, accumulate the weighted total`,
      tests: [
        { name: "Two assessments", stdin: "80 0.4 90 0.6", expect: "86.0", match: "exact" },
        { name: "Everything on one", stdin: "50 1.0", expect: "50.0", match: "exact" },
        { name: "Three assessments", stdin: "70 0.5 80 0.3 90 0.2", expect: "77.0", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`values = list(map(float, input().split()))
total = 0.0
for i in range(0, len(values), 2):
    total += values[i] * values[i + 1]
print(f'{total:.1f}')`
    },
    {
      id: "medium-053",
      title: "Mean Deviation",
      chapter: "python-data-analysis",
      topics: ["functions", "data-analysis"],
      difficulty: "medium",
      xp: 20,
      brief: "Write a function mean_deviation(nums) that computes the average of the absolute differences between each value and the mean of the list. The probe reads numbers from one line and prints the mean deviation rounded to exactly 2 decimal places.",
      hint: "First get the mean, then accumulate abs(value - mean) over the list and divide by the count.",
      starter: String.raw`def mean_deviation(nums):
    ...  # TODO: average of abs(value - mean) across the list`,
      tests: [
        { name: "Even spread", stdin: "2 4 6 8", expect: "2.00", match: "exact", probe: "nums = [float(x) for x in input().split()]\nprint(f'{mean_deviation(nums):.2f}')" },
        { name: "Short list", stdin: "1 2 3", expect: "0.67", match: "exact", probe: "nums = [float(x) for x in input().split()]\nprint(f'{mean_deviation(nums):.2f}')" },
        { name: "No deviation", stdin: "1 1 1", expect: "0.00", match: "exact", hidden: true, probe: "nums = [float(x) for x in input().split()]\nprint(f'{mean_deviation(nums):.2f}')" }
      ],
      probe: null,
      solution: String.raw`def mean_deviation(nums):
    avg = sum(nums) / len(nums)
    total = 0
    for n in nums:
        total += abs(n - avg)
    return total / len(nums)`
    },
    {
      id: "medium-054",
      title: "Grade Distribution",
      chapter: "python-conditionals",
      topics: ["conditionals", "data-analysis"],
      difficulty: "medium",
      xp: 20,
      brief: "Read a list of exam scores from one line and count how many fall in each band: A for 90 or more, B for 80-89, C for 70-79, D for 60-69 and F below 60. Print exactly five lines in the order A: n, B: n, C: n, D: n, F: n, including bands whose count is zero.",
      hint: "One if/elif chain per score picks the band; then print the five counters in a fixed order.",
      starter: String.raw`scores = list(map(int, input().split()))
# TODO: bucket the scores into A-F, print all five counts`,
      tests: [
        { name: "Spread of six", stdin: "95 82 74 61 45 88", expect: "A: 1\nB: 2\nC: 1\nD: 1\nF: 1", match: "exact" },
        { name: "All top marks", stdin: "100 100", expect: "A: 2\nB: 0\nC: 0\nD: 0\nF: 0", match: "exact" },
        { name: "Boundary pair", stdin: "90 89", expect: "A: 1\nB: 1\nC: 0\nD: 0\nF: 0", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`scores = list(map(int, input().split()))
counts = {'A': 0, 'B': 0, 'C': 0, 'D': 0, 'F': 0}
for s in scores:
    if s >= 90:
        counts['A'] += 1
    elif s >= 80:
        counts['B'] += 1
    elif s >= 70:
        counts['C'] += 1
    elif s >= 60:
        counts['D'] += 1
    else:
        counts['F'] += 1
for letter in 'ABCDF':
    print(letter + ': ' + str(counts[letter]))`
    },
    {
      id: "medium-055",
      title: "Weekly Sales Report",
      chapter: "python-data-analysis",
      topics: ["data-analysis", "lists"],
      difficulty: "medium",
      xp: 20,
      brief: "Read exactly 7 integers from one line, the sales for Monday through Sunday. Print four lines: Total: X, then Average: Y rounded to exactly 1 decimal place, then Best: Z with the maximum, then Worst: W with the minimum.",
      hint: "sum, max and min do the maths; format the average with :.1f.",
      starter: String.raw`sales = list(map(int, input().split()))
# TODO: print Total, Average, Best and Worst lines`,
      tests: [
        { name: "Climbing week", stdin: "10 20 30 40 50 60 70", expect: "Total: 280\nAverage: 40.0\nBest: 70\nWorst: 10", match: "exact" },
        { name: "Flat week", stdin: "5 5 5 5 5 5 5", expect: "Total: 35\nAverage: 5.0\nBest: 5\nWorst: 5", match: "exact" },
        { name: "One big day", stdin: "0 0 0 0 0 0 100", expect: "Total: 100\nAverage: 14.3\nBest: 100\nWorst: 0", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`sales = list(map(int, input().split()))
total = sum(sales)
average = total / len(sales)
print('Total: ' + str(total))
print(f'Average: {average:.1f}')
print('Best: ' + str(max(sales)))
print('Worst: ' + str(min(sales)))`
    }
  ];
  N.csChallengeChunks = N.csChallengeChunks || [];
  N.csChallengeChunks.push(ITEMS);
})(window.NERDLYY = window.NERDLYY || {});
