/* Nerdlyy CS curriculum — advanced Python chapters (topics data).
   Merged by js/data/cs-curriculum.js on load. */
(function (N) {
  'use strict';
  var TOPICS = [
    {
      id: "ds-lists",
      module: "python-data-structures",
      num: "6.1",
      name: "Lists",
      short: "Create lists, read and slice them by index, and grow or shrink them with append, insert and remove.",
      prereqs: ["py-for-loops", "py-loop-patterns"],
      objectives: [
        "Create a list and read or change any element using positive and negative indexes.",
        "Extract a sub-list with slicing and predict exactly which elements a slice returns.",
        "Grow a list with append() and insert(), and shrink it with remove() and pop().",
        "Compute len(), sum(), min() and max() over a list of numbers.",
        "Trace a loop that builds a list step by step and state the final list."
      ],
      notes: [
        "A single variable holds one value; real data rarely comes singly. A class test produces thirty marks, a shopping trip produces a dozen prices, and a cricket innings produces a scorecard of numbers. A list stores many values in one named container, kept in order: <code>marks = [88, 74, 91]</code>. The order matters, because <code>marks[0]</code> is 88 and <code>marks[1]</code> is 74, and the list grows or shrinks while your program runs. Lists are the first data structure every Python programmer meets, and the one the board exam tests most heavily.",
        "Every element lives at a numbered position called an <code>index</code>, and Python counts from zero, not one. In <code>marks = [88, 74, 91, 66, 79]</code>, <code>marks[0]</code> is 88 and <code>marks[4]</code> is 79; asking for <code>marks[5]</code> raises an <code>IndexError</code>. Negative indexes count from the end, so <code>marks[-1]</code> is the last element and <code>marks[-2]</code> the second last — a shortcut examiners expect you to know. Because lists are mutable, you can also write <code>marks[1] = 80</code> and replace a value in place, something strings never allow.",
        "A <code>slice</code> copies out a section: <code>marks[1:4]</code> gives <code>[74, 91, 66]</code> — it starts at index 1 and stops <em>before</em> index 4, so the element at the stop position is never included. This stop-excluded rule confuses everyone at first, but it hides a gift: the length of <code>marks[1:4]</code> is simply 4 − 1 = 3. <code>marks[:3]</code> means from the beginning, <code>marks[3:]</code> means to the end, and <code>marks[:]</code> copies the whole list. Slices never raise errors for out-of-range stops — they just stop early.",
        "Lists come with methods that change them. <code>append(x)</code> adds <code>x</code> at the end — the everyday way to build a list inside a loop. <code>insert(i, x)</code> squeezes <code>x</code> in at position <code>i</code>, shifting everything to the right. <code>remove(x)</code> deletes the first element equal to <code>x</code> (by value, not by position), and <code>pop()</code> removes and returns the last element so you can consume a list item by item. All four work in place: the list object itself changes, and no assignment is needed.",
        "Four built-ins summarise any numeric list instantly: <code>len()</code> counts elements, <code>sum()</code> totals them, and <code>min()</code> and <code>max()</code> pick the extremes — so the class average is <code>sum(marks) / len(marks)</code>. Board exam tip: a favourite short question shows three <code>append</code>, <code>insert</code> and <code>remove</code> calls and asks for the final list. Trace them in order on paper, one line per step, and re-check the count with <code>len()</code> after each line — most lost marks come from miscounting after an <code>insert</code>."
      ],
      codeExamples: [
        {
          title: "Indexes, negative indexes and the big four built-ins",
          code: String.raw`marks = [88, 74, 91, 66, 79]
print(marks[0], marks[-1])
print(marks[1:4])
print(len(marks), sum(marks), min(marks), max(marks))`,
          output: "88 79\n[74, 91, 66]\n5 398 66 91",
          explain: "Indexes count from 0, and the slice [1:4] stops before index 4, so only three elements come out. The five marks add up to 398, with 66 the smallest and 91 the largest."
        },
        {
          title: "Growing and shrinking a list in place",
          code: String.raw`queue = ["Ali", "Sara"]
queue.append("Hassan")
queue.insert(0, "Fatima")
queue.remove("Sara")
print(queue)`,
          output: "['Fatima', 'Ali', 'Hassan']",
          explain: "append adds at the end, insert(0, ...) pushes every element right to make room at the front, and remove deletes the first match by value."
        },
        {
          title: "Building a list inside a loop",
          code: String.raw`squares = []
for n in range(1, 6):
    squares.append(n * n)
print(squares)
print(sum(squares) / len(squares))`,
          output: "[1, 4, 9, 16, 25]\n11.0",
          explain: "The empty list grows by one square per loop pass; the total 55 spread over 5 elements gives the mean 11.0."
        }
      ],
      keyTerms: [
        { term: "element", def: "One value stored inside a list, in a definite position." },
        { term: "index", def: "The position of an element, counted from 0; negative indexes count from the end." },
        { term: "slice", def: "A copied section of a list, written list[start:stop]; the stop index is excluded." },
        { term: "mutable", def: "Able to be changed in place after creation — lists are mutable, strings are not." },
        { term: "method", def: "A function attached to a value and called with a dot, like marks.append(90)." }
      ],
      misconceptions: [
        { wrong: "marks[1] is the first element of the list.", right: "Indexing starts at 0, so marks[0] is first and marks[1] is second — a favourite examiner trap." },
        { wrong: "marks[1:4] returns four elements, up to and including index 4.", right: "Slices stop before the stop index, so [1:4] returns indexes 1, 2 and 3 — exactly three elements." },
        { wrong: "remove(3) deletes the element at position 3.", right: "remove() matches by value — it deletes the first element equal to 3. Position-based deletion is pop(3)." }
      ],
      check: [
        {
          q: "marks = [88, 74, 91, 66, 79]. What does print(marks[1:4]) show?",
          options: ["[88, 74, 91]", "[74, 91, 66]", "[74, 91, 66, 79]", "[91, 66]"],
          answer: 1,
          explain: "The slice starts at index 1 and stops before index 4, so exactly the elements at indexes 1, 2 and 3 appear."
        },
        {
          q: "q = ['a', 'b']; then q.append('c'); q.insert(1, 'x'); q.remove('b'). What is q now?",
          options: ["['a', 'x', 'c']", "['x', 'a', 'c']", "['a', 'c', 'x']", "['x', 'c', 'a']"],
          answer: 0,
          explain: "After append the list is [a, b, c]; insert(1, 'x') gives [a, x, b, c]; removing 'b' leaves [a, x, c]."
        },
        {
          q: "Which expression correctly computes the average of the list marks?",
          options: ["sum(marks) / len(marks)", "sum(marks) / marks.length", "average(marks)", "mean(marks)"],
          answer: 0,
          explain: "Python has no built-in average() function; divide the total by the element count using len()."
        }
      ]
    },
    {
      id: "ds-tuples",
      module: "python-data-structures",
      num: "6.2",
      name: "Tuples",
      short: "Fixed collections that cannot change after creation — packing values together, unpacking them back, and when a tuple beats a list.",
      prereqs: ["ds-lists"],
      objectives: [
        "State the difference between a tuple and a list in terms of mutability.",
        "Pack several values into a tuple and unpack them into separate variables.",
        "Use tuple assignment to swap two variables without a temporary variable.",
        "Predict the TypeError raised when a tuple element is reassigned.",
        "Choose sensibly between a tuple and a list for a given situation and justify the choice."
      ],
      notes: [
        "A tuple is a sequence like a list, written with round brackets: <code>point = (3, 4)</code>. It stores elements in order and supports indexing and slicing exactly like a list. The one difference is huge: tuples are <code>immutable</code> — once created, you can never change, add or remove an element. Try <code>point[0] = 9</code> and Python raises <code>TypeError: 'tuple' object does not support item assignment</code>. Read that message carefully; it appears in MCQs almost word for word. Everything you already know about reading lists transfers to tuples unchanged.",
        "Why does Python need an unchangeable sequence? Fixed records: a coordinate pair, an RGB colour, a roll-number–name–marks row. When a value must not drift — a date of birth, an answer key — a tuple guarantees it. Immutability also lets tuples be used as dictionary keys, which lists cannot. In team projects, handing a function a tuple is a promise: you may read this, but not edit it. That promise prevents a whole family of accidental bugs.",
        "Packing writes several values into one tuple: <code>position = 25, 40</code> packs even without brackets. Unpacking pulls them back out into separate variables: <code>x, y = position</code> — the right side must supply exactly as many values as there are names, or Python raises <code>ValueError</code>. The star of the show is the swap: <code>a, b = b, a</code> exchanges two variables in one line with no temporary variable, because the right side is fully evaluated before any assignment happens.",
        "One-element tuples need a trailing comma: <code>single = (5,)</code> is a tuple of length 1, while <code>(5)</code> is just the number 5 in brackets. Print <code>single</code> and Python confirms it with <code>(5,)</code>. Forgetting that comma is a classic quiz question. Also remember that <code>len()</code>, indexing and <code>in</code> all work on tuples, so most list-reading code runs on tuples without edits — only the changing operations are missing.",
        "Choosing rule of thumb for the board exam: use a list for a collection that grows or gets edited (marks that update, a to-do queue); use a tuple for a fixed record whose parts belong together (coordinates, a date, two answers returned together). If a question asks which structure and why, state the mutability difference first, then give the reason — that two-step answer earns full marks."
      ],
      codeExamples: [
        {
          title: "Packing and unpacking",
          code: String.raw`point = (3, 4)
x, y = point
print(x + y)
print(len(point), point[0])`,
          output: "7\n2 3",
          explain: "The tuple packs two values; unpacking copies them into x and y. Indexing and len() work exactly as they do on lists."
        },
        {
          title: "The one-line swap",
          code: String.raw`a, b = 10, 20
a, b = b, a
print(a, b)

position = (25, 40, 55)
rolls, marks, rank = position
print(marks, rank)`,
          output: "20 10\n40 55",
          explain: "The right side (b, a) is built first and then assigned, so the swap needs no temporary variable. Unpacking must match the value count exactly."
        },
        {
          title: "The one-element tuple",
          code: String.raw`single = (5,)
print(single, len(single))
not_a_tuple = (5)
print(not_a_tuple)`,
          output: "(5,) 1\n5",
          explain: "Without the comma the brackets are plain grouping — (5) is the int 5. The trailing comma is what makes it a tuple."
        }
      ],
      keyTerms: [
        { term: "tuple", def: "An ordered, immutable sequence written with parentheses, like (3, 4)." },
        { term: "immutable", def: "Cannot be changed after creation; tuple elements can never be reassigned." },
        { term: "packing", def: "Collecting several values into one tuple, e.g. position = 25, 40." },
        { term: "unpacking", def: "Splitting a tuple into separate named variables, e.g. x, y = position." },
        { term: "swap", def: "Exchanging two variables' values in one step with a, b = b, a." }
      ],
      misconceptions: [
        { wrong: "Tuples are just lists written with ( ) instead of [ ].", right: "The brackets differ, but the real difference is immutability: a tuple can never be edited, appended to or shrunk after creation." },
        { wrong: "(5) creates a tuple containing 5.", right: "(5) is just the number 5 — brackets alone group. The tuple needs a trailing comma: (5,)." },
        { wrong: "x, y = point works as long as point has at least two elements.", right: "The counts must match exactly — three values into two names raises ValueError: too many values to unpack." }
      ],
      check: [
        {
          q: "point = (3, 4). What happens when the program runs point[0] = 9?",
          options: ["point becomes (9, 4)", "TypeError: tuple item assignment is not supported", "point becomes [9, 4]", "Nothing — the line is ignored"],
          answer: 1,
          explain: "Tuples are immutable; rebinding an element raises TypeError. Build a new tuple instead."
        },
        {
          q: "After a, b = 1, 2 and then a, b = b, a + b, what are a and b?",
          options: ["a=1, b=2", "a=2, b=3", "a=3, b=2", "a=2, b=2"],
          answer: 1,
          explain: "The right side uses the old values: a becomes old b (2), and b becomes old a + old b = 3."
        },
        {
          q: "Which data structure fits a fixed (latitude, longitude) coordinate best, and why?",
          options: ["A list, because coordinates can change", "A set, because coordinates are unique", "A tuple, because the pair is a fixed record that must not change", "A dictionary, because it has two parts"],
          answer: 2,
          explain: "A coordinate is a fixed pair of values — immutability protects it, and tuples can even serve as dictionary keys."
        }
      ]
    },
    {
      id: "ds-dicts",
      module: "python-data-structures",
      num: "6.3",
      name: "Dictionaries",
      short: "Store and find data by meaningful keys instead of position — the structure behind phone books, scoreboards and frequency counters.",
      prereqs: ["ds-lists"],
      objectives: [
        "Create a dictionary and access or update values by key.",
        "Explain why get() is safer than square-bracket indexing for a possibly-missing key.",
        "Iterate with keys(), values() and items(), and predict what the loop prints.",
        "Write the counting pattern that builds a frequency dictionary from a list.",
        "Trace dictionary updates, distinguishing adding a new key from overwriting an existing one."
      ],
      notes: [
        "A list finds values by position — give me element 3. A dictionary finds values by meaning: <code>marks = {'Ali': 88, 'Sara': 91}</code> answers <code>marks['Sara']</code> instantly, whatever order the pairs sit in. Each entry is a <code>key</code>: <code>value</code> pair; keys must be unique and immutable (strings, numbers, tuples), while values can be anything at all. Think roll number to student, word to definition, product code to price. Anywhere you would use a two-column lookup table, a dictionary is the natural fit.",
        "Reading a missing key is the classic accident: <code>marks['Umar']</code> raises <code>KeyError</code> and crashes the program. The safe reader is <code>get()</code>: <code>marks.get('Umar', 0)</code> returns 0 — your chosen default — instead of crashing when the key is absent. Writing is equally simple: <code>marks['Umar'] = 74</code> adds a new pair, and the same syntax with an existing key overwrites its old value. Dictionaries grow and shrink freely as your program runs.",
        "Three view methods expose the contents: <code>keys()</code> lists the keys, <code>values()</code> the values, and <code>items()</code> the (key, value) pairs — perfect for <code>for name, score in marks.items():</code>. Since Python 3.7 a dictionary remembers insertion order, so the loop visits pairs in the order you added them — but never assume that order is alphabetical; sort explicitly with <code>sorted()</code> when you need a definite order.",
        "The counting pattern is the most examined dictionary trick in the course: walk a list, and for each item add one to its counter, creating the counter at zero the first time it appears — <code>counts[name] = counts.get(name, 0) + 1</code>. The <code>get(name, 0)</code> part handles first appearances: no key yet means the count starts at 0. The same single line both creates and updates entries, so votes, grades and words in a text all fall to the identical three-line loop.",
        "Board tip: expect a question that builds a frequency table from a list and then asks what <code>print(counts)</code> shows. Trace it pair by pair in insertion order, and remember the printed form uses braces and colons, like <code>{'Ali': 3, 'Sara': 1}</code>. Also be ready to say why dictionary lookup is fast: Python hashes each key and jumps almost directly to its slot, so the speed hardly depends on how many pairs exist — something a list can never offer."
      ],
      codeExamples: [
        {
          title: "Reading, writing and safe access",
          code: String.raw`stock = {"pens": 12, "copies": 30}
print(stock["pens"])
stock["pens"] = 15
stock["rulers"] = 8
print(stock["rulers"])
print(stock.get("ink", 0))`,
          output: "12\n8\n0",
          explain: "Assignment to a new key adds it; assignment to an existing key overwrites. get() returns the default 0 instead of raising KeyError for the missing 'ink'."
        },
        {
          title: "The counting pattern (frequency table)",
          code: String.raw`votes = ["Ali", "Sara", "Ali", "Ali", "Hina"]
counts = {}
for name in votes:
    counts[name] = counts.get(name, 0) + 1
for name, n in counts.items():
    print(name, n)`,
          output: "Ali 3\nSara 1\nHina 1",
          explain: "Each vote increments its counter, with get(name, 0) creating the counter at first sight. Pairs are visited in insertion order: Ali, then Sara, then Hina."
        },
        {
          title: "Views over the whole dictionary",
          code: String.raw`marks = {"Ali": 88, "Sara": 91}
print(len(marks))
print(sorted(marks.keys()))
print(sum(marks.values()))`,
          output: "2\n['Ali', 'Sara']\n179",
          explain: "keys() and values() expose the two halves of every pair; sorting the keys makes the display order deliberate rather than accidental."
        }
      ],
      keyTerms: [
        { term: "key", def: "The unique, immutable label a dictionary entry is looked up by, e.g. 'Sara'." },
        { term: "value", def: "The data stored under a key; values may be of any type and may repeat." },
        { term: "get()", def: "A safe lookup that returns a default (commonly 0) instead of crashing when the key is missing." },
        { term: "items()", def: "A view of all (key, value) pairs, ideal for 'for k, v in d.items()' loops." },
        { term: "frequency table", def: "A dictionary mapping each distinct item to how many times it occurred." }
      ],
      misconceptions: [
        { wrong: "A dictionary keeps its pairs sorted alphabetically by key.", right: "It keeps insertion order (Python 3.7+), which is not the same as sorted. Use sorted(d) when you need alphabetical order." },
        { wrong: "Any value can be a dictionary key, including a list.", right: "Keys must be immutable — strings, numbers, tuples. Lists and dictionaries cannot be keys because they can change." },
        { wrong: "marks['Umar'] is a safe way to read a possibly missing entry.", right: "It raises KeyError and crashes the program. marks.get('Umar', 0) returns your chosen default instead." }
      ],
      check: [
        {
          q: "d = {'a': 1, 'b': 2}; then d['c'] = 3. What is len(d)?",
          options: ["2", "3", "1", "KeyError is raised"],
          answer: 1,
          explain: "Assigning to a new key adds a third pair, so the length grows to 3."
        },
        {
          q: "marks = {'Ali': 88}. What does marks.get('Umar', 0) return?",
          options: ["KeyError", "None", "0", "'Umar'"],
          answer: 2,
          explain: "get() returns the supplied default (0) when the key is missing, instead of raising an error."
        },
        {
          q: "votes = ['x', 'y', 'x']. After the counting loop, what is counts?",
          options: ["{'x': 2, 'y': 1}", "{'x': 1, 'y': 1, 'x': 2}", "['x', 'y', 'x']", "{'x': 1, 'y': 2}"],
          answer: 0,
          explain: "The loop counts occurrences: x appears twice and y once. Duplicate keys are impossible, so the second x increments the existing counter."
        }
      ]
    },
    {
      id: "ds-sets",
      module: "python-data-structures",
      num: "6.4",
      name: "Sets",
      short: "Collections with no duplicates and no fixed order — built for membership tests, duplicate removal and set algebra.",
      prereqs: ["ds-lists", "ds-tuples"],
      objectives: [
        "Create a set and explain why duplicate values disappear automatically.",
        "Use the in operator to test membership of a set.",
        "Compute union, intersection and difference with |, & and -.",
        "Convert a list to a set to remove duplicates, and back to an ordered list with sorted().",
        "Explain why sets are unordered and cannot be indexed."
      ],
      notes: [
        "A set is a bag of values with two strict rules: every value appears at most once, and the values have no position. Write <code>a = {1, 2, 3, 4}</code>; feed it duplicates and they vanish, because <code>{1, 2, 2, 3, 3, 3}</code> is exactly <code>{1, 2, 3}</code>. Because there is no position, indexing like <code>a[0]</code> is impossible and Python raises <code>TypeError</code>. When you need the values back in a definite order, wrap them: <code>sorted(a)</code> hands you a sorted list.",
        "What sets lose in order they repay in speed: a membership test, <code>4 in a</code>, is answered almost instantly even when the set holds a million values, because Python hashes each value and jumps to its slot. The same test on a long list may crawl through every element. So the design rule is: use a list when position matters, use a set when the only question is whether a value is present — attendance registers, enrolled roll numbers, visited web pages.",
        "Sets model the maths you already know. Union <code>a | b</code> is every value in either set; intersection <code>a & b</code> is only the shared values; difference <code>a - b</code> is what is in <code>a</code> but missing from <code>b</code>. A concrete example: physics students union maths students gives the whole science club; the intersection gives students taking both; the difference gives physics-only students. Two or three exam questions every year are exactly this calculation in disguise.",
        "Converting is one call: <code>set(rolls)</code> turns a list into a set and destroys duplicates — the fastest duplicate-removal trick in Python. Going back, <code>sorted(unique)</code> returns an ordered list. One syntax trap: an empty set is <code>set()</code>, not <code>{}</code> — empty braces create an empty <em>dictionary</em>, a distinction the examiner checks deliberately. Grow a set with <code>a.add(5)</code> and shrink it with <code>a.remove(5)</code>.",
        "Board tip: when a question says remove duplicates and show in ascending order, the expected answer is two lines plus a sentence: <code>unique = set(data)</code>, then <code>print(sorted(unique))</code>, then one line noting that a set is unordered, so <code>sorted()</code> is needed for display. Stating both the property (unordered) and the remedy (sorted) is what separates a full-mark answer from a half-mark one — rehearse the three pieces as a fixed ritual."
      ],
      codeExamples: [
        {
          title: "Duplicate removal and set algebra",
          code: String.raw`a = {1, 2, 3, 4}
b = {3, 4, 5}
print(len({1, 2, 2, 3, 3, 3}))
print(sorted(a | b))
print(sorted(a & b))
print(sorted(a - b))
print(4 in a, 9 in a)`,
          output: "3\n[1, 2, 3, 4, 5]\n[3, 4]\n[1, 2]\nTrue False",
          explain: "Duplicates collapse immediately, so the literal holds 3 values. The operators |, & and - compute union, intersection and difference; sorted() gives the results a display order."
        },
        {
          title: "Cleaning a list of roll numbers",
          code: String.raw`rolls = [21, 7, 21, 15, 7, 9]
unique = set(rolls)
print(sorted(unique))
print(len(rolls), len(unique))`,
          output: "[7, 9, 15, 21]\n6 4",
          explain: "set() keeps one copy of each value, shrinking 6 entries to 4; sorted() then returns the ordered list for printing."
        }
      ],
      keyTerms: [
        { term: "set", def: "An unordered collection with no duplicate values, written with braces like {1, 2, 3}." },
        { term: "union", def: "All values that appear in either set — the | operator." },
        { term: "intersection", def: "Only the values the two sets share — the & operator." },
        { term: "difference", def: "Values in the first set but not in the second — the - operator." },
        { term: "membership test", def: "Asking whether a value is in a collection, written 'x in a'." }
      ],
      misconceptions: [
        { wrong: "{} creates an empty set.", right: "{} creates an empty dictionary. The empty set is written set()." },
        { wrong: "Sets keep elements in insertion order, so a[0] gives the first one added.", right: "Sets are unordered — there is no first element and indexing raises TypeError. Use sorted(a) when you need an order." },
        { wrong: "a - b keeps values that are in either set.", right: "Difference keeps what is in a but NOT in b; values in either set is the union a | b." }
      ],
      check: [
        {
          q: "How many values does len({1, 2, 2, 3, 3, 3}) report?",
          options: ["6", "3", "5", "1"],
          answer: 1,
          explain: "Sets store each value once; the six literals collapse to the three distinct values 1, 2 and 3."
        },
        {
          q: "physics = {'Ali', 'Sara'} and maths = {'Sara', 'Hina'}. Which expression lists the students taking BOTH subjects?",
          options: ["physics | maths", "physics & maths", "physics - maths", "sorted(physics)"],
          answer: 1,
          explain: "Taking both subjects means shared members — the intersection operator &."
        },
        {
          q: "What is the correct way to create an empty set?",
          options: ["{}", "set()", "[]", "empty()"],
          answer: 1,
          explain: "Empty braces make a dictionary; set() is the set constructor."
        }
      ]
    },
    {
      id: "ds-nested",
      module: "python-data-structures",
      num: "6.5",
      name: "Nested Data & 2D Lists",
      short: "Put containers inside containers: 2D grids addressed by [row][column], and real-world records as lists of dictionaries.",
      prereqs: ["ds-lists", "ds-dicts"],
      objectives: [
        "Access any cell of a 2D list using two indexes, grid[row][column].",
        "Trace nested loops visiting every cell of a grid in row-major order.",
        "Explain the difference between grid[1] and grid[1][2].",
        "Store records as a list of dictionaries and read fields by key.",
        "Write the loop that finds the record with the maximum value of a field."
      ],
      notes: [
        "Real data nests: a seating plan is rows of seats, a spreadsheet is rows of cells, a marksheet is many students each with several fields. Python models all of these by putting containers inside containers. A <code>2D list</code> is a list whose elements are themselves lists — one inner list per row. A set of records is the opposite arrangement: a list of dictionaries, one dictionary per student, each mapping field names to values.",
        "Address a grid cell with two indexes in order: <code>grid[row][column]</code>. In <code>grid = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]</code>, <code>grid[1]</code> is the whole second row <code>[4, 5, 6]</code>, and <code>grid[1][2]</code> drills into that row to reach 6. Read it outside-in: first choose the row, then the position inside that row. Mixing the order — column first — is the single most common exam mistake in this topic.",
        "Visiting every cell takes a loop inside a loop. The outer loop walks along the rows; for each row, the inner loop walks along that row's values. This visiting order — row by row, left to right — is called <code>row-major</code> order. The same skeleton totals a grid, searches a grid or prints it as a table; only the body of the inner loop changes between those jobs.",
        "For mixed data, a list of dictionaries beats a grid of positions: <code>students = [{'name': 'Ayesha', 'marks': 88}, ...]</code>. Each record reads like a labelled row of a spreadsheet — <code>s['name']</code> needs no memory of which column held the name, and adding a new field later breaks nothing. Loop over the list to process each record, and compare one field to find extremes, exactly as you would compare plain numbers.",
        "The find-the-best-record pattern appears in every board paper: start with <code>best = students[0]</code>, loop through the rest, and whenever <code>s['marks'] > best['marks']</code> rebind <code>best = s</code>. Afterwards <code>best</code> holds the whole winning record, so both its name and its marks are one lookup away. Notice that you compare a single field but store the entire dictionary — a detail worth a mark in itself."
      ],
      codeExamples: [
        {
          title: "Two indexes and a nested loop",
          code: String.raw`grid = [[1, 2, 3],
        [4, 5, 6],
        [7, 8, 9]]
print(grid[1][2])
total = 0
for row in grid:
    for value in row:
        total = total + value
print(total)`,
          output: "6\n45",
          explain: "grid[1] selects the second row and [2] the third value inside it — 6. The nested loops visit all nine cells, and 1 through 9 sums to 45."
        },
        {
          title: "Records as a list of dictionaries",
          code: String.raw`students = [
    {"name": "Ayesha", "marks": 88},
    {"name": "Bilal", "marks": 72},
    {"name": "Sana", "marks": 95},
]
for s in students:
    print(s["name"], s["marks"])
best = students[0]
for s in students:
    if s["marks"] > best["marks"]:
        best = s
print("Top:", best["name"])`,
          output: "Ayesha 88\nBilal 72\nSana 95\nTop: Sana",
          explain: "Each loop reads fields by key instead of remembering column positions. The max pattern keeps the whole best record, so the name follows from the marks."
        },
        {
          title: "Per-row summaries of a grid",
          code: String.raw`grid = [[3, 8, 1],
        [9, 2, 5]]
for row in grid:
    print(max(row), min(row))`,
          output: "8 1\n9 2",
          explain: "Each pass of the outer loop hands one whole inner list to max() and min() — no inner loop is needed when a built-in already does the work."
        }
      ],
      keyTerms: [
        { term: "2D list", def: "A list whose elements are lists — a grid with rows and columns, addressed as grid[r][c]." },
        { term: "nested loop", def: "A loop written inside another loop's body; the inner one finishes completely for every single outer step." },
        { term: "row-major order", def: "Visiting grid cells row by row, left to right — the standard nested-loop order." },
        { term: "record", def: "One complete set of fields about a single entity, stored as a dictionary in a list of records." },
        { term: "field", def: "One named attribute of a record, read by key, e.g. s['marks']." }
      ],
      misconceptions: [
        { wrong: "grid[1][2] means row 2, column 1.", right: "Indexes read outside-in: grid[1] picks row 1 (the second row) first, then [2] picks its third element. The row comes first." },
        { wrong: "A list of dictionaries is just another way to write a 2D list.", right: "A grid stores values by numeric position; a list of dicts stores labelled fields by key. Grids suit uniform numbers, records suit mixed data." },
        { wrong: "The nested-loop total only works for square grids.", right: "It works for any shape — each inner loop simply runs as many times as that row is long, including uneven rows." }
      ],
      check: [
        {
          q: "grid = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]. What is grid[2][0]?",
          options: ["3", "7", "4", "9"],
          answer: 1,
          explain: "grid[2] is the third row [7, 8, 9]; its index 0 is 7."
        },
        {
          q: "A 2D list has 3 rows and 4 columns. How many times does the body of the inner loop run in a full nested traversal?",
          options: ["7", "12", "3", "4"],
          answer: 1,
          explain: "The inner body runs once per cell: 3 rows × 4 columns = 12 visits."
        },
        {
          q: "records = [{'name': 'Ali', 'city': 'Lahore'}, {'name': 'Umar', 'city': 'Multan'}]. Which line prints Multan?",
          options: ["records.city[1]", "records[1]['city']", "records['city'][1]", "records[2].city"],
          answer: 1,
          explain: "First index into the list to choose the record (1 is the second), then read the field by key."
        }
      ]
    },
    {
      id: "fn-defining",
      module: "python-functions",
      num: "7.1",
      name: "Defining & Calling Functions",
      short: "Wrap any block of code into a named, reusable function with def — call it a hundred times, change it in one place.",
      prereqs: ["ds-lists", "py-conditionals"],
      objectives: [
        "Define a function with def, a name, parameters and an indented body.",
        "Call a function several times with different arguments and trace the output.",
        "Explain why functions reduce repetition and make testing easier.",
        "Write a one-line docstring that states what a function returns.",
        "State what a function without a return statement hands back (None)."
      ],
      notes: [
        "Copy-paste is the beginner's tool for repetition, and it fails the moment a fix is needed in five copied blocks. A <code>function</code> fixes this: name a block of code once with <code>def</code>, then run it anywhere by writing its name — a <code>call</code>. The recipe analogy is exact: the recipe is written once, the dish is cooked daily. Functions are also the unit of testing: one function, one clear input, one checkable output — which is exactly how examiners mark programming answers.",
        "Anatomy: the header <code>def greet(name):</code> has the keyword <code>def</code>, a descriptive name, <code>parameters</code> in brackets, and a colon; the body is indented underneath. Crucially, defining runs nothing — Python only records the recipe. The body executes at each call, with the call's <code>arguments</code> filling the parameters. A call before the definition raises <code>NameError</code>, because Python reads the file from top to bottom and the name simply does not exist yet.",
        "Docstrings document intent: a triple-quoted first line such as <code>'''Return the area of a rectangle.'''</code> states what the function does and returns. The <code>help()</code> function and most editors read them, and examiners award marks for them in long questions. Write them from day one — what does this return? is the first question any reader, including future you, asks of a function.",
        "A function that finishes without hitting <code>return</code> hands back the special value <code>None</code>. This surprises beginners who <code>print()</code> inside a function and then wonder why the result cannot be reused: printing shows a value on screen, while returning delivers it to the caller. The full treatment comes next topic — for now, just remember that <code>result = some_function()</code> stores <code>None</code> unless the function explicitly returns something.",
        "Board tip: a standard question asks you to define a function such as <code>cal_grade(marks)</code> and then show two sample calls with their output. Structure the answer: the def line with its parameter, a docstring, the body with the logic and a <code>return</code>, then the calls. Naming matters too — lowercase with underscores (<code>total_price</code>) matches the style used throughout the PECTAA textbook examples."
      ],
      codeExamples: [
        {
          title: "Define once, call many times",
          code: String.raw`def greet(name):
    """Return a friendly greeting for the given name."""
    return "Hello, " + name + "!"

print(greet("Ayesha"))
print(greet("Bilal"))`,
          output: "Hello, Ayesha!\nHello, Bilal!",
          explain: "The def line only registers the recipe; each call runs the body with its own argument, so one definition serves any number of names."
        },
        {
          title: "Functions remove duplication",
          code: String.raw`def area_of_rectangle(w, h):
    """Return the area of a w-by-h rectangle."""
    return w * h

total = area_of_rectangle(5, 3) + area_of_rectangle(4, 4)
print(total)`,
          output: "31",
          explain: "The same tested code is reused for two different rooms: 15 + 16 gives 31. Fixing a bug would now need one edit, not two."
        },
        {
          title: "No return means None",
          code: String.raw`def show_total(nums):
    print(sum(nums))

result = show_total([2, 4, 6])
print(result)`,
          output: "12\nNone",
          explain: "show_total prints 12 while running, but returns nothing, so Python supplies None — printing inside a function is not the same as returning."
        }
      ],
      keyTerms: [
        { term: "function", def: "A named, reusable block of code, defined with def and run by calling its name." },
        { term: "parameter", def: "A placeholder variable in the def line that receives a value at call time." },
        { term: "argument", def: "The actual value passed into a function when it is called." },
        { term: "docstring", def: "A string on the first line of a function body that documents what it does." },
        { term: "None", def: "The value Python returns when a function has no return statement." }
      ],
      misconceptions: [
        { wrong: "Defining a function immediately runs its body.", right: "def only records the recipe. The body runs each time the function is called, and never before." },
        { wrong: "A function that prints a result also returns it.", right: "print only displays on screen. Without a return statement the function delivers None to the caller." },
        { wrong: "A function can be called before its def line as long as it is defined somewhere in the file.", right: "Python executes top to bottom; calling before definition raises NameError because the name does not exist yet." }
      ],
      check: [
        {
          q: "def f(x): return x * 2 — what does print(f(3) + f(4)) show?",
          options: ["14", "12", "f(3) + f(4)", "None"],
          answer: 0,
          explain: "f(3) is 6 and f(4) is 8, so the printed sum is 14."
        },
        {
          q: "A program's very first line is print(greet('Ali')) and greet is defined at the bottom of the file. What happens?",
          options: ["It works — definitions are read first", "It prints None", "NameError, because the call runs before the def is reached", "SyntaxError"],
          answer: 2,
          explain: "Execution is top-to-bottom; at the first line the name greet does not exist yet."
        },
        {
          q: "Which line correctly documents what a function does?",
          options: ["// returns the total", "doc: returns the total", "A first-line string such as '''Return the total.'''", "NOTE(total)"],
          answer: 2,
          explain: "A docstring is a string literal placed as the first statement of the body, usually triple-quoted."
        }
      ]
    },
    {
      id: "fn-parameters",
      module: "python-functions",
      num: "7.2",
      name: "Parameters, Arguments & Return",
      short: "Send data in with positional and keyword arguments, give parameters defaults, and send results out with return — not print.",
      prereqs: ["fn-defining"],
      objectives: [
        "Distinguish parameters (in the def) from arguments (in the call).",
        "Call functions with positional and keyword arguments, mixed correctly.",
        "Write functions with default parameter values and predict calls that omit them.",
        "Explain the difference between return and print using a function's result.",
        "Trace chained calls where one call's result feeds into another."
      ],
      notes: [
        "Vocabulary first, because the exam tests it: <code>parameters</code> are the placeholder names in the <code>def</code> line; <code>arguments</code> are the actual values written in the call. In <code>def bill(item, qty):</code> and the call <code>bill('pen', 3)</code>, <code>item</code> and <code>qty</code> are parameters while <code>'pen'</code> and <code>3</code> are arguments. <code>Positional arguments</code> are matched purely by order: first to first, second to second, third to third.",
        "Keyword arguments skip the order worry: <code>bill(qty=3, item='pen')</code> names each value, so the call reads clearly and cannot be mismatched. You may mix styles — positional first, then keyword — but never a positional argument after a keyword one, which is a <code>SyntaxError</code>. Defaults move flexibility into the definition: <code>def bill(item, qty=1, price=100)</code> lets the call <code>bill('copy')</code> work, filling the omitted parameters with their default values.",
        "<code>return</code> ends the function and hands a value to the caller. That value is then ordinary data: store it, print it, feed it into the next call — <code>double(double(5))</code> chains naturally. Returning a tuple even delivers two answers at once: <code>return low, high</code>. A function may contain several return statements, one per branch, but each single call executes exactly one of them and then stops.",
        "The return-versus-print distinction is the most failed exam item in this chapter. <code>print</code> writes text to the screen for humans; <code>return</code> gives a value to the rest of the program. A function that only prints computes a result and then throws it away — its caller receives <code>None</code>, so <code>total = printed_version(nums) + 1</code> crashes with <code>TypeError</code>. The working rule: functions return values; the main code does the printing.",
        "Board tip: when asked for the output of a program, trace arguments into parameters one line at a time, then follow the return value back to the call site. Watch for calls that omit middle arguments (defaults fill them) and for expressions inside calls — <code>f(a + 1, b * 2)</code> evaluates both expressions fully before the function even starts running."
      ],
      codeExamples: [
        {
          title: "Defaults and keyword arguments",
          code: String.raw`def bill(item, qty=1, price=100):
    return item, qty * price

print(bill("pen", 3, 20))
print(bill("bag", price=450))
print(bill("copy"))`,
          output: "('pen', 60)\n('bag', 450)\n('copy', 100)",
          explain: "Positional arguments fill item, qty and price in order; a keyword argument skips straight to price; omitted parameters take their defaults, so qty stays 1."
        },
        {
          title: "Return values chain into new calls",
          code: String.raw`def double(n):
    return n * 2

first = double(5)
second = double(first) + double(3)
print(first, second)`,
          output: "10 26",
          explain: "first is 10; then double(10) is 20 and double(3) is 6, so second is 26. Returned values behave like any other numbers."
        },
        {
          title: "Keyword order does not matter",
          code: String.raw`def intro(name, city):
    return name + " lives in " + city

print(intro("Sara", "Lahore"))
print(intro(city="Multan", name="Umar"))`,
          output: "Sara lives in Lahore\nUmar lives in Multan",
          explain: "Positional matching uses order; keyword matching uses names, so the second call is valid despite being written in reverse."
        }
      ],
      keyTerms: [
        { term: "parameter", def: "A placeholder name in the def line, filled by an argument at call time." },
        { term: "argument", def: "An actual value written in a function call." },
        { term: "keyword argument", def: "An argument passed by name, like price=450, matched to the parameter of that name." },
        { term: "default value", def: "A value written in the def line that is used whenever the call omits that argument." },
        { term: "return statement", def: "Ends the function and hands a value back to the caller." }
      ],
      misconceptions: [
        { wrong: "print(x) and return x do the same job inside a function.", right: "print shows x on the screen; return hands x back to the caller for further use. Only return lets the caller compute with the value." },
        { wrong: "Keyword arguments must be written in the same order as the parameters.", right: "Keywords are matched by name, so their order is free — but positional arguments must never follow keyword arguments in the same call." },
        { wrong: "Once a parameter has a default, the function still demands it at every call.", right: "A defaulted parameter may always be omitted; the default is used automatically." }
      ],
      check: [
        {
          q: "def f(a, b=2): return a * b — what is f(3)?",
          options: ["5", "6", "Error — b is missing", "3"],
          answer: 1,
          explain: "a gets 3 positionally and b uses its default 2, so the result is 3 × 2 = 6."
        },
        {
          q: "Which call is INVALID for def order(item, qty, price)?",
          options: ["order('pen', 2, 10)", "order(price=10, item='pen', qty=2)", "order('pen', price=10, qty=2)", "order('pen', 2, item='ink')"],
          answer: 3,
          explain: "It supplies item twice — positionally and by keyword — and Python raises a TypeError for the duplicate."
        },
        {
          q: "g prints its total instead of returning it. What is x after x = g([1, 2, 3])?",
          options: ["6", "'6'", "None", "0"],
          answer: 2,
          explain: "Printing is not returning; without a return statement the caller receives None."
        }
      ]
    },
    {
      id: "fn-scope",
      module: "python-functions",
      num: "7.3",
      name: "Scope & Lifetime",
      short: "Where a variable lives: locals are born and die inside functions, globals are shared, and same names shadow each other.",
      prereqs: ["fn-parameters"],
      objectives: [
        "Define local and global variables and state each one's lifetime.",
        "Predict when a function may read a global variable without declaring anything.",
        "Explain shadowing: a local variable with the same name as a global one.",
        "State that local variables do not survive between calls.",
        "Trace a short program that mixes local and global names."
      ],
      notes: [
        "A variable's <code>scope</code> is the region of the program where its name has meaning. Variables created inside a function are <code>local</code>: they exist from the moment the assignment runs and are destroyed when the function returns. Variables created at the top level of the file are <code>global</code>: they live for the whole run and are visible everywhere, including inside every function body.",
        "Reading a global from inside a function is legal: if <code>rate = 15</code> is global, then <code>def fee(hours): return hours * rate</code> works — Python looks for <code>rate</code> among the local names first, fails to find it, and then finds it globally. (That local-then-global search is what your book calls the scope resolution order.) But <em>assigning</em> to that same name inside the function does something completely different — it creates a brand-new local variable.",
        "That trap is called <code>shadowing</code>: <code>level = 10</code> inside a function makes a fresh local <code>level</code> that hides the global one until the function returns. The global keeps its old value — <code>power_up()</code> returning 10 leaves the global level still 3. The <code>global</code> keyword can force real global assignment, but relying on it for many variables makes functions unpredictable; passing parameters in and returning results out keeps every function self-contained.",
        "Locals also do not survive between calls. A function that sets <code>count = 0</code>, adds one and returns it will return 1 every single time, because each call builds a fresh <code>count</code> from scratch and discards it at return. If you need memory across calls, keep the state in a global variable or pass it in as a parameter — no call ever remembers another call's locals.",
        "Why does Python bother with all this? Independence. Because locals are private, two functions can both use a variable named <code>total</code> without ever corrupting each other, and to read a function you only need its parameters and its return value — not the rest of the file. Board tip: trace questions love mixed scopes; annotate every name L or G as you read the code, then predict the prints."
      ],
      codeExamples: [
        {
          title: "Shadowing: the local hides the global",
          code: String.raw`level = 3

def power_up():
    level = 10
    return level

new_level = power_up()
print(level, new_level)`,
          output: "3 10",
          explain: "The assignment inside the function creates a new local level; the global level is untouched, so the print shows 3 and 10."
        },
        {
          title: "Reading a global is allowed",
          code: String.raw`rate = 15

def fee(hours):
    return hours * rate

print(fee(4))`,
          output: "60",
          explain: "fee reads rate without declaring anything: the name is not local, so Python finds the global 15 and multiplies."
        },
        {
          title: "Locals start fresh every call",
          code: String.raw`def tick():
    count = 0
    count = count + 1
    return count

print(tick(), tick(), tick())`,
          output: "1 1 1",
          explain: "Each call creates a new count at 0 and loses it at return, so every call returns 1 — no call remembers the previous ones."
        }
      ],
      keyTerms: [
        { term: "scope", def: "The region of a program where a variable's name has meaning." },
        { term: "local variable", def: "A variable created inside a function; it lives only while that call runs." },
        { term: "global variable", def: "A variable created at the top level; it lives for the whole program run." },
        { term: "lifetime", def: "The span between a variable's creation and its destruction." },
        { term: "shadowing", def: "A local name hiding a same-named global until the function returns." }
      ],
      misconceptions: [
        { wrong: "Assigning to a global variable inside a function updates it.", right: "Without the global keyword the assignment creates a new local that shadows the global; the global keeps its value." },
        { wrong: "Local variables keep their values until the program ends.", right: "A local is created on entry and destroyed on return; every call starts from scratch." },
        { wrong: "Functions can never use global variables.", right: "Reading a global inside a function is perfectly legal — it is rebinding it that needs the global keyword." }
      ],
      check: [
        {
          q: "x = 5 at the top of the file. A function contains only def f(): x = 99. After calling f(), what is the global x?",
          options: ["99", "5", "None", "Undefined"],
          answer: 1,
          explain: "The assignment creates a local x that shadows the global; the global stays 5."
        },
        {
          q: "def tick(): count = 0; return count + 1 — what does print(tick(), tick(), tick()) show?",
          options: ["1 2 3", "1 1 1", "3 3 3", "0 1 2"],
          answer: 1,
          explain: "Locals do not persist between calls; each call restarts at 0 and returns 1."
        },
        {
          q: "Which statement about reading a global variable inside a function is correct?",
          options: ["It is a SyntaxError", "It works — Python falls back to the global name", "It always raises NameError", "It works only after writing global first"],
          answer: 1,
          explain: "Name lookup checks local names first, then global ones — plain reading needs no declaration."
        }
      ]
    },
    {
      id: "fn-modules",
      module: "python-functions",
      num: "7.4",
      name: "Modules & Import",
      short: "Stand on the standard library: import modules, pick single names with from-import, and treat your own .py files as modules too.",
      prereqs: ["fn-defining"],
      objectives: [
        "State what a module is and why the standard library exists.",
        "Use import math and call math.sqrt(), math.floor() and math.pi with dot notation.",
        "Use from math import ... and explain how the naming differs from plain import.",
        "Explain that your own .py file is a module importable by its file name.",
        "Name common standard-library modules and the one-line job of each."
      ],
      notes: [
        "Every useful program leans on code someone else already wrote and tested. Python ships this as <code>modules</code> — files of ready-made functions called the <code>standard library</code>. <code>import math</code> loads the maths module; its functions are then reached with <code>dot notation</code>: <code>math.sqrt(144)</code>, <code>math.floor(7.8)</code>, and the constant <code>math.pi</code>. The dot matters: the bare name <code>sqrt</code> is unknown until you import in the from-style.",
        "<code>from math import sqrt, ceil</code> copies those names directly into your program, so you write <code>sqrt(2)</code> with no prefix — shorter, but riskier: if you define your own <code>sqrt</code> later, it silently replaces the imported one. The style rule: use <code>import module</code> for heavy use of a module, and <code>from module import name</code> when you need one or two specific names. Either way the code you call was tested by thousands of programmers before you — reach for it instead of rewriting it.",
        "The tour worth memorising for the exam: <code>math</code> (roots, powers, floor, ceil, pi), <code>statistics</code> (mean, median, stdev — chapter 10 uses it in earnest), <code>random</code> (dice rolls and simulations), <code>csv</code> (spreadsheet-style data), and <code>turtle</code> (beginner drawings). Every one of these ships with Python itself, so nothing needs installing before your first <code>import</code>. You are not expected to memorise every function — knowing which module to reach for is the skill being tested.",
        "Your own files are modules too. Save your helper functions in <code>utils.py</code>; in another file in the same folder, write <code>import utils</code> and call <code>utils.cm_to_inch(254)</code>. This is how a project grows: one file per concern, sharing code through imports instead of copy-paste. For the exam, remember that a module is imported by its file name without the .py part, and the file must sit in the same folder (or on the module path).",
        "Board tip: MCQs check exact spelling — <code>import math</code> then <code>math.sqrt(x)</code>, or <code>from math import sqrt</code> then plain <code>sqrt(x)</code>. Mixing the two styles (importing math but calling a bare <code>sqrt(x)</code>) raises <code>NameError</code>, a favourite distractor. When an MCQ shows a bare call, ask first: was this name imported with from, or only through the module name? Note that our worked examples avoid <code>random</code> on purpose, so every output shown here is reproducible when you revise."
      ],
      codeExamples: [
        {
          title: "import and dot notation",
          code: String.raw`import math

print(math.sqrt(144))
print(math.pi)
print(math.floor(7.8))`,
          output: "12.0\n3.141592653589793\n7",
          explain: "The module name prefixes every function. sqrt always returns a float, pi is a stored constant, and floor chops 7.8 down to the whole number 7."
        },
        {
          title: "from-import copies names in",
          code: String.raw`from math import sqrt, ceil

print(sqrt(2))
print(ceil(3.2))`,
          output: "1.4142135623730951\n4",
          explain: "The imported names are used bare, without the math. prefix; ceil rounds 3.2 up to 4, the opposite of floor."
        },
        {
          title: "A tiny calculation with a module constant",
          code: String.raw`import math

r = 7
area = math.pi * r * r
print(round(area, 2))`,
          output: "153.94",
          explain: "math.pi keeps full precision through the calculation; round is applied once, only at reporting time."
        }
      ],
      keyTerms: [
        { term: "module", def: "A file of ready-made functions and constants that can be imported by name." },
        { term: "standard library", def: "The large collection of modules that ships with Python itself." },
        { term: "import", def: "The statement that loads a module, e.g. import math." },
        { term: "from-import", def: "Importing specific names directly, e.g. from math import sqrt." },
        { term: "dot notation", def: "Reaching a module's members with a dot, as in math.sqrt(144)." }
      ],
      misconceptions: [
        { wrong: "import math runs all of math's functions immediately.", right: "Importing just makes the module's names available. Its functions run only when you call them, like math.sqrt(144)." },
        { wrong: "After from math import sqrt, you can also write math.sqrt(x).", right: "The from-style imports only the named function; the name math itself is not defined unless you also import math." },
        { wrong: "Calling bare sqrt(x) works as long as math was imported at the top.", right: "import math requires the prefix math.sqrt(x); without from math import sqrt, the bare name raises NameError." }
      ],
      check: [
        {
          q: "After import math, which line prints the square root of 144?",
          options: ["print(sqrt(144))", "print(math.sqrt(144))", "print(math.sqrt 144)", "print(sqrt math(144))"],
          answer: 1,
          explain: "With import math, module functions need the math. prefix; the bare name was never defined."
        },
        {
          q: "After from math import floor, what is floor(3.9)?",
          options: ["4", "3", "3.9", "NameError is raised"],
          answer: 1,
          explain: "floor rounds down to the nearest whole number, and the from-import lets it be called without a prefix."
        },
        {
          q: "Your helper functions live in utils.py in the same folder. How do you use them from main.py?",
          options: ["Copy them into main.py — imports only work for the standard library", "import utils, then call utils.function_name()", "from utils import all", "Include utils.py with #include"],
          answer: 1,
          explain: "Any .py file next to your program is importable by its name; its functions are reached with dot notation."
        }
      ]
    },
    {
      id: "algo-searching",
      module: "python-algorithms",
      num: "8.1",
      name: "Searching: Linear & Binary",
      short: "Hunt a value in a list the straightforward way and the halving way — then count the comparisons each one spends.",
      prereqs: ["ds-lists", "fn-defining"],
      objectives: [
        "Write and trace a linear search that returns the index of a target or -1.",
        "Write and trace a binary search on a sorted list, updating low, high and mid.",
        "Count and compare the comparisons both searches spend on the same data.",
        "Explain why binary search requires the precondition that the list is sorted.",
        "Predict the best and worst cases for each search on a given list."
      ],
      notes: [
        "Searching answers one question: at what position does this value sit? The honest, always-works method is <code>linear search</code>: compare the target with element 0, then 1, then 2, and so on, returning the index on a match or −1 at the end. It makes no assumptions about the data, which is its strength; its cost is that a miss forces it to look at every single element.",
        "<code>Binary search</code> demands a price first: the list must be sorted. Then it plays the dictionary game. Look at the middle element: if it equals the target, you are done; if the target is larger, the entire lower half is eliminated at once; if smaller, the upper half goes. Maintain <code>low</code> and <code>high</code> as the current search window, compute <code>mid = (low + high) // 2</code>, and shrink the window until it is empty.",
        "The payoff is enormous. On 1,000,000 sorted values, linear search may need 1,000,000 comparisons, but binary search needs at most about 20, because each comparison halves what remains: 1,000,000 to 500,000 to 250,000, down to 1 in roughly 20 halvings. Twenty questions suffice to find one value among a million — that is the power of halving. It is why the telephone directory, the Urdu dictionary and every database index work the binary way.",
        "The precondition is where marks are won and lost: binary search on an <em>unsorted</em> list does not crash — it silently returns wrong answers or misses values that exist. That silent failure is worse than a crash, so the first question to ask about any binary search code is: who guarantees the list is sorted? In exams, state the precondition explicitly before you trace anything.",
        "Board tip: build a small trace table with columns low, high, mid and nums[mid] for each round. Examiners award method marks for a correct mid computation and window update even when the arithmetic slips at the end. Also know the built-ins: <code>x in data</code> tests membership, and <code>data.index(x)</code> returns the position of the first match, raising <code>ValueError</code> if there is none."
      ],
      codeExamples: [
        {
          title: "Linear search, found and not found",
          code: String.raw`def linear_search(nums, target):
    for i in range(len(nums)):
        if nums[i] == target:
            return i
    return -1

data = [34, 12, 78, 5, 91]
print(linear_search(data, 5))
print(linear_search(data, 50))`,
          output: "3\n-1",
          explain: "The loop checks positions in order; 5 sits at index 3, and 50 is absent, so the sentinel -1 reports failure after all five checks."
        },
        {
          title: "Binary search on a sorted list",
          code: String.raw`def binary_search(nums, target):
    low = 0
    high = len(nums) - 1
    while low <= high:
        mid = (low + high) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1

data = [5, 12, 17, 23, 38, 44, 77]
print(binary_search(data, 23))
print(binary_search(data, 44))`,
          output: "3\n5",
          explain: "For 23 the very first middle element (index 3) matches. For 44 the window shrinks to the right — low becomes 4, and then mid 5 holds 44."
        },
        {
          title: "The built-in helpers",
          code: String.raw`data = [34, 12, 78, 5, 91]
print(5 in data, 50 in data)
print(data.index(78))`,
          output: "True False\n2",
          explain: "in answers presence without giving a position, and index() returns the position of the first match — raising ValueError if there is none."
        }
      ],
      keyTerms: [
        { term: "linear search", def: "Checking a list element by element from the start until the target is found or the list ends." },
        { term: "binary search", def: "Repeatedly halving a sorted list by comparing the target with the middle element." },
        { term: "target", def: "The value a search is looking for." },
        { term: "precondition", def: "A requirement that must hold before an algorithm runs — binary search demands sorted data." },
        { term: "sentinel", def: "A conventional not-found signal, -1, chosen because valid indexes start at 0." }
      ],
      misconceptions: [
        { wrong: "Binary search is always the better search.", right: "Only when the list is already sorted. On unsorted data linear search is the only correct choice, and for one lookup on a tiny list the difference is negligible." },
        { wrong: "Binary search fails politely if the list is unsorted.", right: "It runs silently and can return -1 for a value that exists, or a wrong position — the dangerous kind of bug." },
        { wrong: "Returning -1 for not found is a bug because -1 is a valid index.", right: "As a search result, -1 is a deliberate sentinel: no positive index is valid for failure, so the signal is unambiguous." }
      ],
      check: [
        {
          q: "data = [2, 4, 6, 8, 10, 12]. Binary search for 10 — what index is returned?",
          options: ["4", "5", "3", "2"],
          answer: 0,
          explain: "low 0, high 5, mid 2: 6 < 10, so low becomes 3; then mid 4 and nums[4] = 10 — found at index 4."
        },
        {
          q: "What is the worst case for linear search on a 100-element list?",
          options: ["50 comparisons", "About 7 comparisons", "100 comparisons", "It depends on the values"],
          answer: 2,
          explain: "A miss (or a match at the last position) checks every element once — exactly 100 comparisons."
        },
        {
          q: "A marks register is not sorted. Which search may you use on it?",
          options: ["Binary search only", "Linear search only", "Both work correctly", "Neither"],
          answer: 1,
          explain: "Binary search requires sorted data as a precondition; on unsorted data its answers are unreliable."
        }
      ]
    },
    {
      id: "algo-sorting",
      module: "python-algorithms",
      num: "8.2",
      name: "Sorting Algorithms",
      short: "Three classic sorts traced by hand — bubble, selection, insertion — plus the professional tools sorted() and key=.",
      prereqs: ["algo-searching", "ds-lists"],
      objectives: [
        "Trace bubble sort on a small list, showing the swaps of each pass.",
        "Describe selection sort: select the smallest remaining value, place it at the front.",
        "Describe insertion sort: slide each new element into the sorted part before it.",
        "Distinguish sorted() (returns a new list) from .sort() (sorts in place).",
        "Sort by a custom rule using key=, for example by length or by a record field."
      ],
      notes: [
        "Sorting arranges a list into order, and it matters because order unlocks speed (binary search) and meaning (rankings, toppers, price lists). Python gives you <code>sorted(data)</code> for free, but the board expects you to trace the classics by hand, because they show how in-order is actually achieved — one comparison and one swap at a time. All three classics below share one idea: grow a sorted region until it swallows the whole list.",
        "<code>Bubble sort</code> sweeps the list comparing neighbours; whenever the left one is bigger, they swap. After pass one, the largest value has bubbled to the last position; each later pass ignores one more settled element at the end. At most n − 1 passes finish the job. It is the easiest sort to trace — and among the slowest on big lists, which is exactly why it is a teaching sort.",
        "<code>Selection sort</code> scans the unsorted part for the smallest value and swaps it into the front position, growing a sorted prefix one element per pass. <code>Insertion sort</code> takes the next element and slides it left into its correct place inside the already-sorted prefix — the way you arrange cards in your hand. Selection minimises swaps; insertion is fast when the list is already nearly sorted.",
        "In practice you write two lines: <code>ordered = sorted(data)</code> returns a <em>new</em> sorted list and leaves the original untouched, while <code>data.sort()</code> rearranges the list <em>in place</em> and returns <code>None</code> — so <code>y = data.sort()</code> is a classic bug that quietly stores None in y. Both accept <code>reverse=True</code> for descending order. Choosing between them is a design decision: keep the original when you still need it, sort in place when memory or simplicity matters.",
        "Both also accept <code>key=</code>, a function applied to every element before comparing: <code>sorted(words, key=len)</code> sorts by length instead of alphabetically, and with records, <code>key=score_of</code> ranks students by their score field. The sort is <em>stable</em> — equal keys keep their original relative order, which is why pear stays ahead of kiwi in the output below despite having the same length. Board tip: practise showing each bubble-sort pass as a row of lists; that trace table is the expected exam answer format."
      ],
      codeExamples: [
        {
          title: "Bubble sort, complete",
          code: String.raw`def bubble_sort(nums):
    n = len(nums)
    for i in range(n - 1):
        for j in range(n - 1 - i):
            if nums[j] > nums[j + 1]:
                nums[j], nums[j + 1] = nums[j + 1], nums[j]
    return nums

print(bubble_sort([5, 1, 4, 2, 8]))`,
          output: "[1, 2, 4, 5, 8]",
          explain: "Each outer pass settles one more largest value at the end, so the inner sweep shortens by i each time. After the passes, order is complete."
        },
        {
          title: "sorted() versus .sort()",
          code: String.raw`marks = [72, 91, 66]
ordered = sorted(marks)
marks.sort()
print(ordered)
print(marks)`,
          output: "[66, 72, 91]\n[66, 72, 91]",
          explain: "sorted() built a new list and left marks alone until .sort() rearranged it in place. The difference is invisible here but critical when the original order must survive."
        },
        {
          title: "Sorting by a rule with key=",
          code: String.raw`words = ["pear", "fig", "apple", "kiwi"]
print(sorted(words))
print(sorted(words, key=len))`,
          output: "['apple', 'fig', 'kiwi', 'pear']\n['fig', 'pear', 'kiwi', 'apple']",
          explain: "key=len compares by word length; equal lengths (pear and kiwi) keep their original relative order because the sort is stable — pear was listed first."
        }
      ],
      keyTerms: [
        { term: "bubble sort", def: "Repeatedly comparing neighbours and swapping them if out of order, until no swap is needed." },
        { term: "selection sort", def: "Finding the smallest remaining value and swapping it to the front, one position per pass." },
        { term: "insertion sort", def: "Taking each new element and sliding it left into its place inside the sorted prefix." },
        { term: "in place", def: "Rearranging the original list itself rather than building a new one — what .sort() does." },
        { term: "key function", def: "A function passed as key= that each element is run through before comparing." }
      ],
      misconceptions: [
        { wrong: "sorted(data) rearranges data itself.", right: "It returns a new sorted list and leaves data untouched. Only data.sort() changes the original." },
        { wrong: "y = data.sort() stores the sorted list in y.", right: ".sort() returns None, so y becomes None while data is silently sorted. Use y = sorted(data) instead." },
        { wrong: "Bubble sort is used in real systems because it is famous.", right: "It is famous as a teaching tool; its many swaps make it slow. Real systems use built-in sorts based on faster methods." }
      ],
      check: [
        {
          q: "The list [5, 1, 4, 2, 8] — what does it look like after ONE full pass of bubble sort?",
          options: ["[1, 2, 4, 5, 8]", "[1, 4, 2, 5, 8]", "[1, 4, 5, 2, 8]", "[5, 1, 4, 2, 8]"],
          answer: 1,
          explain: "Pass one swaps 5 with 1, then 5 with 4, then 5 with 2, but not 5 with 8 — leaving [1, 4, 2, 5, 8] with 8 settled at the end."
        },
        {
          q: "data = [3, 1, 2]; y = data.sort(). What is y?",
          options: ["[1, 2, 3]", "[3, 1, 2]", "None", "An error occurs"],
          answer: 2,
          explain: ".sort() sorts in place and returns None, so y captures None."
        },
        {
          q: "sorted(['bb', 'a', 'ccc'], key=len) gives —",
          options: ["['a', 'bb', 'ccc']", "['a', 'ccc', 'bb']", "['bb', 'a', 'ccc']", "['ccc', 'bb', 'a']"],
          answer: 0,
          explain: "The lengths are 2, 1, 3, so ascending by length puts 'a' first and 'ccc' last."
        }
      ]
    },
    {
      id: "algo-recursion",
      module: "python-algorithms",
      num: "8.3",
      name: "Recursion",
      short: "A function that calls itself: base case to stop, recursive case to shrink, and factorial plus Fibonacci traced to the last call.",
      prereqs: ["fn-defining", "fn-parameters"],
      objectives: [
        "Define recursion and identify the base case and recursive case in a function.",
        "Trace factorial(4), showing the chain of calls and the returns.",
        "Explain what happens when the base case is missing (RecursionError).",
        "Trace fib(5) and point out where the same values are recomputed.",
        "State the stack-depth idea: each waiting call occupies a frame until it can finish."
      ],
      notes: [
        "<code>Recursion</code> is a function calling itself to solve a smaller copy of the same problem — like Russian dolls: open one, and a smaller one is inside. Every correct recursive function has exactly two parts. The <code>base case</code> answers the smallest problem directly and stops the process; the <code>recursive case</code> does one small piece of work and delegates the rest to another call with a reduced input.",
        "Factorial is the canonical trace. <code>factorial(n)</code> returns 1 when <code>n == 0</code> (base case), otherwise <code>n * factorial(n - 1)</code>. Calling <code>factorial(4)</code> opens 4 × factorial(3), which opens 3 × factorial(2), and so on down to factorial(0) = 1. The multiplications then collapse on the way back: 1 × 1, then 2 × 1, then 3 × 2, then 4 × 6 = 24. The calls go down before any answer comes up.",
        "Fibonacci shows both the power and the waste. <code>fib(n) = fib(n-1) + fib(n-2)</code> with base cases fib(0) = 0 and fib(1) = 1 mirrors the mathematical definition beautifully — but it recomputes the same values many times: fib(5) evaluates fib(3) twice and fib(2) three times. The tree of calls grows exponentially, which is why this elegant version becomes slow for n beyond roughly 35, even though it always returns correct answers.",
        "Each waiting call occupies a frame on Python's <code>call stack</code>, and the stack has a limited depth — which is why a missing base case is fatal. <code>def boom(n): return boom(n - 1)</code> never stops: calls pile up until Python raises <code>RecursionError: maximum recursion depth exceeded</code>. So the first code-review question for any recursive function is: where exactly is the base case, and does every path reach it?",
        "Board tip: exam questions ask you to show all the calls for factorial(4) or fib(4) — draw the cascade of calls downward, then write the returns upward beside each level. Check the base case first, before any arithmetic, because a wrong base case poisons every level of the trace. And remember fib(6) = 8 under the convention fib(0) = 0 — off-by-one conventions are marked strictly."
      ],
      codeExamples: [
        {
          title: "Factorial: base case plus recursive case",
          code: String.raw`def factorial(n):
    if n == 0:
        return 1
    return n * factorial(n - 1)

print(factorial(0))
print(factorial(5))`,
          output: "1\n120",
          explain: "factorial(5) waits on factorial(4), and so on down to factorial(0) = 1; the multiplications then unwind as 5 × 4 × 3 × 2 × 1 = 120."
        },
        {
          title: "Fibonacci by definition",
          code: String.raw`def fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)

print(fib(6))`,
          output: "8",
          explain: "The two base cases (fib(0) = 0 and fib(1) = 1) stop the branching; the calls fan out and sum back up the tree to 8."
        },
        {
          title: "Recursion you can watch",
          code: String.raw`def countdown(n):
    if n == 0:
        print("Lift off!")
        return
    print(n)
    countdown(n - 1)

countdown(3)`,
          output: "3\n2\n1\nLift off!",
          explain: "Each call prints its own n before delegating the smaller problem; the base case prints the finale and stops the chain."
        }
      ],
      keyTerms: [
        { term: "recursion", def: "A technique where a function calls itself on a smaller version of the problem." },
        { term: "base case", def: "The smallest input, answered directly without further calls — what makes recursion stop." },
        { term: "recursive case", def: "The part of the function that does one step of work and calls itself on reduced input." },
        { term: "call stack", def: "The structure that records one frame per waiting function call." },
        { term: "RecursionError", def: "The error Python raises when calls exceed the maximum stack depth — the signature of a missing base case." }
      ],
      misconceptions: [
        { wrong: "A recursive function without a base case will still stop for small inputs.", right: "No base case means no stopping condition at any size; the calls pile up until RecursionError, whatever the starting n." },
        { wrong: "Recursion is always faster than a loop.", right: "Each call costs stack space and time; the double-recursion fib is far slower than a simple loop computing the same sequence." },
        { wrong: "factorial(0) is an error case the base clause merely tolerates.", right: "0! = 1 by definition — it is the intended base case that makes the whole recursion terminate correctly." }
      ],
      check: [
        {
          q: "def f(n): if n == 0: return 1; return n * f(n - 1) — what is f(4)?",
          options: ["10", "24", "64", "Infinite recursion"],
          answer: 1,
          explain: "The calls unwind as 4 × 3 × 2 × 1 × 1 = 24; the base case n == 0 supplies the final 1."
        },
        {
          q: "With fib(0) = 0 and fib(1) = 1, what is fib(5)?",
          options: ["5", "8", "13", "15"],
          answer: 0,
          explain: "The sequence is 0, 1, 1, 2, 3, 5 — the value at position 5 is 5."
        },
        {
          q: "What is missing if a recursive function never reaches its base case?",
          options: ["A return value", "A parameter", "A stopping condition, so calls continue until RecursionError", "An import"],
          answer: 2,
          explain: "Without a reachable base case every call spawns another; the stack fills and Python raises RecursionError."
        }
      ]
    },
    {
      id: "algo-efficiency",
      module: "python-algorithms",
      num: "8.4",
      name: "Algorithmic Thinking",
      short: "Think in steps, not seconds: best and worst cases, halving growth, and choosing the data structure that does the heavy lifting.",
      prereqs: ["algo-searching", "algo-sorting"],
      objectives: [
        "Count the steps a loop performs and describe how the count grows with input size n.",
        "Distinguish the best, average and worst case of a search.",
        "Explain why doubling the data adds only about one step to a halving algorithm.",
        "Choose between a list and a set for membership testing, with justification.",
        "Estimate an answer with rough numbers before writing any code."
      ],
      notes: [
        "Two algorithms can both be correct while one takes a million steps and the other twenty. <code>Algorithmic thinking</code> means predicting that difference before running anything: count the <code>steps</code> — comparisons, assignments, loop passes — as a function of the input size <code>n</code>. A loop over <code>n</code> items does about <code>n</code> steps; a loop inside a loop does about <code>n × n</code>; repeated halving does only about <code>log₂(n)</code> steps.",
        "Searches have three famous answers. <code>Best case</code>: the target sits first, and linear search finishes in 1 comparison. <code>Worst case</code>: the target is absent or last — all <code>n</code> comparisons. <code>Average case</code>: about <code>n/2</code>. Binary search's worst case on <code>n</code> sorted items is about <code>log₂(n)</code> + 1: a million items need roughly 20 comparisons, and doubling the data adds only one more. That is why sorted structure beats raw speed.",
        "You can feel the halving: from 100, repeated halving to 1 takes 6 steps (100, 50, 25, 12, 6, 3, 1); from 1,000 it takes 9. Grow the data a thousandfold and the step count grows by three — this flat growth is what makes big systems possible. Contrast a nested loop over the same data: 1,000 items mean 1,000,000 inner steps, and doubling the data quadruples the work.",
        "Choosing the right <code>data structure</code> is half of efficiency. Checking whether roll number 4471 is enrolled against a 50,000-element list scans up to 50,000 values every time; against a <code>set</code>, the same question is answered in a handful of hash steps, however big the register. Decide by the dominant operation: frequent membership tests want a set, ordered processing and position access want a list, key-based lookup wants a dictionary.",
        "Estimation closes the loop: before coding, rough the numbers out — 50,000 records at 10 checks per second is 500,000 comparisons a second, which will crawl, so use a set. The skill examiners probe is reasoning about <em>growth</em>, not naming formulas: given two loops, say which scales worse and why, with a concrete count for a stated n. Practise producing the counts, not just the adjectives."
      ],
      codeExamples: [
        {
          title: "Counting the real comparisons",
          code: String.raw`def linear_steps(nums, target):
    steps = 0
    for i in range(len(nums)):
        steps = steps + 1
        if nums[i] == target:
            return steps
    return steps

def binary_steps(nums, target):
    low, high = 0, len(nums) - 1
    steps = 0
    while low <= high:
        steps = steps + 1
        mid = (low + high) // 2
        if nums[mid] == target:
            return steps
        elif nums[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return steps

data = list(range(1, 101))
print(linear_steps(data, 100))
print(binary_steps(data, 100))`,
          output: "100\n7",
          explain: "The worst-case target 100 costs linear search 100 comparisons but binary search only 7 — the halving window reaches it in log-style steps."
        },
        {
          title: "Halving growth you can count",
          code: String.raw`def halving_steps(n):
    total = 0
    while n > 1:
        total = total + 1
        n = n // 2
    return total

print(halving_steps(100))
print(halving_steps(1000))`,
          output: "6\n9",
          explain: "100 needs 6 halvings to reach 1, and 1000 needs 9. Multiplying the data by 10 adds only about 3 steps — that is logarithmic growth."
        },
        {
          title: "Best and worst for the same search",
          code: String.raw`def linear_search(nums, target):
    for i in range(len(nums)):
        if nums[i] == target:
            return i + 1
    return len(nums)

data = [7, 3, 9, 1, 8]
print(linear_search(data, 7))
print(linear_search(data, 8))
print(linear_search(data, 100))`,
          output: "1\n5\n5",
          explain: "The first position is the best case (1 comparison); the last element and a total miss are the worst case (5 comparisons on this 5-item list)."
        }
      ],
      keyTerms: [
        { term: "step count", def: "The number of basic operations an algorithm performs, counted against input size." },
        { term: "best case", def: "The luckiest input — for linear search, the target at position 0." },
        { term: "worst case", def: "The unluckiest input — target absent or last — used for performance guarantees." },
        { term: "average case", def: "The expected cost over all inputs — about n/2 comparisons for linear search." },
        { term: "logarithmic growth", def: "Growth like log₂(n): doubling the data adds only about one step." }
      ],
      misconceptions: [
        { wrong: "A faster computer will make a slow algorithm acceptable.", right: "Hardware gives a constant speed-up, while algorithmic growth multiplies with the data. A linear scan still drowns as n grows, whatever the CPU." },
        { wrong: "The best case is what matters when promising performance.", right: "Users hit the worst case — missing values, last elements. Guarantees are stated in worst-case or average-case terms." },
        { wrong: "Fewer lines of code means a faster program.", right: "Step count, not line count, decides speed; a compact nested loop can do a million times more work than a longer single loop." }
      ],
      check: [
        {
          q: "Worst-case comparisons for linear search on 200 items?",
          options: ["100", "About 8", "200", "400"],
          answer: 2,
          explain: "A miss checks every element exactly once — 200 comparisons."
        },
        {
          q: "About how many comparisons does binary search need on 1,000,000 sorted items?",
          options: ["1,000,000", "About 500,000", "About 20", "About 1,000"],
          answer: 2,
          explain: "Each comparison halves the window; 2 to the power 20 is just over a million, so roughly 20 comparisons suffice."
        },
        {
          q: "An app asks 'is this roll number enrolled?' millions of times on a 50,000-student register. Best structure?",
          options: ["A list, scanned each time", "A set, for near-instant membership tests", "A tuple of names", "One long string of roll numbers"],
          answer: 1,
          explain: "The dominant operation is membership testing, and sets answer it in near-constant time regardless of register size."
        }
      ]
    },
    {
      id: "ex-error-types",
      module: "python-exceptions",
      num: "9.1",
      name: "Error Types",
      short: "Three failure families — syntax, runtime and logical — plus the six runtime exceptions every ICS student must recognise on sight.",
      prereqs: ["py-variables-types", "py-input-output"],
      objectives: [
        "Classify an error from a code snippet as syntax, runtime or logical.",
        "Match NameError, TypeError, ValueError, IndexError, KeyError and ZeroDivisionError to the mistakes that raise them.",
        "Explain why logical errors are the hardest to catch (no crash, no message).",
        "Predict which line raises first when several suspicious lines exist.",
        "Fix common runtime errors with one-line changes."
      ],
      notes: [
        "Errors come in three families, and telling them apart is the first debugging skill. A <code>syntax error</code> breaks Python's grammar — a missing colon, an unclosed bracket — and the program never starts; the shell points at the offending line before running anything. A <code>runtime error</code> (an <code>exception</code>) passes the grammar check but explodes mid-run: dividing by zero, indexing past the end. A <code>logical error</code> is the sneakiest: the program runs to completion and prints a confidently wrong answer.",
        "Learn the runtime gallery by trigger. <code>NameError</code>: a name that does not exist — usually a typo like <code>print(nam)</code> instead of <code>name</code>. <code>TypeError</code>: incompatible types combined, as in <code>'5' + 5</code>. <code>ValueError</code>: the type is acceptable but the value is impossible — <code>int('abc')</code> or <code>int('3.5')</code>. Notice how precisely the messages describe the offence; read them fully before touching the code.",
        "Collection mistakes get their own pair. <code>IndexError</code>: a list position that does not exist — <code>[1, 2, 3][3]</code> asks for a fourth element. <code>KeyError</code>: a dictionary key that was never added — <code>marks['Umar']</code> on a dictionary without Umar. And the arithmetic classic, <code>ZeroDivisionError</code>: <code>10 / 0</code>, or dividing by a variable that happened to hold 0. Each of the six has a signature phrase you will meet again in tracebacks and in MCQs.",
        "Logical errors get no message at all — the program's own confidence is the trap. <code>average = sum(marks) // len(marks)</code> runs perfectly and prints 85 instead of 85.67, because integer division threw away the fraction. The only defences are testing against hand-computed answers and careful tracing. That is why examiners call logical errors the hardest class: no traceback, no line number — just a wrong number wearing a right-looking program.",
        "Board tip: MCQs give four lines and ask which raises TypeError — decide by asking what type each operand is, not what the line means. Second favourite: syntax or runtime? If Python refuses to <em>start</em>, it is syntax; if it dies <em>part-way</em> after printing earlier lines, it is runtime. Practise by deliberately breaking tiny programs and reading exactly what Python says in reply."
      ],
      codeExamples: [
        {
          title: "Names and positions",
          code: String.raw`name = "Ahmed"
# print(nam)          # NameError: 'nam' is not defined
print(name)

nums = [1, 2, 3]
# print(nums[3])      # IndexError: list index out of range
print(nums[2])`,
          output: "Ahmed\n3",
          explain: "The commented lines are the accidents: a misspelled name and an index one past the end. The running lines show the corrected forms."
        },
        {
          title: "Types, values and zero",
          code: String.raw`# total = "5" + 5     # TypeError: can only concatenate str to str
total = int("5") + 5
print(total)

# average = 10 / 0    # ZeroDivisionError: division by zero
average = 10 / 2
print(average)`,
          output: "10\n5.0",
          explain: "int('5') converts before adding, so the types agree; dividing by 2 instead of 0 avoids ZeroDivisionError and yields the float 5.0."
        },
        {
          title: "Missing keys handled, not crashed",
          code: String.raw`marks = {"Ali": 88}
# print(marks["Umar"])    # KeyError: 'Umar'
print(marks.get("Umar", "absent"))`,
          output: "absent",
          explain: "Indexing a dictionary by a key it lacks raises KeyError; get() supplies a fallback value instead, keeping the program alive."
        }
      ],
      keyTerms: [
        { term: "syntax error", def: "A grammar mistake that stops the program before it starts." },
        { term: "runtime error", def: "An exception raised while the program is running, crashing it at that line." },
        { term: "logical error", def: "A flaw that lets the program run to the end but produce wrong results." },
        { term: "exception", def: "Python's object signalling a runtime error, carrying a type and a message." },
        { term: "ValueError", def: "Raised when a function gets a value of the right type but impossible meaning, like int('abc')." },
        { term: "IndexError", def: "Raised when a sequence is indexed past its last element." }
      ],
      misconceptions: [
        { wrong: "If the program runs and prints something, it is correct.", right: "Logical errors produce confidently wrong answers with no warning message at all — only testing against known answers reveals them." },
        { wrong: "int('3.5') converts to 3.", right: "int() accepts only whole-number text; '3.5' raises ValueError. Convert with float('3.5') first, then int() if needed." },
        { wrong: "NameError means a variable has the wrong type.", right: "NameError means the name does not exist at all — usually a spelling mistake. Type mismatches raise TypeError." }
      ],
      check: [
        {
          q: "print('5' + 5) raises —",
          options: ["ValueError", "TypeError", "SyntaxError", "It prints 55"],
          answer: 1,
          explain: "Both values exist; their types cannot be combined, which is exactly a TypeError."
        },
        {
          q: "nums = [1, 2, 3]. Which line raises IndexError?",
          options: ["nums[0]", "nums[2]", "nums[3]", "nums[-1]"],
          answer: 2,
          explain: "Valid indexes run from 0 to 2; index 3 asks for a fourth element. Note nums[-1] is legal — it is the last element."
        },
        {
          q: "average = sum([80, 85, 90]) // 3 prints 85 instead of 85.67. This is a —",
          options: ["syntax error", "runtime error", "logical error", "traceback"],
          answer: 2,
          explain: "The program runs without crashing; the integer division silently produces a wrongly-rounded answer — a logical error."
        }
      ]
    },
    {
      id: "ex-try-except",
      module: "python-exceptions",
      num: "9.2",
      name: "try / except / else / finally",
      short: "Catch expected failures with try/except, react with else, clean up with finally, and raise your own errors for bad data.",
      prereqs: ["ex-error-types", "py-while-loops"],
      objectives: [
        "Wrap risky statements in try and handle a specific exception in except.",
        "Explain why except ValueError is preferred over a bare except.",
        "Use else (runs only on success) and finally (runs always) correctly.",
        "Raise ValueError with a custom message to reject invalid data.",
        "Write a validation loop that keeps asking until the input is valid."
      ],
      notes: [
        "Some failures are not bugs but facts of life: users type 'abc' where a number belongs, a denominator turns out to be zero, a record is missing. <code>Exception handling</code> lets the program respond instead of dying. Wrap the risky statements in a <code>try</code> block; if the specified error occurs there, control jumps straight to the matching <code>except</code> clause and the program carries on from after the frame.",
        "Catch <em>specifically</em>: <code>except ValueError:</code> for bad conversions, <code>except ZeroDivisionError:</code> for zero denominators. A bare <code>except:</code> catches everything — including the NameError caused by your own typo — and thereby hides real bugs, which is why the book and every style guide discourage it. One try block may list several except clauses, and Python runs the first one whose exception type matches.",
        "Two optional clauses complete the frame. <code>else</code> runs only when the try block finished with no exception — the all-went-well branch. <code>finally</code> runs <em>always</em>, whether or not an error occurred and even while a value is being returned: it is the place for clean-up messages and bookkeeping. Remember the order — try, then except clauses, then else, then finally — a sequence MCQs love to shuffle.",
        "You can raise errors yourself: <code>raise ValueError('percentage must be 0-100')</code>. This turns silent nonsense into a loud, describable failure that the caller's except can handle. The convention is simple — reuse built-in exception types, usually <code>ValueError</code> for bad values, and put a helpful message inside the brackets. Raising early is a service to whoever uses your function: bad data is stopped at the door with its name attached.",
        "The validation loop ties it together: <code>while True:</code> ask, <code>try</code> to convert, <code>break</code> on success, and in <code>except ValueError</code> print a friendly rejection and loop again. The user then cannot crash the program no matter what they type. Board tip: long questions ask for exactly this pattern — practise writing it end to end, including the else clause that confirms the value only after a valid conversion."
      ],
      codeExamples: [
        {
          title: "One try, many inputs",
          code: String.raw`for text in ["42", "abc", "17"]:
    try:
        n = int(text)
        print(n, "ok")
    except ValueError:
        print(text, "rejected")`,
          output: "42 ok\nabc rejected\n17 ok",
          explain: "int('abc') raises ValueError inside the try, so the except prints the rejection and the loop continues — the program never dies."
        },
        {
          title: "else runs on success, finally always runs",
          code: String.raw`def safe_divide(a, b):
    try:
        result = a / b
    except ZeroDivisionError:
        return "undefined"
    else:
        return result
    finally:
        print("attempt finished")

print(safe_divide(9, 3))
print(safe_divide(9, 0))`,
          output: "attempt finished\n3.0\nattempt finished\nundefined",
          explain: "finally prints before each printed result because it runs while the function is returning; else carried the successful division and except carried the zero case."
        },
        {
          title: "Raising and catching your own rule",
          code: String.raw`def parse_percentage(text):
    value = int(text)
    if value < 0 or value > 100:
        raise ValueError("percentage must be 0-100")
    return value

for entry in ["88", "150", "73"]:
    try:
        print(parse_percentage(entry), "accepted")
    except ValueError as err:
        print("Rejected:", err)`,
          output: "88 accepted\nRejected: percentage must be 0-100\n73 accepted",
          explain: "150 is a valid int but breaks the range rule, so the function raises with its own message; the caller's except reports it and the loop moves on."
        }
      ],
      keyTerms: [
        { term: "try block", def: "The suite of risky statements whose exceptions you want to catch." },
        { term: "except clause", def: "The handler for a named exception type, run only when that exception occurs." },
        { term: "else clause", def: "The suite that runs only when the try block completes without any exception." },
        { term: "finally clause", def: "The suite that runs on every path — success, handled error, even during return." },
        { term: "raise", def: "The statement that triggers an exception yourself, usually with a message." }
      ],
      misconceptions: [
        { wrong: "try/except repairs the failing statement so it can still succeed.", right: "The failed statement is skipped — handling decides what happens next; it does not make the failed operation succeed." },
        { wrong: "finally runs only when no exception occurred.", right: "finally runs on every path — success, handled error, even during a return — which is why it is used for clean-up." },
        { wrong: "A bare except is the safest because it catches everything.", right: "It also swallows typos and programming bugs like NameError, hiding them. Catch the specific exceptions you expect." }
      ],
      check: [
        {
          q: "In try/except/else/finally, when does the else suite run?",
          options: ["Always", "Only when an exception occurred", "Only when the try block finished with no exception", "Before the try block"],
          answer: 2,
          explain: "else is the success branch — it is skipped the moment any exception is raised in the try block."
        },
        {
          q: "safe_divide has a finally clause and is called twice. How many times does its message print?",
          options: ["0", "1", "2", "4"],
          answer: 2,
          explain: "finally executes on every call, success or failure — once per call, twice in total."
        },
        {
          q: "Why prefer except ValueError over a bare except?",
          options: ["It is faster", "It also fixes the error", "It catches only the expected problem and lets real bugs surface", "Bare except is illegal syntax"],
          answer: 2,
          explain: "A bare except hides every mistake, including your own typos; naming the exception keeps unexpected bugs visible."
        }
      ]
    },
    {
      id: "ex-debugging",
      module: "python-exceptions",
      num: "9.3",
      name: "Debugging & Tracebacks",
      short: "Read tracebacks bottom-up, interrogate your program with print-debugging, and recognise the classic bug patterns on sight.",
      prereqs: ["ex-error-types", "py-for-loops"],
      objectives: [
        "Read a traceback from the bottom line upward and name the error type and message.",
        "Use temporary print() statements to localise a bug, then remove them.",
        "Apply the rubber-duck method: explain the code line by line aloud.",
        "Recognise and fix off-by-one loop errors and integer-division surprises.",
        "Follow a systematic routine: reproduce, isolate with one change, fix, re-test."
      ],
      notes: [
        "A <code>traceback</code> is Python's accident report, and it is read bottom-up. The last line names the error type and message — start there. The lines above walk back through the calls, each showing a file and a line number. Visit the reported line of <em>your</em> code, but remember the true mistake is often a line or two earlier: the crash site is where the damage shows, not always where it was caused.",
        "<code>print-debugging</code> is the everyday tool of professionals, whatever the jokes say. Place temporary <code>print()</code> statements at checkpoints — before the loop, inside it, after it — printing the values you assume. Run, compare what <em>is</em> with what you <em>assumed</em>, and the gap locates the bug. Then halve the distance: put a print between the last good and the first bad checkpoint. Remove the prints when you are done.",
        "Add the method: reproduce the bug every single time, change <em>one</em> thing, re-test, repeat. Random edits that seem to fix it leave hidden versions of the same bug behind. The <code>rubber-duck</code> technique complements this: explain your code line by line aloud to a duck, or a patient sibling — narrating forces you to say what each line <em>actually</em> does, and the mismatch with your intention usually jumps out mid-sentence.",
        "Learn the repeat offenders. <code>Off-by-one</code>: <code>range(len(nums) + 1)</code>, or <code>nums[i + 1]</code> inside a loop that already runs to the end — the classic IndexError. Integer division <code>//</code> written where true division <code>/</code> was meant — silently truncated results. Assignment <code>=</code> where comparison <code>==</code> was meant. Mutating a list while looping over it, which skips elements. Each has a signature smell: off-by-one crashes at the boundary, and // gives suspiciously round answers.",
        "Board tip: the practical exam hands you buggy programs worth marks for fixes, not rewrites. Protocol: read the traceback or the wrong output, state the expectation aloud — this should print 360 — trace the relevant lines by hand, apply the smallest possible fix, then re-run with the original data <em>and</em> one new test case. Rewriting working-looking code from scratch usually loses marks and imports new bugs."
      ],
      codeExamples: [
        {
          title: "print-debugging in action",
          code: String.raw`def total_price(prices, discount):
    total = 0
    for p in prices:
        total = total + p
    print("DEBUG total before discount:", total)
    final = total - discount
    print("DEBUG final:", final)
    return final

print(total_price([100, 250, 50], 40))`,
          output: "DEBUG total before discount: 400\nDEBUG final: 360\n360",
          explain: "The checkpoints confirm the loop total (400) and the subtraction (360). Once trusted, the DEBUG lines are deleted — they were scaffolding."
        },
        {
          title: "The off-by-one pattern, fixed",
          code: String.raw`nums = [10, 20, 30]
# Buggy:  for i in range(len(nums)): print(nums[i + 1])  -> IndexError
for i in range(len(nums)):
    print(nums[i])`,
          output: "10\n20\n30",
          explain: "With i reaching 2, nums[i + 1] would ask for index 3 of a 3-element list. Looping exactly over valid indexes keeps every access inside."
        },
        {
          title: "A logical bug you can only catch by testing",
          code: String.raw`marks = [80, 85, 90]
average = sum(marks) // len(marks)
print(average)
average = sum(marks) / len(marks)
print(average)`,
          output: "85\n85.0",
          explain: "// silently truncates the fraction — the program runs but reports 85. Testing against the hand-computed 85.67 exposes the wrong operator."
        }
      ],
      keyTerms: [
        { term: "traceback", def: "Python's report of where an exception happened: the calls taken and the final error line." },
        { term: "print-debugging", def: "Inserting temporary print() statements to inspect values and narrow down a bug." },
        { term: "rubber-duck debugging", def: "Explaining your code aloud, line by line, to expose the gap between intention and reality." },
        { term: "off-by-one error", def: "A loop or index that runs one step too far or stops one step short." },
        { term: "reproduce", def: "Re-creating a bug reliably every time — step one of any serious debugging session." }
      ],
      misconceptions: [
        { wrong: "The line number in a traceback always points at the buggy line.", right: "It points where the error surfaced; the cause may be earlier — for example a wrong value computed long before the crashing line used it." },
        { wrong: "Real programmers only use debuggers; print-debugging is amateur.", right: "Temporary prints are a standard, respected technique — quick, universal and often the fastest way to localise a bug." },
        { wrong: "If the fix works once, debugging is done.", right: "Re-run the original failing case plus a fresh test; untested fixes regularly break a second path or reintroduce the bug." }
      ],
      check: [
        {
          q: "Which part of a traceback do you read first?",
          options: ["The first line", "The last line — the error type and message", "The middle lines", "Only the file names"],
          answer: 1,
          explain: "The final line names the exception; the earlier lines then supply the route your code took to get there."
        },
        {
          q: "for i in range(len(nums) + 1): print(nums[i]) typically raises —",
          options: ["ValueError", "TypeError", "IndexError at the last iteration", "Nothing — it prints the list twice"],
          answer: 2,
          explain: "The range runs one step too far, so the final access uses an index equal to the list length, which does not exist."
        },
        {
          q: "Which debugging routine is most likely to find the bug without creating new ones?",
          options: ["Change several things at once and keep what helps", "Rewrite the whole program", "Reproduce the bug, change one thing, re-test, repeat", "Delete the failing feature"],
          answer: 2,
          explain: "One change per test isolates cause and effect; multiple simultaneous edits make it impossible to know what actually worked."
        }
      ]
    },
    {
      id: "da-records",
      module: "python-data-analysis",
      num: "10.1",
      name: "Data as Records",
      short: "Turn raw comma-separated text into lists of dictionaries — the record structure behind every CSV file.",
      prereqs: ["ds-nested", "py-strings"],
      objectives: [
        "Explain the CSV idea: one line per record, commas between fields, a header naming columns.",
        "Split a line with split(',') and match each part to its field in the header.",
        "Build a list of dictionaries from CSV-style lines, converting numeric fields with int() or float().",
        "Explain why '88' and 88 behave differently and when conversion must happen.",
        "Read a chosen field such as records[2]['marks'] from a built record list."
      ],
      notes: [
        "Analysis begins with data shaped like a spreadsheet: each <code>record</code> is one entity (a student, a sale), each <code>field</code> one attribute (name, marks, city). The universal text format for this is <code>CSV</code> — comma-separated values: one line per record, fields between commas, and usually a header line naming the columns. Your board data questions are exactly this, and Python has no built-in spreadsheet — you build the records yourself.",
        "The workhorse is <code>split()</code>: <code>'Ayesha,88,Lahore'.split(',')</code> returns <code>['Ayesha', '88', 'Lahore']</code>. The first line of the file, <code>lines[0].split(',')</code>, yields the header — the field names in column order. Notice that every piece, including '88', arrives as a string of text. Beware: split() does <em>not</em> trim spaces, so 'Ayesha, 88' produces ' 88' with a leading space, which matters the moment you try to convert that text to a number.",
        "Building records: skip the header, split each remaining line, and assemble a dictionary mapping field names to values. Critically, convert numeric fields — <code>int(parts[1])</code> for marks — because split() only ever produces strings. The finished structure, a <code>list of dictionaries</code>, is chapter 6's nested data doing real work: from then on the file behaves like a table you can query in Python — loop over it, index it as <code>records[0]['marks']</code>, extend it, sort it.",
        "Why does the conversion matter so much? Because <code>'88' + 10</code> is a TypeError, and even where strings behave politely they sort wrongly: as strings, '9' comes after '88' because the character '9' beats '8'. Marks must be <code>int</code> or <code>float</code> before any mean, median or top-k logic can be trusted. Convert once, at load time, and everything downstream stays clean.",
        "Board tip: exam papers hand you three or four CSV-style lines and ask for the record structure or a specific field. Write the header mapping first — column 0 is the name, column 1 the marks — then the loop. And when a value refuses to convert, chapter 9's toolkit applies: wrap <code>int(parts[1])</code> in try/except and decide the policy, either skip that record or stop with a clear message."
      ],
      codeExamples: [
        {
          title: "The header line names the columns",
          code: String.raw`lines = [
    "name,marks,city",
    "Ayesha,88,Lahore",
    "Bilal,72,Multan",
]
header = lines[0].split(",")
print(header)`,
          output: "['name', 'marks', 'city']",
          explain: "split(',') cuts the line at every comma into a list of strings — here the field names, in column order."
        },
        {
          title: "From lines to records, with conversion",
          code: String.raw`lines = [
    "name,marks,city",
    "Ayesha,88,Lahore",
    "Bilal,72,Multan",
]
records = []
for line in lines[1:]:
    parts = line.split(",")
    records.append({"name": parts[0], "marks": int(parts[1]), "city": parts[2]})

print(records[0]["name"], records[0]["marks"] + 10)
print(len(records))`,
          output: "Ayesha 98\n2",
          explain: "marks was converted with int(), so marks + 10 is the sum 98 — with the raw string '88' this line would have been a TypeError."
        },
        {
          title: "Converting decimal fields",
          code: String.raw`raw = "91.5"
marks = float(raw)
print(marks, type(marks))
print(marks + 0.5)`,
          output: "91.5 <class 'float'>\n92.0",
          explain: "float() turns the text '91.5' into a real number, proven by the clean arithmetic that follows. type() shows the conversion took hold."
        }
      ],
      keyTerms: [
        { term: "record", def: "All the data about one entity — one row of a table, stored as a dictionary." },
        { term: "field", def: "One attribute of a record, such as name or marks." },
        { term: "CSV", def: "Comma-separated values: a text format with one record per line and commas between fields." },
        { term: "split()", def: "The string method that cuts a line at a separator and returns the pieces as a list." },
        { term: "type conversion", def: "Turning text into numbers with int() or float() so the data can be computed with." }
      ],
      misconceptions: [
        { wrong: "Numbers in a CSV file are already numbers in Python.", right: "Everything read from text is a string; '88' must pass through int() before any arithmetic. Convert at load time." },
        { wrong: "split(',') automatically cleans spaces around fields.", right: "It splits only at commas: 'Ayesha, 88' yields ' 88' with a leading space. Strip, or keep the data tidy at the source." },
        { wrong: "A list of dictionaries is a 2D list.", right: "A 2D list stores values by numeric position; a list of dicts stores labelled fields by key. They solve different shapes of problem." }
      ],
      check: [
        {
          q: "'Ali,88,Lahore'.split(',') returns —",
          options: ["['Ali', '88', 'Lahore']", "('Ali', '88', 'Lahore')", "['Ali,88,Lahore']", "['Ali', 88, 'Lahore']"],
          answer: 0,
          explain: "split() always returns a list of strings — the number stays text until it is converted."
        },
        {
          q: "Why convert the marks field with int() before analysis?",
          options: ["To save memory", "Because string numbers cannot be summed, averaged or correctly compared", "Because dictionaries require numbers", "To remove spaces"],
          answer: 1,
          explain: "Arithmetic on '88' raises TypeError, and string comparison would rank '9' above '88' — conversion makes the data numerically meaningful."
        },
        {
          q: "With records built as in the lesson, which line reads the city of the second record?",
          options: ["records[1].city", "records['city'][1]", "records[1]['city']", "records[2]['city']"],
          answer: 2,
          explain: "Index the list to choose the record (1 is the second), then read the field by its key."
        }
      ]
    },
    {
      id: "da-statistics",
      module: "python-data-analysis",
      num: "10.2",
      name: "Statistics with the stdlib",
      short: "Mean, median, extremes and spread — computed by hand to understand them, then confirmed with the statistics module.",
      prereqs: ["da-records", "fn-modules"],
      objectives: [
        "Compute mean, median, min, max and range by hand and verify each with Python.",
        "Explain when the median is the fairer summary than the mean (outliers).",
        "Compute variance as the average squared distance from the mean.",
        "Build a frequency table with the dictionary counting pattern.",
        "Apply round() only at reporting time and explain why."
      ],
      notes: [
        "Five hundred marks tell a story no one can hear; three numbers can. The <code>mean</code> is the total divided by the count — the fair share. The <code>median</code> is the middle value after sorting, so half the data lies below and half above; with an even count, average the two middle values. <code>min</code> and <code>max</code> give the boundaries, and the <code>range</code> (max − min) gives a first measure of spread.",
        "Compute them by hand first — it is examinable and it builds judgement. Mean of [62, 91, 78, 85, 70]: the total is 386 over 5, giving 77.2. Median: sort to [62, 70, 78, 85, 91] and take the middle, 78. Only when the recipe is muscle memory does the module version make sense: <code>statistics.mean(data)</code>, <code>statistics.median(data)</code>, <code>min(data)</code>, <code>max(data)</code> — one line each, no loop required.",
        "Mean and median disagree when data is skewed. Marks of [40, 45, 50, 55, 300]: the mean is 98 — higher than four of the five students — while the median stays an honest 50. One extreme value, an <code>outlier</code>, drags the mean but barely moves the median, which is why income statistics in the news quote medians. Exam rule: when an outlier is present, report the median, or at least mention it.",
        "Two datasets can share a mean and differ wildly in scatter: [58, 60, 62] and [20, 60, 100] both average 60. <code>Variance</code> measures this: the average of the squared distances from the mean — for [2, 4, 6] it is ((−2)² + 0² + 2²) ÷ 3, about 2.67. Its square root, the <code>standard deviation</code>, comes back into the data's own units. Compute the variance by hand once, then let <code>statistics.pvariance</code> and <code>statistics.pstdev</code> do the chore.",
        "Frequency tables answer the question 'which values occur how often?': loop the data and count with <code>counts[g] = counts.get(g, 0) + 1</code> — chapter 6's dictionary pattern doing statistics. Board tip: long questions ask for the program and its output, so show the formula (mean = total ÷ n), then the Python line, then the printed result — and round only for display with <code>round(value, 2)</code>, keeping full precision inside the calculation."
      ],
      codeExamples: [
        {
          title: "By hand, then by module",
          code: String.raw`import statistics

data = [7, 8, 9, 10, 6]
total = 0
for x in data:
    total = total + x
mean = total / len(data)
print(mean)
print(statistics.mean(data))
print(statistics.median(data))`,
          output: "8.0\n8\n8",
          explain: "The hand loop prints 8.0 because true division always yields a float; statistics.mean returns the exact mean as the int 8, and the median of sorted [6, 7, 8, 9, 10] is also 8."
        },
        {
          title: "Extremes, range and mean",
          code: String.raw`import statistics

data = [62, 91, 78, 85, 70]
print(min(data), max(data))
print(max(data) - min(data))
print(statistics.mean(data))`,
          output: "62 91\n29\n77.2",
          explain: "min and max bound the data; their difference 29 is the range; the total 386 over 5 students gives the mean 77.2."
        },
        {
          title: "Spread: variance step by step",
          code: String.raw`data = [2, 4, 6]
mean = sum(data) / len(data)
total = 0
for x in data:
    total = total + (x - mean) ** 2
variance = total / len(data)
print("mean:", mean)
print("variance:", round(variance, 2))`,
          output: "mean: 4.0\nvariance: 2.67",
          explain: "The distances from the mean are −2, 0 and 2; squared (4, 0, 4) and averaged over 3 values, the variance is 8/3 ≈ 2.67 — rounded only for display."
        }
      ],
      keyTerms: [
        { term: "mean", def: "The total of the values divided by how many there are." },
        { term: "median", def: "The middle value of sorted data; the average of the two middle values when the count is even." },
        { term: "outlier", def: "An extreme value far from the rest, which drags the mean but not the median." },
        { term: "variance", def: "The average of the squared distances from the mean — a measure of spread." },
        { term: "standard deviation", def: "The square root of variance, back in the data's own units." },
        { term: "frequency table", def: "A count of how often each distinct value occurs." }
      ],
      misconceptions: [
        { wrong: "The mean is always the fairest single summary.", right: "One extreme value can drag the mean far from typical; with outliers present, the median describes the middle honestly." },
        { wrong: "The median can be read off without sorting.", right: "The median is defined by position in sorted order — sort first, then take the middle (or average the middle two)." },
        { wrong: "Variance is a kind of average of the data itself.", right: "Variance averages squared distances from the mean — it measures spread, not level, and its units are squared." }
      ],
      check: [
        {
          q: "statistics.median([7, 3, 9, 1]) returns —",
          options: ["3", "5.0", "7", "9"],
          answer: 1,
          explain: "Sorted: [1, 3, 7, 9]; the even count averages the middle two, (3 + 7) / 2 = 5.0."
        },
        {
          q: "Marks: [40, 45, 50, 55, 300]. Which summary best describes the typical student?",
          options: ["The mean, 98", "The median, 50", "The max, 300", "The range, 260"],
          answer: 1,
          explain: "The single 300 inflates the mean above four of the five students; the median 50 is untouched by the outlier."
        },
        {
          q: "statistics.median([2, 4]) returns —",
          options: ["2", "3.0", "3", "6"],
          answer: 1,
          explain: "The even count averages the two middle values: (2 + 4) / 2 = 3.0 — a float, unlike the whole-number mean."
        }
      ]
    },
    {
      id: "da-reporting",
      module: "python-data-analysis",
      num: "10.3",
      name: "Reporting & Text Charts",
      short: "Deliver the answer: top-k rankings, ASCII bar charts, polished summary lines — and rounding that stays honest.",
      prereqs: ["da-statistics", "algo-sorting", "py-string-formatting"],
      objectives: [
        "Produce a top-k ranking by sorting records with a key function and slicing.",
        "Build an ASCII bar chart where each row prints a label, a bar and a value.",
        "Write a one-line summary sentence combining computed statistics.",
        "Apply honest rounding: full precision while computing, one round at display.",
        "Choose between a table, a ranking and a chart for a given question."
      ],
      notes: [
        "Numbers computed are not numbers communicated. The last mile of analysis is <code>reporting</code>: rank the records (who are the top three?), draw the shape (which day sold most?), and say the conclusion in one sentence a principal could read aloud. A perfectly correct mean buried in bare printouts reads as half an answer. Weak reporting loses marks on otherwise-correct analysis — examiners explicitly look for labelled, readable output in long questions.",
        "Top-k is sorting plus slicing. Sort the records by the field of interest with <code>key=</code>, set <code>reverse=True</code> for descending order, then take the first <code>k</code> with a slice: <code>sorted(scores, key=score_of, reverse=True)[:3]</code>. The key function extracts the field to rank by; the slice does the top part. Stability guarantees that ties keep their original order — worth a mark when a question asks about equal scores.",
        "The ASCII bar chart turns a frequency table into a picture using nothing but strings: each row prints the label, then <code>'*' * count</code>, then the number. Rows align because each occupies its own line, and the eye compares lengths instantly. For big values, scale — one star per 5 units — and <em>say so</em> in the output, because an unscaled chart of 500-item days is useless.",
        "Rounding has an honesty protocol. Compute with full precision; round exactly once, at the moment of display, with <code>round(value, 1)</code> or <code>round(value, 2)</code>. Rounding at every step accumulates error into the answer itself, while showing 87.456789012 pretends a precision the data never had. How many decimals you show is itself a claim about how sure you are. Pick decimals that match the data: whole marks need none, percentages one, averages two.",
        "The summary sentence closes the report: combine your computed values into plain English — <code>'Average: ' + str(round(average, 1))</code> — or print the parts separated by commas. Check that the sentence claims only what the data shows: highest on Wednesday must mean Wednesday actually holds the max. Board tip: the long 'write a program' question usually wants exactly this shape — read, compute, sort, print — so rehearse the whole chain on paper."
      ],
      codeExamples: [
        {
          title: "The top-k ranking",
          code: String.raw`def score_of(record):
    return record["score"]

scores = [
    {"name": "Ayesha", "score": 88},
    {"name": "Bilal", "score": 95},
    {"name": "Sana", "score": 72},
    {"name": "Hamza", "score": 91},
]
top = sorted(scores, key=score_of, reverse=True)[:2]
for s in top:
    print(s["name"], s["score"])`,
          output: "Bilal 95\nHamza 91",
          explain: "reverse=True ranks highest first, and the slice [:2] keeps only the top two — Bilal with 95 and Hamza with 91."
        },
        {
          title: "An ASCII bar chart",
          code: String.raw`sales = {"Mon": 5, "Tue": 3, "Wed": 8}
for day in sales:
    print(day, "*" * sales[day], sales[day])`,
          output: "Mon ***** 5\nTue *** 3\nWed ******** 8",
          explain: "String repetition turns each count into a bar of stars; the label and the number make every row self-explanatory without a legend."
        },
        {
          title: "A summary line with honest rounding",
          code: String.raw`temps = [31, 29, 34, 30, 33]
average = sum(temps) / len(temps)
print("Average:", round(average, 1))
print("Hottest:", max(temps), "Coolest:", min(temps))`,
          output: "Average: 31.4\nHottest: 34 Coolest: 29",
          explain: "The mean keeps full precision through the division and is rounded only once, at printing — 157 over 5 is exactly 31.4."
        }
      ],
      keyTerms: [
        { term: "top-k", def: "The k best records, produced by a descending sort followed by a slice [:k]." },
        { term: "key function", def: "The function passed as key= that extracts the field a sort ranks by." },
        { term: "ASCII bar chart", def: "A text chart where each row shows a label, a bar of repeated characters and the value." },
        { term: "scaling", def: "Compressing large values onto the chart, e.g. one star per 5 units, with the scale stated." },
        { term: "honest rounding", def: "Keeping full precision during calculation and rounding exactly once, for display." }
      ],
      misconceptions: [
        { wrong: "Round every intermediate result to keep the numbers tidy.", right: "Each premature round injects error that the final answer inherits. Keep full precision; round once, for display." },
        { wrong: "A bar chart must print exactly as many stars as units.", right: "Scaling (1 star = 5 units) is standard for large values — as long as the chart states its scale, the picture stays truthful." },
        { wrong: "sorted(data)[:k] gives the top-k directly.", right: "The default sort is ascending, so that gives the smallest k. Use reverse=True before slicing to get the top." }
      ],
      check: [
        {
          q: "'*' * 4 produces —",
          options: ["****", "*4*", "24", "A TypeError"],
          answer: 0,
          explain: "Multiplying a string by an integer repeats it that many times: four stars."
        },
        {
          q: "After sorted(scores, key=score_of, reverse=True), which slice gives the top 3 records?",
          options: ["[3:]", "[:3]", "[-3:]", "[0:0]"],
          answer: 1,
          explain: "Descending order puts the best records first, so the first three elements — [:3] — are the top three."
        },
        {
          q: "average = 157 / 5 is exactly 31.4. Which output line reports it most honestly?",
          options: ["print(int(average)) — 31", "print(average) — 31.4", "print(round(average)) — 31", "print(average // 1) — 31.0"],
          answer: 1,
          explain: "The value is exact, so printing it plainly is the most honest report; rounding or truncating here only hides information."
        }
      ]
    }
  ];
  N.csCurriculumExtra = N.csCurriculumExtra || [];
  N.csCurriculumExtra = N.csCurriculumExtra.concat(TOPICS);
})(window.NERDLYY = window.NERDLYY || {});
