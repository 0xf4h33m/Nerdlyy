/* Nerdlyy CS challenges — Easy tier, part 1 (validated against CPython) */
(function (N) {
  'use strict';
  var ITEMS = [
    {
      id: "easy-001",
      title: "Hello, World!",
      chapter: "python-intro",
      topics: ["print"],
      difficulty: "easy",
      xp: 10,
      brief: "Write your very first program. Print exactly 'Hello, World!' — capital H, a comma, one space, and an exclamation mark. Nothing else may appear in the output.",
      hint: "One print() call is all you need. The text must be inside quotes.",
      starter: String.raw`# Print the famous first message
# It must match the expected output exactly
`,
      tests: [
        { name: "Basic run", stdin: "", expect: "Hello, World!", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "Hello, World!", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`print("Hello, World!")`
    },
    {
      id: "easy-002",
      title: "Two-Line Banner",
      chapter: "python-intro",
      topics: ["print", "strings"],
      difficulty: "easy",
      xp: 10,
      brief: "Print a tiny banner made of two lines: PYTHON on the first line and ROCKS! on the second line. Both words are in capital letters and the exclamation mark is only on the second line.",
      hint: "Two print() calls work, or one print with \n inside the text.",
      starter: String.raw`# Print the two-line banner
`,
      tests: [
        { name: "Basic run", stdin: "", expect: "PYTHON\nROCKS!", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "PYTHON\nROCKS!", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`print("PYTHON")
print("ROCKS!")`
    },
    {
      id: "easy-003",
      title: "Four-Line Poem",
      chapter: "python-intro",
      topics: ["print", "strings"],
      difficulty: "easy",
      xp: 10,
      brief: "Print this four-line poem exactly as shown, line by line:\nRoses are red\nViolets are blue\nPython is fun\nAnd so are you",
      hint: "One print with \n escapes or four separate print() calls — both are fine.",
      starter: String.raw`# Print the four-line poem
`,
      tests: [
        { name: "Basic run", stdin: "", expect: "Roses are red\nViolets are blue\nPython is fun\nAnd so are you", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "Roses are red\nViolets are blue\nPython is fun\nAnd so are you", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`print("Roses are red\nViolets are blue\nPython is fun\nAnd so are you")`
    },
    {
      id: "easy-004",
      title: "Comments Are For Humans",
      chapter: "python-intro",
      topics: ["print", "comments"],
      difficulty: "easy",
      xp: 10,
      brief: "The starter file is full of comments, but Python ignores every line that starts with #. Make the program print exactly 'Comments are for humans' — that one line is the whole output.",
      hint: "Lines starting with # are skipped by Python, so only your print() matters.",
      starter: String.raw`# This comment does nothing
# This one also does nothing
# Print the secret message below
`,
      tests: [
        { name: "Basic run", stdin: "", expect: "Comments are for humans", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "Comments are for humans", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`print("Comments are for humans")`
    },
    {
      id: "easy-005",
      title: "Score Report",
      chapter: "python-intro",
      topics: ["print"],
      difficulty: "easy",
      xp: 10,
      brief: "Print the text 'Score:' and the number 99 in one print() call, passing both as comma-separated arguments. Python automatically adds one space between them, so the output is exactly: Score: 99",
      hint: "print('Score:', 99) — the comma inserts the single space for you.",
      starter: String.raw`# Use ONE print call with two comma-separated arguments
`,
      tests: [
        { name: "Basic run", stdin: "", expect: "Score: 99", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "Score: 99", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`print("Score:", 99)`
    },
    {
      id: "easy-006",
      title: "Date With Dashes",
      chapter: "python-intro",
      topics: ["print"],
      difficulty: "easy",
      xp: 10,
      brief: "Print the date 1 September 2026 as three separate values '2026', '09' and '01' inside a single print() call, joined by dashes using the sep parameter. The output must be exactly: 2026-09-01",
      hint: "sep='-' tells print() what to put between the values.",
      starter: String.raw`# One print call, three values, sep does the joining
`,
      tests: [
        { name: "Basic run", stdin: "", expect: "2026-09-01", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "2026-09-01", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`print("2026", "09", "01", sep="-")`
    },
    {
      id: "easy-007",
      title: "Print On One Line",
      chapter: "python-intro",
      topics: ["print"],
      difficulty: "easy",
      xp: 10,
      brief: "Two print() calls normally produce two lines. Make the first print the text Py with its end parameter set to an empty string, then print thon! with a second call. The final output must be exactly Python! on one single line.",
      hint: "end='' stops print() from moving to the next line.",
      starter: String.raw`# First print: Py with end set to an empty string
# Second print: thon!
`,
      tests: [
        { name: "Basic run", stdin: "", expect: "Python!", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "Python!", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`print("Py", end="")
print("thon!")`
    },
    {
      id: "easy-008",
      title: "Three Steps",
      chapter: "python-intro",
      topics: ["print", "sequencing"],
      difficulty: "easy",
      xp: 10,
      brief: "Programs run from top to bottom. Print these three lines in exactly this order:\nStep 1: Plan\nStep 2: Code\nStep 3: Test",
      hint: "One print() per step, written top to bottom in the right order.",
      starter: String.raw`# Print the three steps in order
`,
      tests: [
        { name: "Basic run", stdin: "", expect: "Step 1: Plan\nStep 2: Code\nStep 3: Test", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "Step 1: Plan\nStep 2: Code\nStep 3: Test", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`print("Step 1: Plan")
print("Step 2: Code")
print("Step 3: Test")`
    },
    {
      id: "easy-009",
      title: "Age Next Year",
      chapter: "python-basics",
      topics: ["input", "variables"],
      difficulty: "easy",
      xp: 10,
      brief: "Read one whole number (an age) from input. Print 'Next year you will be X' where X is the age plus 1. Example: input 16 gives the output: Next year you will be 17",
      hint: "input() gives you text — int() turns it into a number you can add 1 to.",
      starter: String.raw`# Read the age, then print the message
`,
      tests: [
        { name: "Age 16", stdin: "16", expect: "Next year you will be 17", match: "exact" },
        { name: "Age 11", stdin: "11", expect: "Next year you will be 12", match: "exact" },
        { name: "Hidden check", stdin: "25", expect: "Next year you will be 26", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`age = int(input())
print("Next year you will be", age + 1)`
    },
    {
      id: "easy-010",
      title: "Swap Two Numbers",
      chapter: "python-basics",
      topics: ["variables"],
      difficulty: "easy",
      xp: 10,
      brief: "Read two whole numbers from two separate lines of input. Swap them and print two lines: 'a = <second number>' then 'b = <first number>'. Example: input 5 then 3 gives 'a = 3' and 'b = 5' on separate lines.",
      hint: "Python can swap in one line: a, b = b, a.",
      starter: String.raw`# Read a and b, swap them, then print both
`,
      tests: [
        { name: "Swap 5 and 3", stdin: "5\n3", expect: "a = 3\nb = 5", match: "exact" },
        { name: "Swap 4 and 9", stdin: "4\n9", expect: "a = 9\nb = 4", match: "exact" },
        { name: "Hidden check", stdin: "10\n20", expect: "a = 20\nb = 10", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`a = int(input())
b = int(input())
a, b = b, a
print("a =", a)
print("b =", b)`
    },
    {
      id: "easy-011",
      title: "Double It",
      chapter: "python-basics",
      topics: ["functions"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named double(n) that returns its argument multiplied by 2. Do not print inside the function — the checker calls it and prints the results, one per line. Example: double(4) must give 8 and double(7) must give 14.",
      hint: "The function body is a single return statement: return n * 2.",
      starter: String.raw`# Write the function below
def double(n):
    pass  # replace pass with your code
`,
      tests: [
        { name: "double(4) and double(7)", stdin: "", expect: "8\n14", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "-6\n0", match: "exact", hidden: true,
          probe: String.raw`print(double(-3))
print(double(0))` }
      ],
      probe: String.raw`print(double(4))
print(double(7))`,
      solution: String.raw`def double(n):
    return n * 2`
    },
    {
      id: "easy-012",
      title: "Rectangle Math",
      chapter: "python-basics",
      topics: ["arithmetic", "input"],
      difficulty: "easy",
      xp: 10,
      brief: "Read the width and then the height of a rectangle (two whole numbers on two lines). Print two lines: 'Area: <w*h>' and 'Perimeter: <2*(w+h)>'. Example: width 3 and height 4 give 'Area: 12' and 'Perimeter: 14'.",
      hint: "Area is width times height; perimeter is 2 times (width + height).",
      starter: String.raw`# Read width and height, print area and perimeter
`,
      tests: [
        { name: "3 by 4", stdin: "3\n4", expect: "Area: 12\nPerimeter: 14", match: "exact" },
        { name: "5 by 2", stdin: "5\n2", expect: "Area: 10\nPerimeter: 14", match: "exact" },
        { name: "Hidden check", stdin: "7\n7", expect: "Area: 49\nPerimeter: 28", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`w = int(input())
h = int(input())
print("Area:", w * h)
print("Perimeter:", 2 * (w + h))`
    },
    {
      id: "easy-013",
      title: "Add Machine",
      chapter: "python-basics",
      topics: ["functions"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named add(a, b) that returns the sum of a and b. The checker calls it and prints each result on its own line. Example: add(3, 5) must give 8 and add(10, 15) must give 25.",
      hint: "The whole function is: return a + b.",
      starter: String.raw`# Write the function below
def add(a, b):
    pass  # replace pass with your code
`,
      tests: [
        { name: "add(3, 5) and add(10, 15)", stdin: "", expect: "8\n25", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "0\n-15", match: "exact", hidden: true,
          probe: String.raw`print(add(0, 0))
print(add(-7, -8))` }
      ],
      probe: String.raw`print(add(3, 5))
print(add(10, 15))`,
      solution: String.raw`def add(a, b):
    return a + b`
    },
    {
      id: "easy-014",
      title: "Celsius to Fahrenheit",
      chapter: "python-basics",
      topics: ["conversions", "formulas"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a whole-number Celsius temperature from input. Convert it with F = C * 9 / 5 + 32 and print 'F: <value>' with the value rounded to 1 decimal place using round(value, 1). Example: input 37 gives: F: 98.6 (and 100 gives F: 212.0).",
      hint: "Keep the division as / (not //) so you get a float, then wrap the result in round(..., 1).",
      starter: String.raw`# Read Celsius, convert, print with 1 decimal
`,
      tests: [
        { name: "Body temperature", stdin: "37", expect: "F: 98.6", match: "exact" },
        { name: "Boiling point", stdin: "100", expect: "F: 212.0", match: "exact" },
        { name: "Hidden check", stdin: "0", expect: "F: 32.0", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`c = int(input())
f = c * 9 / 5 + 32
print("F:", round(f, 1))`
    },
    {
      id: "easy-015",
      title: "Kilometers to Miles",
      chapter: "python-basics",
      topics: ["conversions", "rounding"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a distance in kilometers from input (it may be a whole number). One kilometer is 0.621371 miles. Print 'Miles: <value>' where the value is kilometers * 0.621371 rounded to 2 decimal places with round(value, 2). Python drops trailing zeros, so 42 km would print as Miles: 26.1 — that is correct.",
      hint: "Multiply by 0.621371 and wrap the product in round(value, 2).",
      starter: String.raw`# Read kilometers, convert to miles, round to 2 places
`,
      tests: [
        { name: "5 km", stdin: "5", expect: "Miles: 3.11", match: "exact" },
        { name: "100 km", stdin: "100", expect: "Miles: 62.14", match: "exact" },
        { name: "Hidden check", stdin: "8", expect: "Miles: 4.97", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`km = float(input())
print("Miles:", round(km * 0.621371, 2))`
    },
    {
      id: "easy-016",
      title: "Average of Three",
      chapter: "python-basics",
      topics: ["arithmetic", "rounding"],
      difficulty: "easy",
      xp: 10,
      brief: "Read three whole numbers from three lines of input. Print 'Average: <value>' where the value is (a + b + c) / 3 rounded to 2 decimal places using round(value, 2). Example: 7, 8, 7 gives: Average: 7.33",
      hint: "Add the three numbers, divide by 3, then use round(value, 2).",
      starter: String.raw`# Read three numbers and print their average
`,
      tests: [
        { name: "7, 8, 7", stdin: "7\n8\n7", expect: "Average: 7.33", match: "exact" },
        { name: "4, 5, 5", stdin: "4\n5\n5", expect: "Average: 4.67", match: "exact" },
        { name: "Hidden check", stdin: "1\n2\n2", expect: "Average: 1.67", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`a = int(input())
b = int(input())
c = int(input())
average = (a + b + c) / 3
print("Average:", round(average, 2))`
    },
    {
      id: "easy-017",
      title: "Power Up",
      chapter: "python-basics",
      topics: ["functions", "arithmetic"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named power(base, exp) that returns base raised to the power exp using the ** operator. The checker calls it and prints each result on its own line. Example: power(2, 10) must give 1024 and power(5, 3) must give 125.",
      hint: "The ** operator raises to a power: base ** exp.",
      starter: String.raw`# Write the function below
def power(base, exp):
    pass  # replace pass with your code
`,
      tests: [
        { name: "power(2, 10) and power(5, 3)", stdin: "", expect: "1024\n125", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "81\n10", match: "exact", hidden: true,
          probe: String.raw`print(power(3, 4))
print(power(10, 1))` }
      ],
      probe: String.raw`print(power(2, 10))
print(power(5, 3))`,
      solution: String.raw`def power(base, exp):
    return base ** exp`
    },
    {
      id: "easy-018",
      title: "Sum and Product",
      chapter: "python-basics",
      topics: ["arithmetic", "input"],
      difficulty: "easy",
      xp: 10,
      brief: "Read two whole numbers from two lines of input. Print two lines: 'Sum: <a+b>' and 'Product: <a*b>'. Example: 5 and 6 give 'Sum: 11' and 'Product: 30'.",
      hint: "One print per line, each with a label string and the calculation separated by a comma.",
      starter: String.raw`# Read a and b, print their sum and product
`,
      tests: [
        { name: "5 and 6", stdin: "5\n6", expect: "Sum: 11\nProduct: 30", match: "exact" },
        { name: "12 and 9", stdin: "12\n9", expect: "Sum: 21\nProduct: 108", match: "exact" },
        { name: "Hidden check", stdin: "3\n4", expect: "Sum: 7\nProduct: 12", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`a = int(input())
b = int(input())
print("Sum:", a + b)
print("Product:", a * b)`
    },
    {
      id: "easy-019",
      title: "Pizza Party",
      chapter: "python-basics",
      topics: ["arithmetic", "operators"],
      difficulty: "easy",
      xp: 10,
      brief: "Read the number of pizza slices and the number of friends (two whole numbers on two lines). Every friend gets an equal share of whole slices. Print 'Each: <slices // friends>' and 'Left: <slices % friends>'. Example: 17 slices and 5 friends give 'Each: 3' and 'Left: 2'.",
      hint: "// gives whole-number division and % gives the remainder.",
      starter: String.raw`# Read slices and friends, use // and %
`,
      tests: [
        { name: "17 slices, 5 friends", stdin: "17\n5", expect: "Each: 3\nLeft: 2", match: "exact" },
        { name: "24 slices, 6 friends", stdin: "24\n6", expect: "Each: 4\nLeft: 0", match: "exact" },
        { name: "Hidden check", stdin: "10\n3", expect: "Each: 3\nLeft: 1", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`slices = int(input())
friends = int(input())
print("Each:", slices // friends)
print("Left:", slices % friends)`
    },
    {
      id: "easy-020",
      title: "Hours, Minutes, Seconds",
      chapter: "python-basics",
      topics: ["arithmetic", "operators"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a total number of seconds (a whole number) from input. Split it into hours, minutes and seconds and print exactly '<h>h <m>m <s>s' with single spaces. Example: 3661 gives 1h 1m 1s and 7385 gives 2h 3m 5s.",
      hint: "Hours are t // 3600; take the remainder and divide by 60 for minutes, and t % 60 for seconds.",
      starter: String.raw`# Read total seconds, split into h, m, s
`,
      tests: [
        { name: "3661 seconds", stdin: "3661", expect: "1h 1m 1s", match: "exact" },
        { name: "7385 seconds", stdin: "7385", expect: "2h 3m 5s", match: "exact" },
        { name: "Hidden check", stdin: "60", expect: "0h 1m 0s", match: "exact", hidden: true },
        { name: "Hidden check 2", stdin: "4525", expect: "1h 15m 25s", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`t = int(input())
h = t // 3600
m = (t % 3600) // 60
s = t % 60
print(f"{h}h {m}m {s}s")`
    },
    {
      id: "easy-021",
      title: "Multiplication First",
      chapter: "python-basics",
      topics: ["precedence", "arithmetic"],
      difficulty: "easy",
      xp: 10,
      brief: "Read three whole numbers a, b and c from three lines of input. Python evaluates a + b * c with normal operator precedence (multiplication before addition) — do not add any brackets. Print the result on one line with no label. Example: a=2, b=3, c=4 gives 14.",
      hint: "Just write a + b * c — let Python's precedence rules do the work.",
      starter: String.raw`# Read a, b, c — print a + b * c (no brackets!)
`,
      tests: [
        { name: "2, 3, 4", stdin: "2\n3\n4", expect: "14", match: "exact" },
        { name: "1, 2, 3", stdin: "1\n2\n3", expect: "7", match: "exact" },
        { name: "Hidden check", stdin: "5\n4\n2", expect: "13", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`a = int(input())
b = int(input())
c = int(input())
print(a + b * c)`
    },
    {
      id: "easy-022",
      title: "int() vs round()",
      chapter: "python-basics",
      topics: ["conversions", "rounding"],
      difficulty: "easy",
      xp: 10,
      brief: "Read one decimal number from input (like 7.9). Print two lines: 'int: <int(x)>' and 'round: <round(x)>'. int() chops off the decimal part while round() goes to the nearest whole number. Example: 7.9 gives 'int: 7' then 'round: 8'.",
      hint: "int(x) truncates towards zero; round(x) returns the nearest whole number.",
      starter: String.raw`# Read a decimal number, print int(x) and round(x)
`,
      tests: [
        { name: "7.9", stdin: "7.9", expect: "int: 7\nround: 8", match: "exact" },
        { name: "3.2", stdin: "3.2", expect: "int: 3\nround: 3", match: "exact" },
        { name: "Hidden check", stdin: "5.7", expect: "int: 5\nround: 6", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`x = float(input())
print("int:", int(x))
print("round:", round(x))`
    },
    {
      id: "easy-023",
      title: "Simple Interest",
      chapter: "python-basics",
      topics: ["formulas", "arithmetic"],
      difficulty: "easy",
      xp: 10,
      brief: "Read the principal P, the yearly rate R and the time T in years from three lines of input (R may be a decimal like 4.5). Print 'Interest: <value>' where value = P * R * T / 100, printed exactly as Python shows the float. Example: 1000, 5, 2 gives: Interest: 100.0",
      hint: "Read all three with float() and print p * r * t / 100 directly.",
      starter: String.raw`# Read P, R, T and print the simple interest
`,
      tests: [
        { name: "1000 at 5% for 2 years", stdin: "1000\n5\n2", expect: "Interest: 100.0", match: "exact" },
        { name: "1500 at 4.5% for 3 years", stdin: "1500\n4.5\n3", expect: "Interest: 202.5", match: "exact" },
        { name: "Hidden check", stdin: "5000\n7.5\n4", expect: "Interest: 1500.0", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`p = float(input())
r = float(input())
t = float(input())
print("Interest:", p * r * t / 100)`
    },
    {
      id: "easy-024",
      title: "BMI Calculator",
      chapter: "python-basics",
      topics: ["formulas", "rounding"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a weight in kilograms and a height in metres (two lines; height may be a decimal like 1.6). BMI = weight / (height * height). Print 'BMI: <value>' rounded to 1 decimal place with round(value, 1). Example: 60 kg and 1.6 m give: BMI: 23.4",
      hint: "Remember brackets around h * h — division happens before you want it to otherwise.",
      starter: String.raw`# Read weight and height, print the BMI
`,
      tests: [
        { name: "60 kg, 1.6 m", stdin: "60\n1.6", expect: "BMI: 23.4", match: "exact" },
        { name: "80 kg, 1.8 m", stdin: "80\n1.8", expect: "BMI: 24.7", match: "exact" },
        { name: "Hidden check", stdin: "50\n1.5", expect: "BMI: 22.2", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`w = float(input())
h = float(input())
print("BMI:", round(w / (h * h), 1))`
    },
    {
      id: "easy-025",
      title: "Ticket Cost",
      chapter: "python-basics",
      topics: ["functions", "arithmetic"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named ticket_cost(price, tickets) that returns price * tickets (the total cost of buying that many tickets). Do not print inside the function. Example: ticket_cost(150, 3) must give 450 and ticket_cost(250, 4) must give 1000.",
      hint: "A one-line return statement does it: return price * tickets.",
      starter: String.raw`# Write the function below
def ticket_cost(price, tickets):
    pass  # replace pass with your code
`,
      tests: [
        { name: "150 x 3 and 250 x 4", stdin: "", expect: "450\n1000", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "198\n300", match: "exact", hidden: true,
          probe: String.raw`print(ticket_cost(99, 2))
print(ticket_cost(60, 5))` }
      ],
      probe: String.raw`print(ticket_cost(150, 3))
print(ticket_cost(250, 4))`,
      solution: String.raw`def ticket_cost(price, tickets):
    return price * tickets`
    },
    {
      id: "easy-026",
      title: "Square Function",
      chapter: "python-basics",
      topics: ["functions", "arithmetic"],
      difficulty: "easy",
      xp: 10,
      brief: "Write a function named square(n) that returns n squared (n times itself). Do not print inside the function. Example: square(9) must give 81 and square(-4) must give 16.",
      hint: "n * n or n ** 2 — just return the result.",
      starter: String.raw`# Write the function below
def square(n):
    pass  # replace pass with your code
`,
      tests: [
        { name: "square(9) and square(-4)", stdin: "", expect: "81\n16", match: "exact" },
        { name: "Hidden check", stdin: "", expect: "144\n0", match: "exact", hidden: true,
          probe: String.raw`print(square(12))
print(square(0))` }
      ],
      probe: String.raw`print(square(9))
print(square(-4))`,
      solution: String.raw`def square(n):
    return n * n`
    },
    {
      id: "easy-027",
      title: "Circle Area",
      chapter: "python-basics",
      topics: ["math", "formulas"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a circle radius from input (decimals allowed). The area is pi * r * r — use the constant pi = 3.141592653589793 (write it at the top of your program). Print 'Area: <value>' rounded to 2 decimal places with round(value, 2). Example: radius 3 gives: Area: 28.27",
      hint: "Start with pi = 3.141592653589793, then pi * r * r is the area.",
      starter: String.raw`# set pi, read the radius, print the area
pi = 3.141592653589793
`,
      tests: [
        { name: "Radius 3", stdin: "3", expect: "Area: 28.27", match: "exact" },
        { name: "Radius 2.5", stdin: "2.5", expect: "Area: 19.63", match: "exact" },
        { name: "Hidden check", stdin: "10", expect: "Area: 314.16", match: "exact", hidden: true },
        { name: "Hidden check 2", stdin: "1", expect: "Area: 3.14", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`pi = 3.141592653589793
r = float(input())
print("Area:", round(pi * r * r, 2))`
    },
    {
      id: "easy-028",
      title: "Speed Check",
      chapter: "python-basics",
      topics: ["formulas", "rounding"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a distance in kilometers and a travel time in hours from two lines of input (time may be a decimal). Speed = distance / time. Print 'Speed: <value>' rounded to 2 decimal places with round(value, 2). Example: 250 km in 3 hours gives: Speed: 83.33",
      hint: "Divide distance by time and wrap it in round(value, 2).",
      starter: String.raw`# Read distance and time, print the speed
`,
      tests: [
        { name: "250 km in 3 h", stdin: "250\n3", expect: "Speed: 83.33", match: "exact" },
        { name: "331 km in 4 h", stdin: "331\n4", expect: "Speed: 82.75", match: "exact" },
        { name: "Hidden check", stdin: "455\n6", expect: "Speed: 75.83", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`d = float(input())
t = float(input())
print("Speed:", round(d / t, 2))`
    },
    {
      id: "easy-029",
      title: "Marks Percentage",
      chapter: "python-basics",
      topics: ["formulas", "rounding"],
      difficulty: "easy",
      xp: 10,
      brief: "Read the marks obtained and the total marks from two lines of input (both whole numbers). Print 'Percent: <value>' where value = obtained / total * 100 rounded to 1 decimal place with round(value, 1). Example: 450 out of 500 gives: Percent: 90.0",
      hint: "Divide first, then multiply by 100, then round(value, 1).",
      starter: String.raw`# Read obtained and total, print the percentage
`,
      tests: [
        { name: "450 / 500", stdin: "450\n500", expect: "Percent: 90.0", match: "exact" },
        { name: "372 / 500", stdin: "372\n500", expect: "Percent: 74.4", match: "exact" },
        { name: "Hidden check", stdin: "85\n120", expect: "Percent: 70.8", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`obtained = int(input())
total = int(input())
print("Percent:", round(obtained / total * 100, 1))`
    },
    {
      id: "easy-030",
      title: "Two-Digit Digit Sum",
      chapter: "python-basics",
      topics: ["operators", "arithmetic"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a two-digit whole number (from 10 to 99) from input. Print the sum of its two digits on one line with no label. Example: 47 gives 11 (because 4 + 7 = 11).",
      hint: "n // 10 is the tens digit and n % 10 is the ones digit.",
      starter: String.raw`# Read the number, split it into digits, print the sum
`,
      tests: [
        { name: "47", stdin: "47", expect: "11", match: "exact" },
        { name: "30", stdin: "30", expect: "3", match: "exact" },
        { name: "Hidden check", stdin: "99", expect: "18", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`n = int(input())
tens = n // 10
ones = n % 10
print(tens + ones)`
    },
    {
      id: "easy-031",
      title: "Hello, Name!",
      chapter: "python-io-strings",
      topics: ["input", "strings"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a name from input and print 'Hello, <name>!' with a comma after Hello and an exclamation mark at the end. Example: input Ayesha gives: Hello, Ayesha!",
      hint: "Build the text with + ('Hello, ' + name + '!') or use an f-string.",
      starter: String.raw`# Read the name and greet them
`,
      tests: [
        { name: "Ayesha", stdin: "Ayesha", expect: "Hello, Ayesha!", match: "exact" },
        { name: "Bilal", stdin: "Bilal", expect: "Hello, Bilal!", match: "exact" },
        { name: "Hidden check", stdin: "Zainab", expect: "Hello, Zainab!", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`name = input()
print("Hello, " + name + "!")`
    },
    {
      id: "easy-032",
      title: "Full Name",
      chapter: "python-io-strings",
      topics: ["input", "strings"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a first name and a last name from two lines of input. Print 'Full name: <first> <last>' with a single space between the names. Example: Ayesha and Khan give: Full name: Ayesha Khan",
      hint: "print('Full name:', first, last) — commas insert the single spaces.",
      starter: String.raw`# Read first and last name, print them together
`,
      tests: [
        { name: "Ayesha Khan", stdin: "Ayesha\nKhan", expect: "Full name: Ayesha Khan", match: "exact" },
        { name: "Sara Malik", stdin: "Sara\nMalik", expect: "Full name: Sara Malik", match: "exact" },
        { name: "Hidden check", stdin: "Ali\nRaza", expect: "Full name: Ali Raza", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`first = input()
last = input()
print("Full name:", first, last)`
    },
    {
      id: "easy-033",
      title: "Introducing Yourself",
      chapter: "python-io-strings",
      topics: ["f-strings", "input"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a name and then an age (a whole number) from two lines of input. Using an f-string, print exactly '<name> is <age> years old'. Example: Sara and 16 give: Sara is 16 years old",
      hint: "Put the variables inside curly braces: f'{name} is {age} years old'.",
      starter: String.raw`# Read name and age, print with an f-string
`,
      tests: [
        { name: "Sara is 16", stdin: "Sara\n16", expect: "Sara is 16 years old", match: "exact" },
        { name: "Omar is 17", stdin: "Omar\n17", expect: "Omar is 17 years old", match: "exact" },
        { name: "Hidden check", stdin: "Fatima\n18", expect: "Fatima is 18 years old", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`name = input()
age = int(input())
print(f"{name} is {age} years old")`
    },
    {
      id: "easy-034",
      title: "Count the Letters",
      chapter: "python-io-strings",
      topics: ["len", "strings"],
      difficulty: "easy",
      xp: 10,
      brief: "Read a name from input and print 'Letters: <count>' where count is the number of characters in the name, found with len(). Example: Ayesha gives: Letters: 6",
      hint: "len(name) counts every character in the string.",
      starter: String.raw`# Read the name and print how many letters it has
`,
      tests: [
        { name: "Ayesha", stdin: "Ayesha", expect: "Letters: 6", match: "exact" },
        { name: "Bilal", stdin: "Bilal", expect: "Letters: 5", match: "exact" },
        { name: "Hidden check", stdin: "Ali", expect: "Letters: 3", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`name = input()
print("Letters:", len(name))`
    },
    {
      id: "easy-035",
      title: "Shout and Whisper",
      chapter: "python-io-strings",
      topics: ["methods", "strings"],
      difficulty: "easy",
      xp: 10,
      brief: "Read one word from input. Print two lines: first the word in ALL CAPITALS, then the word in all lowercase. Example: input Stop gives 'STOP' on the first line and 'stop' on the second line.",
      hint: "Strings have .upper() and .lower() methods.",
      starter: String.raw`# Read the word, print it shouting, then whispering
`,
      tests: [
        { name: "Stop", stdin: "Stop", expect: "STOP\nstop", match: "exact" },
        { name: "HeLLo", stdin: "HeLLo", expect: "HELLO\nhello", match: "exact" },
        { name: "Hidden check", stdin: "PyThOn", expect: "PYTHON\npython", match: "exact", hidden: true }
      ],
      probe: null,
      solution: String.raw`word = input()
print(word.upper())
print(word.lower())`
    }
  ];
  N.csChallengeChunks = N.csChallengeChunks || [];
  N.csChallengeChunks.push(ITEMS);
})(window.NERDLYY = window.NERDLYY || {});
