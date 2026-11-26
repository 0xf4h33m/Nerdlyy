/* Nerdlyy CS challenges — Easy tier, part 2 (validated against CPython) */
(function (N) {
  'use strict';
  var ITEMS = [
    {
      id: "easy-036",
      title: "First and Last Letter",
      chapter: "python-io-strings",
      topics: ["slicing", "strings"],
      difficulty: "easy",
      xp: 10,
      brief: "Read one word (at least 2 letters) from input. Print two lines: 'First: <first letter>' and 'Last: <last letter>' using index 0 and index -1. Example: Python gives 'First: P' and 'Last: n'.",
      hint: "word[0] is the first character and word[-1] is the last one.",
      starter: String.raw`# Read the word, print its first and last letter
`,
      tests: [
        { name: "Python", stdin: "Python", expect: "First: P\nLast: n", match: "exact" },
        { name: "Mars", stdin: "Mars", expect: "First: M\nLast: s", match: "exact" },
        { name: "Hidden check", stdin: "Karachi", expect: "First: K\nLast: i", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`word = input()
print("First:", word[0])
print("Last:", word[-1])`
    },
    {
      id: "easy-037",
      title: "Greeting Maker",
      chapter: "python-io-strings",
      topics: ["functions", "strings"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named make_greeting(name) that RETURNS the text 'Hello, <name>!' (with a comma and an exclamation mark). Do not print inside the function — the checker prints what you return. Example: make_greeting('Ayesha') must return Hello, Ayesha!",
      hint: "Return the joined string: 'Hello, ' + name + '!'.",
      starter: String.raw`# Write the function below
def make_greeting(name):
    pass  # replace pass with your code
`,
      tests: [
        { name: "Ayesha and Bilal", stdin: "", expect: "Hello, Ayesha!\nHello, Bilal!", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "Hello, Zainab!", match: "exact", hidden: true,
          probe: String.raw`print(make_greeting("Zainab"))` }
      ],
      probe: String.raw`print(make_greeting("Ayesha"))
print(make_greeting("Bilal"))`,
      solution: String.raw`def make_greeting(name):
    return "Hello, " + name + "!"`
    },
    {
      id: "easy-038",
      title: "Initials",
      chapter: "python-io-strings",
      topics: ["functions", "slicing"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named initials(first, last) that RETURNS the first letter of each name followed by a dot, with no spaces — for example initials('Ayesha', 'Khan') must return A.K. Do not print inside the function.",
      hint: "first[0] and last[0] are the initials; glue the dots on with +.",
      starter: String.raw`# Write the function below
def initials(first, last):
    pass  # replace pass with your code
`,
      tests: [
        { name: "Ayesha Khan and Allama Iqbal", stdin: "", expect: "A.K.\nA.I.", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "Q.A.", match: "exact", hidden: true,
          probe: String.raw`print(initials("Quaid", "Azam"))` }
      ],
      probe: String.raw`print(initials("Ayesha", "Khan"))
print(initials("Allama", "Iqbal"))`,
      solution: String.raw`def initials(first, last):
    return first[0] + "." + last[0] + "."`
    },
    {
      id: "easy-039",
      title: "Repeat Word",
      chapter: "python-io-strings",
      topics: ["functions", "strings"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named repeat_word(word, times) that RETURNS the word repeated 'times' times with no separator between the copies. Example: repeat_word('ha', 3) must return hahaha and repeat_word('ab', 2) must return abab. Do not print inside the function.",
      hint: "Multiplying a string by a whole number repeats it: word * times.",
      starter: String.raw`# Write the function below
def repeat_word(word, times):
    pass  # replace pass with your code
`,
      tests: [
        { name: "ha x3 and ab x2", stdin: "", expect: "hahaha\nabab", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "xxxxx\nyoyoyo", match: "exact", hidden: true,
          probe: String.raw`print(repeat_word("x", 5))
print(repeat_word("yo", 3))` }
      ],
      probe: String.raw`print(repeat_word("ha", 3))
print(repeat_word("ab", 2))`,
      solution: String.raw`def repeat_word(word, times):
    return word * times`
    },
    {
      id: "easy-040",
      title: "Silly Sentence",
      chapter: "python-io-strings",
      topics: ["input", "strings"],
      difficulty: "easy",
      xp: 10,
      brief: "Read an animal and then a food from two lines of input. Print exactly 'The <animal> loves <food>!' with single spaces and an exclamation mark at the end. Example: cat and fish give: The cat loves fish!",
      hint: "Join the pieces with + and remember the spaces around 'loves'.",
      starter: String.raw`# Read an animal and a food, print the silly sentence
`,
      tests: [
        { name: "cat and fish", stdin: "cat\nfish", expect: "The cat loves fish!", match: "exact" },
        { name: "robot and bolts", stdin: "robot\nbolts", expect: "The robot loves bolts!", match: "exact" },
        { name: "Hidden check", stdin: "lion\nberries", expect: "The lion loves berries!", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`animal = input()
food = input()
print("The " + animal + " loves " + food + "!")`
    },
    {
      id: "easy-041",
      title: "Price Formatter",
      chapter: "python-io-strings",
      topics: ["functions", "formatting"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named format_price(p) that RETURNS the price as a string with exactly two decimal places, using an f-string with the :.2f format. Do not print inside the function. Example: format_price(5.5) must return the string 5.50 and format_price(19.999) must return 20.00.",
      hint: "Inside an f-string, {p:.2f} always shows two digits after the dot.",
      starter: String.raw`# Write the function below
def format_price(p):
    pass  # replace pass with your code
`,
      tests: [
        { name: "5.5 and 19.999", stdin: "", expect: "5.50\n20.00", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "7.00\n0.50", match: "exact", hidden: true,
          probe: String.raw`print(format_price(7))
print(format_price(0.5))` }
      ],
      probe: String.raw`print(format_price(5.5))
print(format_price(19.999))`,
      solution: String.raw`def format_price(p):
    return f"{p:.2f}"`
    },
    {
      id: "easy-042",
      title: "Backwards Word",
      chapter: "python-io-strings",
      topics: ["slicing", "strings"],
      difficulty: "easy",
      xp: 10,
      brief: "Read one word from input and print it backwards on one line, using slicing with a step of -1. Example: python becomes nohtyp (and level stays level).",
      hint: "word[::-1] walks through the string from the end to the start.",
      starter: String.raw`# Read the word and print it in reverse
`,
      tests: [
        { name: "python", stdin: "python", expect: "nohtyp", match: "exact" },
        { name: "level", stdin: "level", expect: "level", match: "exact" },
        { name: "Hidden check", stdin: "Karachi", expect: "ihcaraK", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`word = input()
print(word[::-1])`
    },
    {
      id: "easy-043",
      title: "Even or Odd",
      chapter: "python-conditionals",
      topics: ["if-else", "operators"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a whole number from input. If it is even print Exactly this word: Even — otherwise print: Odd. The output is one word per run. Example: 8 gives Even and 7 gives Odd.",
      hint: "A number is even when n % 2 equals 0.",
      starter: String.raw`# Read the number, check the remainder when dividing by 2
`,
      tests: [
        { name: "8", stdin: "8", expect: "Even", match: "exact" },
        { name: "7", stdin: "7", expect: "Odd", match: "exact" },
        { name: "Hidden check", stdin: "0", expect: "Even", match: "exact", hidden: true },
        { name: "Hidden check 2", stdin: "-4", expect: "Even", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
if n % 2 == 0:
    print("Even")
else:
    print("Odd")`
    },
    {
      id: "easy-044",
      title: "Positive, Negative or Zero",
      chapter: "python-conditionals",
      topics: ["if-else", "comparisons"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a whole number from input. Print exactly one word: Positive if it is greater than zero, Negative if it is less than zero, and Zero if it is exactly 0. Example: 5 gives Positive and -3 gives Negative.",
      hint: "Check n > 0 first, then n < 0 with elif, and let else catch zero.",
      starter: String.raw`# Read the number and classify it
`,
      tests: [
        { name: "5", stdin: "5", expect: "Positive", match: "exact" },
        { name: "-3", stdin: "-3", expect: "Negative", match: "exact" },
        { name: "Hidden check", stdin: "0", expect: "Zero", match: "exact", hidden: true },
        { name: "Hidden check 2", stdin: "-100", expect: "Negative", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
if n > 0:
    print("Positive")
elif n < 0:
    print("Negative")
else:
    print("Zero")`
    },
    {
      id: "easy-045",
      title: "Leap Year Check",
      chapter: "python-conditionals",
      topics: ["functions", "logic"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named is_leap(year) that RETURNS True if the year is a leap year and False otherwise. A year is a leap year when it is divisible by 4 but not by 100, OR when it is divisible by 400. Do not print inside the function. Example: is_leap(2024) returns True and is_leap(1900) returns False.",
      hint: "The condition is (year % 4 == 0 and year % 100 != 0) or year % 400 == 0.",
      starter: String.raw`# Write the function below
def is_leap(year):
    pass  # replace pass with your code
`,
      tests: [
        { name: "2024, 1900, 2000, 2023", stdin: "", expect: "True\nFalse\nTrue\nFalse", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "True\nFalse", match: "exact", hidden: true,
          probe: String.raw`print(is_leap(1996))
print(is_leap(2100))` }
      ],
      probe: String.raw`print(is_leap(2024))
print(is_leap(1900))
print(is_leap(2000))
print(is_leap(2023))`,
      solution: String.raw`def is_leap(year):
    if (year % 4 == 0 and year % 100 != 0) or year % 400 == 0:
        return True
    return False`
    },
    {
      id: "easy-046",
      title: "Largest of Three",
      chapter: "python-conditionals",
      topics: ["comparisons", "if-else"],
      difficulty: "easy",
      xp: 10,
      brief: "Read three whole numbers from three lines of input. Print 'Largest: <value>' where value is the biggest of the three. Example: 4, 9, 2 give: Largest: 9 (and -1, -5, -3 give Largest: -1).",
      hint: "Keep a largest variable, start with the first number, and update it whenever you see a bigger one.",
      starter: String.raw`# Read three numbers and find the largest
`,
      tests: [
        { name: "4, 9, 2", stdin: "4\n9\n2", expect: "Largest: 9", match: "exact" },
        { name: "All negative", stdin: "-1\n-5\n-3", expect: "Largest: -1", match: "exact" },
        { name: "Hidden check", stdin: "7\n7\n3", expect: "Largest: 7", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`a = int(input())
b = int(input())
c = int(input())
largest = a
if b > largest:
    largest = b
if c > largest:
    largest = c
print("Largest:", largest)`
    },
    {
      id: "easy-047",
      title: "Pass or Fail",
      chapter: "python-conditionals",
      topics: ["if-else", "comparisons"],
      difficulty: "easy",
      xp: 10,
      brief: "Read exam marks (a whole number) from input. If the marks are 50 or more print exactly: Pass — otherwise print exactly: Fail. Example: 50 gives Pass and 49 gives Fail.",
      hint: "One if with marks >= 50 and an else is enough.",
      starter: String.raw`# Read the marks and decide pass or fail
`,
      tests: [
        { name: "Exactly 50", stdin: "50", expect: "Pass", match: "exact" },
        { name: "Just below", stdin: "49", expect: "Fail", match: "exact" },
        { name: "Hidden check", stdin: "100", expect: "Pass", match: "exact", hidden: true },
        { name: "Hidden check 2", stdin: "0", expect: "Fail", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`marks = int(input())
if marks >= 50:
    print("Pass")
else:
    print("Fail")`
    },
    {
      id: "easy-048",
      title: "Grade Letters",
      chapter: "python-conditionals",
      topics: ["functions", "elif"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named grade(mark) that RETURNS a single letter: A for 80 or more, B for 70 to 79, C for 60 to 69, and F for anything below 60. Do not print inside the function. Example: grade(85) returns A and grade(59) returns F.",
      hint: "Check from 80 downwards with if / elif / else and return the letter in each branch.",
      starter: String.raw`# Write the function below
def grade(mark):
    pass  # replace pass with your code
`,
      tests: [
        { name: "85, 72, 60, 59", stdin: "", expect: "A\nB\nC\nF", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "A\nF", match: "exact", hidden: true,
          probe: String.raw`print(grade(80))
print(grade(0))` }
      ],
      probe: String.raw`print(grade(85))
print(grade(72))
print(grade(60))
print(grade(59))`,
      solution: String.raw`def grade(mark):
    if mark >= 80:
        return "A"
    elif mark >= 70:
        return "B"
    elif mark >= 60:
        return "C"
    else:
        return "F"`
    },
    {
      id: "easy-049",
      title: "Vowel or Consonant",
      chapter: "python-conditionals",
      topics: ["if-else", "strings"],
      difficulty: "easy",
      xp: 10,
      brief: "Read one single lowercase letter from input. If it is a, e, i, o or u print exactly: Vowel — for any other letter print exactly: Consonant. Example: a gives Vowel and k gives Consonant.",
      hint: "The test letter in 'aeiou' is True for vowels.",
      starter: String.raw`# Read one letter and check it against the vowels
`,
      tests: [
        { name: "a", stdin: "a", expect: "Vowel", match: "exact" },
        { name: "k", stdin: "k", expect: "Consonant", match: "exact" },
        { name: "Hidden check", stdin: "e", expect: "Vowel", match: "exact", hidden: true },
        { name: "Hidden check 2", stdin: "z", expect: "Consonant", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`letter = input()
if letter in "aeiou":
    print("Vowel")
else:
    print("Consonant")`
    },
    {
      id: "easy-050",
      title: "Ride Permission",
      chapter: "python-conditionals",
      topics: ["logic", "if-else"],
      difficulty: "easy",
      xp: 10,
      brief: "A ride needs riders to be at least 10 years old AND at least 120 cm tall. Read an age and then a height in cm from two lines of input (both whole numbers). If both conditions are true print exactly: Allowed — otherwise print exactly: Sorry. Example: age 12 with height 130 gives Allowed.",
      hint: "Join the two conditions with and: age >= 10 and height >= 120.",
      starter: String.raw`# Read age and height, check both conditions
`,
      tests: [
        { name: "12 years, 130 cm", stdin: "12\n130", expect: "Allowed", match: "exact" },
        { name: "Too young", stdin: "9\n140", expect: "Sorry", match: "exact" },
        { name: "Hidden check", stdin: "15\n119", expect: "Sorry", match: "exact", hidden: true },
        { name: "Hidden check 2", stdin: "10\n120", expect: "Allowed", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`age = int(input())
height = int(input())
if age >= 10 and height >= 120:
    print("Allowed")
else:
    print("Sorry")`
    },
    {
      id: "easy-051",
      title: "Even Checker",
      chapter: "python-conditionals",
      topics: ["functions", "booleans"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named is_even(n) that RETURNS True when n is even and False when it is odd — a real boolean, not the text 'True'. Do not print inside the function. Example: is_even(4) returns True and is_even(7) returns False.",
      hint: "The expression n % 2 == 0 is already True or False — return it directly.",
      starter: String.raw`# Write the function below
def is_even(n):
    pass  # replace pass with your code
`,
      tests: [
        { name: "is_even(4) and is_even(7)", stdin: "", expect: "True\nFalse", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "True\nTrue", match: "exact", hidden: true,
          probe: String.raw`print(is_even(0))
print(is_even(-2))` }
      ],
      probe: String.raw`print(is_even(4))
print(is_even(7))`,
      solution: String.raw`def is_even(n):
    return n % 2 == 0`
    },
    {
      id: "easy-052",
      title: "Bigger of Two",
      chapter: "python-conditionals",
      topics: ["functions", "comparisons"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named max_of_two(a, b) that RETURNS the larger of the two numbers WITHOUT using the built-in max(). If they are equal, return either one. Do not print inside the function. Example: max_of_two(3, 9) returns 9 and max_of_two(10, 2) returns 10.",
      hint: "Compare with if a >= b: return a, and return b after the if.",
      starter: String.raw`# Write the function below — no max() allowed!
def max_of_two(a, b):
    pass  # replace pass with your code
`,
      tests: [
        { name: "(3, 9) and (10, 2)", stdin: "", expect: "9\n10", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "-5\n6", match: "exact", hidden: true,
          probe: String.raw`print(max_of_two(-5, -9))
print(max_of_two(6, 6))` }
      ],
      probe: String.raw`print(max_of_two(3, 9))
print(max_of_two(10, 2))`,
      solution: String.raw`def max_of_two(a, b):
    if a >= b:
        return a
    return b`
    },
    {
      id: "easy-053",
      title: "Count to Five",
      chapter: "python-loops",
      topics: ["for", "range"],
      difficulty: "easy",
      xp: 10,
      brief: "Use a for loop with range() to print the numbers 1, 2, 3, 4 and 5 — one number per line, in order. The output is exactly five lines.",
      hint: "range(1, 6) produces 1 through 5 — the stop value is not included.",
      starter: String.raw`# Loop and print 1 to 5
`,
      tests: [
        { name: "Basic run", stdin: "", expect: "1\n2\n3\n4\n5", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "1\n2\n3\n4\n5", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`for i in range(1, 6):
    print(i)`
    },
    {
      id: "easy-054",
      title: "Times Table",
      chapter: "python-loops",
      topics: ["for", "range"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a whole number n from input (between 1 and 10). Print its times table from 1 to 10, one line each, in the exact format '<n> x <k> = <result>' with single spaces. Example for n=5, the first line is: 5 x 1 = 5 and the last line is: 5 x 10 = 50",
      hint: "Loop k from 1 to 10 and print with commas — print(n, 'x', k, '=', n * k) gives the single spaces.",
      starter: String.raw`# Read n, print its table from 1 to 10
`,
      tests: [
        { name: "Table of 5", stdin: "5", expect: "5 x 1 = 5\n5 x 2 = 10\n5 x 3 = 15\n5 x 4 = 20\n5 x 5 = 25\n5 x 6 = 30\n5 x 7 = 35\n5 x 8 = 40\n5 x 9 = 45\n5 x 10 = 50", match: "exact" },
        { name: "Table of 3", stdin: "3", expect: "3 x 1 = 3\n3 x 2 = 6\n3 x 3 = 9\n3 x 4 = 12\n3 x 5 = 15\n3 x 6 = 18\n3 x 7 = 21\n3 x 8 = 24\n3 x 9 = 27\n3 x 10 = 30", match: "exact", hidden: true },
        { name: "Hidden check (contains)", stdin: "7", expect: "7 x 8 = 56", match: "contains", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
for k in range(1, 11):
    print(n, "x", k, "=", n * k)`
    },
    {
      id: "easy-055",
      title: "Sum From 1 to N",
      chapter: "python-loops",
      topics: ["for", "accumulators"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a whole number n from input. Add up every number from 1 to n using a loop and print the total on one line with no label. Example: n=10 gives 55 (because 1+2+...+10 = 55).",
      hint: "Start a total at 0 and add every i inside the loop.",
      starter: String.raw`# Read n and add up 1 + 2 + ... + n
`,
      tests: [
        { name: "n = 10", stdin: "10", expect: "55", match: "exact" },
        { name: "n = 1", stdin: "1", expect: "1", match: "exact" },
        { name: "Hidden check", stdin: "100", expect: "5050", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
total = 0
for i in range(1, n + 1):
    total = total + i
print(total)`
    },
    {
      id: "easy-056",
      title: "Factorial Function",
      chapter: "python-loops",
      topics: ["functions", "loops"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named factorial(n) that RETURNS n! (the product 1 * 2 * ... * n) using a loop. By definition factorial(0) returns 1. Do not print inside the function. Example: factorial(5) must return 120.",
      hint: "Start a result at 1 and multiply it by every i from 2 up to n.",
      starter: String.raw`# Write the function below
def factorial(n):
    pass  # replace pass with your code
`,
      tests: [
        { name: "factorial(5) and factorial(0)", stdin: "", expect: "120\n1", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "5040\n1", match: "exact", hidden: true,
          probe: String.raw`print(factorial(7))
print(factorial(1))` }
      ],
      probe: String.raw`print(factorial(5))
print(factorial(0))`,
      solution: String.raw`def factorial(n):
    result = 1
    for i in range(2, n + 1):
        result = result * i
    return result`
    },
    {
      id: "easy-057",
      title: "Countdown Liftoff",
      chapter: "python-loops",
      topics: ["for", "range"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a whole number n (at least 1) from input. Print a countdown from n down to 1, one number per line, and then print exactly: Liftoff! Example for n=3 the output is 3, 2, 1 on separate lines followed by Liftoff!",
      hint: "range(n, 0, -1) counts backwards; print the message after the loop ends.",
      starter: String.raw`# Read n, count down, then Liftoff!
`,
      tests: [
        { name: "Countdown from 3", stdin: "3", expect: "3\n2\n1\nLiftoff!", match: "exact" },
        { name: "Countdown from 5", stdin: "5", expect: "5\n4\n3\n2\n1\nLiftoff!", match: "exact" },
        { name: "Hidden check", stdin: "1", expect: "1\nLiftoff!", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
for i in range(n, 0, -1):
    print(i)
print("Liftoff!")`
    },
    {
      id: "easy-058",
      title: "Square of Stars",
      chapter: "python-loops",
      topics: ["for", "patterns"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a whole number n from input. Print a square of stars: n lines, and every line contains exactly n asterisks (*) with no spaces between them. Example for n=3 the output is three lines of ***.",
      hint: "'*' * n builds one row; the outer loop prints it n times.",
      starter: String.raw`# Read n and print the star square
`,
      tests: [
        { name: "3 by 3", stdin: "3", expect: "***\n***\n***", match: "exact" },
        { name: "2 by 2", stdin: "2", expect: "**\n**", match: "exact" },
        { name: "Hidden check", stdin: "5", expect: "*****\n*****\n*****\n*****\n*****", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
for i in range(n):
    print("*" * n)`
    },
    {
      id: "easy-059",
      title: "Even Summer",
      chapter: "python-loops",
      topics: ["functions", "accumulators"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named sum_evens(n) that RETURNS the sum of all even numbers from 2 up to and including n, using a loop. Example: sum_evens(10) returns 30 (2+4+6+8+10) and sum_evens(7) returns 12 (2+4+6). Do not print inside the function.",
      hint: "range(2, n + 1, 2) steps through only the even numbers.",
      starter: String.raw`# Write the function below
def sum_evens(n):
    pass  # replace pass with your code
`,
      tests: [
        { name: "sum_evens(10), (7), (2)", stdin: "", expect: "30\n12\n2", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "0\n110", match: "exact", hidden: true,
          probe: String.raw`print(sum_evens(1))
print(sum_evens(20))` }
      ],
      probe: String.raw`print(sum_evens(10))
print(sum_evens(7))
print(sum_evens(2))`,
      solution: String.raw`def sum_evens(n):
    total = 0
    for i in range(2, n + 1, 2):
        total = total + i
    return total`
    },
    {
      id: "easy-060",
      title: "Vowel Counter",
      chapter: "python-loops",
      topics: ["for", "strings"],
      difficulty: "easy",
      xp: 10,
      brief: "Read one lowercase word from input. Count how many of its letters are vowels (a, e, i, o, u) and print 'Vowels: <count>'. Example: education gives: Vowels: 5",
      hint: "Loop over the characters of the word and add 1 each time ch is in 'aeiou'.",
      starter: String.raw`# Read the word and count its vowels
`,
      tests: [
        { name: "education", stdin: "education", expect: "Vowels: 5", match: "exact" },
        { name: "banana", stdin: "banana", expect: "Vowels: 3", match: "exact" },
        { name: "Hidden check", stdin: "sky", expect: "Vowels: 0", match: "exact", hidden: true },
        { name: "Hidden check 2", stdin: "strengths", expect: "Vowels: 1", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`word = input()
count = 0
for ch in word:
    if ch in "aeiou":
        count = count + 1
print("Vowels:", count)`
    },
    {
      id: "easy-061",
      title: "Halving Steps",
      chapter: "python-loops",
      topics: ["while", "accumulators"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a whole number n (at least 1) from input. Repeatedly replace n with n // 2 (whole-number division) until n becomes 1, counting how many replacements you make. Print 'Steps: <count>'. Example: 40 becomes 20, 10, 5, 2, 1 — that is 5 replacements, so the output is: Steps: 5",
      hint: "While n > 1: do the halving and count one step each time.",
      starter: String.raw`# Read n and count the halving steps
`,
      tests: [
        { name: "40", stdin: "40", expect: "Steps: 5", match: "exact" },
        { name: "Already 1", stdin: "1", expect: "Steps: 0", match: "exact" },
        { name: "Hidden check", stdin: "16", expect: "Steps: 4", match: "exact", hidden: true },
        { name: "Hidden check 2", stdin: "100", expect: "Steps: 6", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
steps = 0
while n > 1:
    n = n // 2
    steps = steps + 1
print("Steps:", steps)`
    },
    {
      id: "easy-062",
      title: "Digits Downwards",
      chapter: "python-loops",
      topics: ["for", "strings"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a positive whole number from input. Print each of its digits on its own line, in the same order they appear. Example: 123 gives three lines: 1, then 2, then 3 (and 4051 gives 4, 0, 5, 1).",
      hint: "Loop over the input string itself — each character is one digit.",
      starter: String.raw`# Read the number and print its digits one per line
`,
      tests: [
        { name: "123", stdin: "123", expect: "1\n2\n3", match: "exact" },
        { name: "4051", stdin: "4051", expect: "4\n0\n5\n1", match: "exact" },
        { name: "Hidden check", stdin: "9", expect: "9", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = input()
for ch in n:
    print(ch)`
    },
    {
      id: "easy-063",
      title: "FizzBuzz to Fifteen",
      chapter: "python-loops",
      topics: ["for", "if-else"],
      difficulty: "easy",
      xp: 10,
      brief: "Print the numbers 1 to 15, one per line, but: multiples of 3 become Fizz, multiples of 5 become Buzz, and multiples of both 3 and 5 become FizzBuzz. The first lines are 1, 2, Fizz, 4, Buzz and the last line is FizzBuzz.",
      hint: "Check the both-of-them case first (i % 3 == 0 and i % 5 == 0), then 3, then 5.",
      starter: String.raw`# Loop 1 to 15 and apply the FizzBuzz rules
`,
      tests: [
        { name: "Basic run", stdin: "", expect: "1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`for i in range(1, 16):
    if i % 3 == 0 and i % 5 == 0:
        print("FizzBuzz")
    elif i % 3 == 0:
        print("Fizz")
    elif i % 5 == 0:
        print("Buzz")
    else:
        print(i)`
    },
    {
      id: "easy-064",
      title: "Sum To Function",
      chapter: "python-loops",
      topics: ["functions", "accumulators"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named sum_to(n) that RETURNS 1 + 2 + ... + n using a loop (no math formula). Example: sum_to(10) must return 55 and sum_to(100) must return 5050. Do not print inside the function.",
      hint: "Start a total at 0, loop i from 1 to n, add each i, then return the total.",
      starter: String.raw`# Write the function below
def sum_to(n):
    pass  # replace pass with your code
`,
      tests: [
        { name: "sum_to(10) and sum_to(100)", stdin: "", expect: "55\n5050", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "1\n0", match: "exact", hidden: true,
          probe: String.raw`print(sum_to(1))
print(sum_to(0))` }
      ],
      probe: String.raw`print(sum_to(10))
print(sum_to(100))`,
      solution: String.raw`def sum_to(n):
    total = 0
    for i in range(1, n + 1):
        total = total + i
    return total`
    },
    {
      id: "easy-065",
      title: "My First List",
      chapter: "python-data-structures",
      topics: ["lists"],
      difficulty: "easy",
      xp: 10,
      brief: "Create a list containing the three strings apple, banana and mango (in that order) and print the list itself. Python prints lists with single quotes, so the output must be exactly: ['apple', 'banana', 'mango']",
      hint: "A list literal is square brackets with comma-separated items — then print(fruits).",
      starter: String.raw`# Make the list, then print it
`,
      tests: [
        { name: "Basic run", stdin: "", expect: "['apple', 'banana', 'mango']", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "['apple', 'banana', 'mango']", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`fruits = ["apple", "banana", "mango"]
print(fruits)`
    },
    {
      id: "easy-066",
      title: "Build a List From Input",
      chapter: "python-data-structures",
      topics: ["lists", "input"],
      difficulty: "easy",
      xp: 10,
      brief: "Read three whole numbers from three lines of input, adding each one to a list with append(). Then print the list. Example: 4, 8, 15 give the output: [4, 8, 15]",
      hint: "Start with an empty list [], then nums.append(int(input())) three times.",
      starter: String.raw`# Start an empty list and append three numbers
`,
      tests: [
        { name: "4, 8, 15", stdin: "4\n8\n15", expect: "[4, 8, 15]", match: "exact" },
        { name: "1, 2, 3", stdin: "1\n2\n3", expect: "[1, 2, 3]", match: "exact" },
        { name: "Hidden check", stdin: "-2\n0\n7", expect: "[-2, 0, 7]", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`nums = []
nums.append(int(input()))
nums.append(int(input()))
nums.append(int(input()))
print(nums)`
    },
    {
      id: "easy-067",
      title: "First and Last Score",
      chapter: "python-data-structures",
      topics: ["lists", "indexing"],
      difficulty: "easy",
      xp: 10,
      brief: "The list scores = [88, 92, 79, 95] is given in the starter. Using indexing, print two lines: 'First: <first item>' and 'Last: <last item>'. Example output: First: 88 and Last: 95. Remember: index 0 is the first item and index -1 is the last.",
      hint: "scores[0] is the first item and scores[-1] is the last one.",
      starter: String.raw`# This list is given — do not change it
scores = [88, 92, 79, 95]

# Print the first and last scores below
`,
      tests: [
        { name: "Basic run", stdin: "", expect: "First: 88\nLast: 95", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "First: 88\nLast: 95", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`scores = [88, 92, 79, 95]
print("First:", scores[0])
print("Last:", scores[-1])`
    },
    {
      id: "easy-068",
      title: "List Stats",
      chapter: "python-data-structures",
      topics: ["lists", "sum-max-min"],
      difficulty: "easy",
      xp: 10,
      brief: "Read five whole numbers from five lines of input, storing them in a list. Then print three lines: 'Sum: <sum of list>', 'Max: <largest item>' and 'Min: <smallest item>'. Example: 4, 8, 15, 16, 23 give 'Sum: 66', 'Max: 23' and 'Min: 4'.",
      hint: "sum(), max() and min() each take the whole list in one go.",
      starter: String.raw`# Read five numbers into a list, then print Sum, Max, Min
`,
      tests: [
        { name: "4 8 15 16 23", stdin: "4\n8\n15\n16\n23", expect: "Sum: 66\nMax: 23\nMin: 4", match: "exact" },
        { name: "10 to 50", stdin: "10\n20\n30\n40\n50", expect: "Sum: 150\nMax: 50\nMin: 10", match: "exact" },
        { name: "Hidden check", stdin: "3\n3\n3\n3\n3", expect: "Sum: 15\nMax: 3\nMin: 3", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`nums = []
for i in range(5):
    nums.append(int(input()))
print("Sum:", sum(nums))
print("Max:", max(nums))
print("Min:", min(nums))`
    },
    {
      id: "easy-069",
      title: "Total Function",
      chapter: "python-data-structures",
      topics: ["functions", "lists"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named total(nums) that RETURNS the sum of a list of numbers using a loop (do not use the built-in sum()). Do not print inside the function. Example: total([1, 2, 3]) must return 6 and total([10, 20, 30, 40]) must return 100.",
      hint: "Start a result at 0, loop over the list adding each item, then return it.",
      starter: String.raw`# Write the function below — no sum() allowed!
def total(nums):
    pass  # replace pass with your code
`,
      tests: [
        { name: "[1,2,3] and [10,20,30,40]", stdin: "", expect: "6\n100", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "7\n2", match: "exact", hidden: true,
          probe: String.raw`print(total([7]))
print(total([-1, 1, 2]))` }
      ],
      probe: String.raw`print(total([1, 2, 3]))
print(total([10, 20, 30, 40]))`,
      solution: String.raw`def total(nums):
    result = 0
    for x in nums:
        result = result + x
    return result`
    },
    {
      id: "easy-070",
      title: "Average Function",
      chapter: "python-data-structures",
      topics: ["functions", "lists"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named average(nums) that RETURNS the mean of a non-empty list of numbers, computed as sum(nums) / len(nums) — return the plain number, do not round it or turn it into a string. Do not print inside the function. Example: average([2, 4, 6]) must return 4.0 and average([1, 2]) must return 1.5.",
      hint: "Division in Python always gives a float, so 12 / 3 is already 4.0.",
      starter: String.raw`# Write the function below
def average(nums):
    pass  # replace pass with your code
`,
      tests: [
        { name: "[2,4,6] and [1,2]", stdin: "", expect: "4.0\n1.5", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "3.5\n12.5", match: "exact", hidden: true,
          probe: String.raw`print(average([3, 4]))
print(average([5, 10, 15, 20]))` }
      ],
      probe: String.raw`print(average([2, 4, 6]))
print(average([1, 2]))`,
      solution: String.raw`def average(nums):
    return sum(nums) / len(nums)`
    }
  ];
  N.csChallengeChunks = N.csChallengeChunks || [];
  N.csChallengeChunks.push(ITEMS);
})(window.NERDLYY = window.NERDLYY || {});
