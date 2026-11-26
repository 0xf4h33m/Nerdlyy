/* Nerdlyy CS curriculum — core Python topics (first half).
   Covers the three opening modules of the Python chapter:
     1 python-intro, 2 python-basics, 3 python-io-strings.
   Merged by js/data/cs-curriculum.js on load (same mechanism as
   js/data/cs-curriculum-extra.js). */
(function (N) {
  'use strict';
  var TOPICS = [
    {
      id: "intro-what-python",
      module: "python-intro",
      num: "1.1",
      name: "What is Python & Why We Use It",
      short: "What a program really is, how an interpreter turns your text into action, and why Python is the language the board chose for ICS.",
      prereqs: [],
      objectives: [
        "Define a program as a list of instructions executed in order.",
        "Distinguish high-level languages from machine language, and interpreters from compilers.",
        "State Python's key features: high-level, interpreted, general-purpose, free, readable.",
        "Name real systems written in Python and describe where Python is used today.",
        "Trace the path source code takes from file to output."
      ],
      notes: [
        "A computer is fast but obedient to a fault: it does exactly what it is told, in the exact order it is told, and nothing else. A <code>program</code> is simply a list of instructions written in a language both a human and the machine can agree on. Write the list correctly and the computer multiplies matrices or streams a video; write it carelessly and it stops with an error. Learning to program is learning to think through that list so completely that even a machine with no common sense can follow it.",
        "At the lowest level a processor executes <code>machine language</code> — raw binary numbers that are unreadable to humans. Nobody writes real applications in binary, so languages like Python are designed as <code>high-level languages</code>: they use English-like words (<code>print</code>, <code>if</code>, <code>while</code>) and ordinary mathematics, and one well-chosen line replaces dozens of machine instructions. High-level code is portable — the same Python file runs on Windows, Linux and macOS — while machine code is tied to one processor family.",
        "Two kinds of <code>translators</code> bridge the gap. A <code>compiler</code> translates the whole program into machine code first, producing a file you can run later, and reports all its errors in one sweep before anything executes. An <code>interpreter</code> instead reads and executes your program <em>statement by statement</em>, so results appear immediately — and so a runtime error appears only when the faulty line is actually reached. Python is an interpreted language, which is why this website can run your code line by line inside the browser and show you output instantly.",
        "Why did the Punjab board pick Python for ICS Part-1? Three reasons show up again and again in exam answers. First, <code>readability</code>: Python code looks close to plain English, so beginners spend their effort on logic instead of punctuation. Second, it is <code>general-purpose</code> — the same language builds websites, automates spreadsheets, trains AI models and analyses laboratory data. Third, it is free and open-source, with a huge standard library bundled so that simple programs need no downloads at all. Instagram, YouTube's backend, NASA's data pipelines and countless research labs all rely on it — Python is a professional tool that happens to be gentle enough for a first course.",
        "Whenever you press Run — in IDLE, in VS Code or in the Nerdlyy playground below — the same chain fires: your <code>source code</code> (the .py text file) is handed to the Python interpreter, which executes it statement by statement and writes any results to the output console. Keep this pipeline in mind all year: it explains why a syntax error stops everything before line 1 runs, why a runtime error surfaces mid-program, and why the order of your lines is the order of your output."
      ],
      codeExamples: [
        {
          title: "A complete, working Python program — three instructions",
          code: String.raw`print("Assalam-o-Alaikum, Python!")
print("I am learning ICS Computer Science.")
print(2 + 3)`,
          output: "Assalam-o-Alaikum, Python!\nI am learning ICS Computer Science.\n5",
          explain: "Three print instructions run top to bottom. The first two output text; the third evaluates the expression 2 + 3 and prints the result 5."
        },
        {
          title: "The interpreter executes in order — one line at a time",
          code: String.raw`print("first")
print("second")
print("third")`,
          output: "first\nsecond\nthird",
          explain: "Output order matches the line order exactly. If you rearranged the lines, the output would rearrange too — there is no magic, just top-to-bottom execution."
        },
        {
          title: "Comments: notes for humans, ignored by Python",
          code: String.raw`# This program converts marks to a percentage.
# Written for the ICS Part-1 Python chapter.
obtained = 412   # total marks I scored
total = 550      # total marks offered
print(obtained / total * 100)`,
          output: "74.90909090909092",
          explain: "Every line starting with # is a comment — Python skips it completely. Only the three non-comment lines execute, and the final line does the arithmetic."
        }
      ],
      keyTerms: [
        { term: "program", def: "A list of instructions that a computer executes in order to perform a task." },
        { term: "interpreter", def: "A translator that reads and executes a program statement by statement, showing output immediately." },
        { term: "compiler", def: "A translator that converts an entire program to machine code before any of it runs." },
        { term: "source code", def: "The text of a program as the programmer wrote it, saved in a .py file for Python." },
        { term: "high-level language", def: "A programming language with human-readable syntax that is independent of the processor, like Python." }
      ],
      misconceptions: [
        { wrong: "The computer understands Python directly.", right: "The processor only understands machine language; the Python interpreter translates and executes your statements one by one." },
        { wrong: "Python must be compiled to an .exe before it can run.", right: "Python is interpreted — running a .py file works immediately, with no separate compilation step." },
        { wrong: "An interpreter reports every error before the program starts.", right: "That is the compiler's behaviour. The interpreter meets each error only when execution reaches that line." }
      ],
      check: [
        {
          q: "Which statement best describes how Python runs a program?",
          options: ["It compiles the whole file to machine code first", "It reads and executes the program statement by statement", "It translates the program into HTML", "It asks the operating system to rewrite the file"],
          answer: 1,
          explain: "Python is an interpreted language: statements are translated and executed one at a time, which is why output appears as soon as each print runs."
        },
        {
          q: "Which of these is NOT a reason Python was chosen for the ICS course?",
          options: ["Its syntax is close to plain English", "It works on many operating systems", "It is free and open-source", "It produces the fastest possible machine code"],
          answer: 3,
          explain: "Python trades some raw speed for readability and portability. Speed was not a selection criterion — readability, portability and cost were."
        },
        {
          q: "A program has an error on line 4. When does an interpreter report it?",
          options: ["Before running any line", "When execution reaches line 4", "Only after the program finishes", "Never — errors are silent"],
          answer: 1,
          explain: "Because execution is statement by statement, lines 1-3 run normally and the error appears exactly when the interpreter reaches line 4."
        }
      ]
    },
    {
      id: "py-first-program",
      module: "python-intro",
      num: "1.2",
      name: "The IDE & Your First Program",
      short: "Meet IDLE, VS Code and the Nerdlyy playground — then write, save and run your first .py file and read your first error message calmly.",
      prereqs: ["intro-what-python"],
      objectives: [
        "Name the three parts of an IDE: editor, console/shell and error messages.",
        "Save a Python file with the .py extension and run it from an IDE or with python filename.py.",
        "Write a program with several print statements and predict its exact output.",
        "Distinguish a syntax error from a runtime error in a traceback.",
        "Run code in the Nerdlyy playground and read its console."
      ],
      notes: [
        "You could write Python in Notepad, but nobody does. An <code>IDE</code> (Integrated Development Environment) bundles the three tools every programmer touches hundreds of times a day into one window: an <code>editor</code> that colours keywords and keeps your indentation tidy, a <code>console</code> (also called the shell) where output appears and where you can try single lines interactively, and an <code>error reporter</code> that points at the line where something went wrong. IDLE ships with Python itself, VS Code is the most popular free editor in professional use, and this website's playground is an IDE in your browser — same idea, zero installation.",
        "A Python program is a plain text file whose name ends in <code>.py</code> — that extension is the convention every tool uses to recognise it. In IDLE you choose File → New File, write your statements, save as <code>first.py</code>, and press F5 to run. From a terminal the same thing happens with <code>python first.py</code>. What you must never do is name your own file <code>python.py</code> or give it the name of a module you import — the interpreter would end up loading your file instead of the real module, a trap that has confused students for decades.",
        "Pressing Run sets the pipeline from lesson 1.1 in motion: the interpreter starts at line 1 and executes statement after statement, writing each <code>print()</code>'s output to the console in order. When the last line finishes, the program simply ends — there is no special shutdown code to write. If you run the program again, it starts from the top with a completely fresh memory: variables from the previous run do not survive, which is why saving data to a file or database is a separate topic.",
        "Your first <code>traceback</code> — the multi-line error report Python prints — deserves a calm read rather than panic. Read it bottom-up: the last line names the error type (like <code>SyntaxError</code> or <code>NameError</code>) and describes it in English, and the lines above it point to the file and line number. A <code>syntax error</code> is a grammar mistake (a missing quote or bracket) caught before that line can run; a <code>runtime error</code> happens while valid-looking code executes — dividing by zero, or misspelling a variable name. Learning to read the traceback is a superpower most beginners ignore for far too long.",
        "Everything in this course can be practised right here: every lesson page has runnable examples, the Playground is a full IDE with a saveable codebase, and every challenge has its own editor. Use IDLE or VS Code when you want to build larger files and get used to the board-exam environment; use the Nerdlyy tools when you want instant feedback, XP and streaks. The interpreter is the same — only the furniture differs."
      ],
      codeExamples: [
        {
          title: "first.py — a student ID card program",
          code: String.raw`print("ICS Part-1 Student Card")
print("-----------------------")
print("Name : Ayesha Khan")
print("Roll : CS-2026-041")
print("Subject: Computer Science")`,
          output: "ICS Part-1 Student Card\n-----------------------\nName : Ayesha Khan\nRoll : CS-2026-041\nSubject: Computer Science",
          explain: "Five print statements produce five output lines in order. Saving this as first.py and pressing F5 (or running python first.py) writes the card to the console."
        },
        {
          title: "A syntax error — and the fix",
          code: String.raw`print("Welcome to Nerdlyy)
print("Let's learn Python")`,
          output: "SyntaxError: unterminated string literal (detected at line 1)",
          explain: "The first line opens a quote it never closes, so Python refuses to run. Notice the error is caught before any output — syntax errors stop the whole program. Adding the missing \" fixes it."
        },
        {
          title: "A runtime error — valid grammar, impossible action",
          code: String.raw`print("Dividing 10 by 2:")
print(10 / 2)
print("Dividing 10 by 0:")
print(10 / 0)
print("This line never runs")`,
          output: "Dividing 10 by 2:\n5.0\nDividing 10 by 0:\nZeroDivisionError: division by zero",
          explain: "Lines 1-2 run fine. Line 4 is grammatically perfect but mathematically impossible, so a runtime error (ZeroDivisionError) appears when it is reached — and line 5 never executes."
        }
      ],
      keyTerms: [
        { term: "IDE", def: "Integrated Development Environment — an editor, console and error reporting bundled in one tool (IDLE, VS Code, the Nerdlyy playground)." },
        { term: "console / shell", def: "The area where a program's output appears and where single lines can be tried interactively." },
        { term: ".py file", def: "A Python source file; the extension every tool uses to recognise Python code." },
        { term: "traceback", def: "The multi-line error report Python prints, naming the error type and the line where it happened." },
        { term: "syntax error", def: "A grammar mistake (missing quote, bracket or colon) that stops the program before the line can run." }
      ],
      misconceptions: [
        { wrong: "You need to buy special software to write Python.", right: "Python and IDLE are free, VS Code is free, and the Nerdlyy playground runs in the browser at zero cost." },
        { wrong: "A program stops at the first blank line.", right: "Blank lines and spaces around your code are ignored between statements — they exist purely for readability." },
        { wrong: "Red error text means the computer is broken.", right: "A traceback is feedback, not failure. Read the last line first: it names the problem and often the fix." }
      ],
      check: [
        {
          q: "Which extension must a Python source file use?",
          options: [".pt", ".py", ".p", ".pyt"],
          answer: 1,
          explain: "Python source files end in .py — that is how IDLE, VS Code and the interpreter recognise them."
        },
        {
          q: "print(\"Result:\") is missing its closing quote. What kind of error is this, and when is it detected?",
          options: ["A runtime error, when the line executes", "A syntax error, before the program runs", "A logical error, at the end", "No error — Python closes quotes automatically"],
          answer: 1,
          explain: "An unterminated string breaks Python's grammar rules, so it is a SyntaxError reported before that line (and everything after it) can run."
        },
        {
          q: "In a traceback, which part should you read first?",
          options: ["The first line", "The middle lines with file paths", "The last line — it names the error type", "The line numbers only"],
          answer: 2,
          explain: "The final line states the error type and a plain-words description; the lines above it show exactly where in your file it happened."
        }
      ]
    },
    {
      id: "intro-comments",
      module: "python-intro",
      num: "1.3",
      name: "Comments, Readability & Program Structure",
      short: "The habits every examiner rewards: # comments, meaningful names, one statement per line, and the case-sensitivity rules that trip students up.",
      prereqs: ["py-first-program"],
      objectives: [
        "Write single-line comments with # and state that Python ignores them completely.",
        "Explain why comments and clear names matter for maintenance and exams.",
        "Describe the top-to-bottom, one-statement-per-line structure of a Python program.",
        "Apply basic style rules: snake_case names, spaces around operators, four-space indents.",
        "Predict the effect of Python's case-sensitivity on names like Name and name."
      ],
      notes: [
        "A <code>comment</code> is text in your file that begins with <code>#</code> and is completely ignored by the interpreter. It exists for exactly one audience: humans. The you-of-six-months-from-now, a classmate reviewing your work, an examiner looking for evidence you understood the problem — all of them read comments to learn <em>why</em> the code does what it does. Code says what happens; comments explain the reasoning, the assumptions and the traps. Board marking schemes regularly award method marks for a sensible comment on each logical step.",
        "Comments cost nothing at runtime — the interpreter skips them before executing — so the only limit is usefulness. Write them for the non-obvious: <code># subtract discount before tax</code> teaches; <code># x = x</code> is noise. Above a tricky block, a comment can state the plan in one sentence, so a reader understands the goal before reading the details. In this course every worked example carries comments for exactly that reason: read them as part of the lesson.",
        "Readability is a discipline with a few simple rules. Give every variable a meaningful name: <code>total_marks</code> explains itself while <code>t</code> forces the reader to scroll and guess. Follow <code>snake_case</code> (lowercase words joined by underscores) for names. Put one statement per line, spaces around operators (<code>a + b</code>, not <code>a+b</code>), and a blank line between logical sections. These conventions come from Python's official style guide, PEP 8, and following them makes your code look professional for free.",
        "Structure-wise, every Python program is a vertical list of statements executed strictly from top to bottom, and each statement is complete on its own line. Python is also <code>case-sensitive</code>: <code>marks</code>, <code>Marks</code> and <code>MARKS</code> are three different variables. Typing <code>Print(\"hi\")</code> with a capital P raises <code>NameError</code>, because the built-in is lowercase <code>print</code>. This single fact explains a huge share of beginner errors, so train your eye to check the case of every name.",
        "Put together, the first three lessons give you the full skeleton of every program you will write this year: a comment header saying what the program does, meaningful names assigned top to bottom, and print statements that report results. Every challenge in the Labs section is marked with the same skeleton, and the sooner the shape feels natural, the faster the later chapters — conditions, loops, functions — will click onto it."
      ],
      codeExamples: [
        {
          title: "A well-commented marksheet program",
          code: String.raw`# Marksheet: read total marks and percentage grade band
obtained = 448          # marks the student scored
total = 550             # maximum possible marks
percentage = obtained / total * 100

print("Percentage:", percentage)
print("Grade band: A" if percentage >= 80 else "Grade band: below A")`,
          output: "Percentage: 81.45454545454545\nGrade band: A",
          explain: "Comments state each value's purpose; the names obtained, total and percentage explain the arithmetic without further comments. This is the standard every answer should match."
        },
        {
          title: "Style comparison: same logic, opposite readability",
          code: String.raw`# Hard to read
a=412;b=550;c=a/b*100;print(c)

# Easy to read
obtained = 412
total = 550
percentage = obtained / total * 100
print(percentage)`,
          output: "74.90909090909092\n74.90909090909092",
          explain: "Both versions compute the identical value, but the second survives review, debugging and the viva. Same program, radically different maintainability."
        },
        {
          title: "Case-sensitivity is not a style choice",
          code: String.raw`marks = 88
print(marks)     # fine
print(Marks)     # different name entirely`,
          output: "88\nNameError: name 'Marks' is not defined. Did you mean: 'marks'?",
          explain: "marks was defined; Marks was not. Python treats the two spellings as unrelated variables, so the second print raises a NameError — modern interpreters even suggest the close match."
        }
      ],
      keyTerms: [
        { term: "comment", def: "Text starting with # that Python ignores, written to explain the code to humans." },
        { term: "readability", def: "How easily another person (or future you) can understand the code — names, spacing and structure all contribute." },
        { term: "snake_case", def: "The naming style of lowercase words joined by underscores, e.g. total_marks." },
        { term: "case-sensitive", def: "Property of Python meaning Name, name and NAME are three different identifiers." },
        { term: "PEP 8", def: "Python's official style guide describing recommended naming, spacing and layout conventions." }
      ],
      misconceptions: [
        { wrong: "Comments make the program slower.", right: "The interpreter skips comments entirely; they have zero effect on execution speed." },
        { wrong: "Comments are only for weak programmers.", right: "Professional codebases comment heavily — the comment explains intent, and intent is invisible in code alone." },
        { wrong: "Python ignores capital letters in names.", right: "Python is case-sensitive: marks and Marks are different variables, and confusing them causes NameError." }
      ],
      check: [
        {
          q: "What does the interpreter do with a line like  #  TODO: fix later?",
          options: ["Prints it to the console", "Treats it as an error", "Skips it completely", "Runs it as a string"],
          answer: 2,
          explain: "Everything after # on a line is a comment and is ignored — no output, no error, no effect on speed."
        },
        {
          q: "Which variable name follows Python's conventions AND is valid?",
          options: ["2nd_position", "total marks", "totalMarks%", "total_marks"],
          answer: 3,
          explain: "snake_case with underscores is the recommended style; names cannot start with a digit or contain spaces or symbols."
        },
        {
          q: "A program defines result = 91, then prints Result. What happens?",
          options: ["91 is printed", "0 is printed", "NameError: name 'Result' is not defined", "The program prints an empty line"],
          answer: 2,
          explain: "Python is case-sensitive, so Result is a different, undefined name — the classic NameError every beginner meets."
        }
      ]
    },
    {
      id: "py-variables-types",
      module: "python-basics",
      num: "2.1",
      name: "Variables, Values & Data Types",
      short: "Names that hold values: assignment, the four core types (int, float, str, bool) and how a name can be pointed at a different type any time.",
      prereqs: ["intro-comments"],
      objectives: [
        "Create variables with = and explain assignment (right side evaluated first, then stored).",
        "State the naming rules: letters/digits/underscore, no digit first, case-sensitive, no keywords.",
        "Identify int, float, str and bool values and use type() to confirm them.",
        "Explain dynamic typing — rebinding a name to a new type is legal.",
        "Swap two variables with tuple assignment a, b = b, a."
      ],
      notes: [
        "A <code>variable</code> is a name your program gives to a value so the value can be used later. Writing <code>marks = 88</code> is an <code>assignment statement</code>, and it works in a strict order that beginners should memorise: Python first evaluates the right-hand side (here, just the number 88), then binds the name on the left to that value. From that line onward, every mention of <code>marks</code> fetches 88 — until some later line rebinds the name to something else. The humble = is therefore not mathematical equality but an instruction: <em>make this name refer to this value</em>.",
        "Names must obey four rules. They may contain letters, digits and underscores — nothing else, so no spaces or symbols. They cannot begin with a digit (<code>marks2</code> is legal, <code>2marks</code> is not). Case matters: <code>total</code> and <code>TOTAL</code> are different variables. And they cannot be <code>keywords</code> — the 35 reserved words like <code>if</code>, <code>for</code>, <code>while</code>, <code>class</code> that form Python's grammar itself. Beyond these hard rules, lesson 1.3's soft rule applies: choose names that explain themselves.",
        "Every value in Python has a <code>type</code>, and four of them carry almost the whole ICS course. <code>int</code> holds whole numbers (88, -3, 0). <code>float</code> holds decimals (88.5, 0.5, 3.0 — a decimal point makes it a float even if the fraction is zero). <code>str</code> holds text in quotes (\"Ayesha\", '88' — quotes make it text, not a number). <code>bool</code> holds exactly two values, <code>True</code> and <code>False</code>, and powers every condition in chapter 4. The built-in <code>type()</code> reveals any value's type — exam papers love asking what type(3.0), type(\"3\") or type(True) return.",
        "Python is <code>dynamically typed</code>: a variable is a flexible label, not a rigidly typed box. The sequence <code>x = 5</code> then <code>x = \"five\"</code> is perfectly legal — the name x simply stops referring to the int and starts referring to the str. This is different from languages like C++ or Java, where a variable's type is fixed when declared, and it explains why Python never asks you to write a type next to a variable name. Freedom comes with responsibility: because nothing warns you, a name silently changing type mid-program is a classic source of logic bugs.",
        "One idiom from this lesson appears in almost every exam paper: swapping two variables. The naive attempt <code>a = b</code> followed by <code>b = a</code> destroys the original a — after the first line both names hold b's value. Python's tuple assignment <code>a, b = b, a</code> fixes it elegantly: the right side builds a pair from the OLD values first, then unpacks them into the names. Memorise it as a unit, trace it once on paper with a = 3, b = 7, and it will never cost you marks again."
      ],
      codeExamples: [
        {
          title: "Assignment, reassignment and reading types",
          code: String.raw`student = "Ayesha"
marks = 88
attendance = 93.5
present = True

print(student, marks, attendance, present)
print(type(marks), type(attendance), type(present))

marks = 91   # reassignment: marks now refers to a new value
print(marks)`,
          output: "Ayesha 88 93.5 True\n<class 'int'> <class 'float'> <class 'bool'>\n91",
          explain: "Four variables, four types, one print each. type() confirms int, float and bool; the final line rebinds marks to 91, and every later use sees the new value."
        },
        {
          title: "Quotes create text — not numbers",
          code: String.raw`a = 2 + 3
b = "2" + "3"
print(a)
print(b)
print(type(a), type(b))`,
          output: "5\n23\n<class 'int'> <class 'str'>",
          explain: "2 + 3 adds numbers to give 5, but \"2\" + \"3\" glues text together to give \"23\". The quotes decide everything: str + str concatenates, int + int adds."
        },
        {
          title: "The swap — naive attempt vs Python idiom",
          code: String.raw`a = 3
b = 7
a = b      # a becomes 7; the 3 is lost
b = a      # b is still 7 — swap failed
print(a, b)

a, b = 3, 7
a, b = b, a   # right side evaluated first!
print(a, b)`,
          output: "7 7\n7 3",
          explain: "The naive swap loses a's value because a = b overwrites it before it can be copied. Tuple assignment evaluates b, a first and then rebinds both names — a perfect swap."
        }
      ],
      keyTerms: [
        { term: "variable", def: "A name bound to a value; the value can be read and replaced while the program runs." },
        { term: "assignment", def: "The statement name = value: evaluate the right side, then bind the name on the left to it." },
        { term: "keyword", def: "A reserved word that forms Python's grammar (if, while, def…) and cannot be used as a variable name." },
        { term: "dynamic typing", def: "Python's rule that a variable may be rebound to a value of a different type at any time." },
        { term: "bool", def: "The type with exactly two values, True and False — the result of every comparison." }
      ],
      misconceptions: [
        { wrong: "In x = 5, the = means 'x equals 5' as in mathematics.", right: "= is assignment: evaluate the right side, then bind the name. x = x + 1 makes perfect sense as 'rebind x to its old value plus one'." },
        { wrong: "Python variables must have their type declared, like int marks;", right: "Python is dynamically typed — the type travels with the value, and no declaration is ever written." },
        { wrong: "2.0 and 2 are the same type of value.", right: "2 is an int, 2.0 is a float — the decimal point decides. They compare equal numerically, but type() reports different classes." }
      ],
      check: [
        {
          q: "Which of these is NOT a valid Python variable name?",
          options: ["student_name", "marks2", "2nd_marks", "_total"],
          answer: 2,
          explain: "A name cannot begin with a digit. student_name, marks2 and _total are all valid."
        },
        {
          q: "What does type(3.0) return?",
          options: ["<class 'int'>", "<class 'float'>", "<class 'str'>", "<class 'bool'>"],
          answer: 1,
          explain: "Any number with a decimal point is a float, even when the fractional part is zero."
        },
        {
          q: "After x = 5 and then x = \"five\", what is x?",
          options: ["An error — a name cannot change type", "The int 5", "The string \"five\"", "Both values at once"],
          answer: 2,
          explain: "Dynamic typing allows rebinding: x now refers to the string \"five\". The old int is simply forgotten."
        }
      ]
    },
    {
      id: "py-operators",
      module: "python-basics",
      num: "2.2",
      name: "Operators & Expressions",
      short: "The arithmetic seven (+ − * / // % **), comparisons that return True/False, and the precedence ladder that decides which operation goes first.",
      prereqs: ["py-variables-types"],
      objectives: [
        "Use all seven arithmetic operators and predict each result, including // and % on negatives-free examples.",
        "Explain the difference between / (true division, float) and // (floor division, int).",
        "Apply the precedence ladder: ** first, then * / // %, then + −, left to right.",
        "Use comparison operators (== != > < >= <=) and state that they produce bool values.",
        "Combine conditions with and, or, not and use % to test even/odd and divisibility."
      ],
      notes: [
        "An <code>expression</code> is a combination of values, variables and <code>operators</code> that Python evaluates down to a single value. The arithmetic set has seven members. The familiar four: <code>+</code> addition, <code>-</code> subtraction, <code>*</code> multiplication, <code>/</code> division. Then three that make board papers interesting: <code>//</code> floor division (divide, drop the fraction), <code>%</code> modulo (the remainder after division), and <code>**</code> exponent (power). One line covers the most-tested fact of the chapter: <code>17 / 5</code> is <code>3.4</code> (always a float), <code>17 // 5</code> is <code>3</code> (floored), and <code>17 % 5</code> is <code>2</code> (because 17 = 5 × 3 + 2).",
        "The <code>modulo</code> operator % deserves special affection because it answers real questions directly. Is a number even? <code>n % 2 == 0</code>. Does 7 divide 91? <code>91 % 7 == 0</code>. What digit does a number end in? <code>n % 10</code>. Extract the last two digits of a year? <code>year % 100</code>. Whenever a problem talks about remainders, cycles, or every-kth-item, % is the tool. Note also that % and // form a pair: for any division, <code>(a // b) * b + a % b</code> rebuilds a exactly — a neat check examiners expect you to know.",
        "<code>Precedence</code> decides which operator binds first when an expression mixes several. The ladder, highest first: brackets <code>()</code>, then <code>**</code>, then <code>*  /  //  %</code>, then <code>+  -</code>, all evaluated left-to-right within the same rung. So <code>4 + 3 * 2 ** 2</code> becomes 4 + 3 × 4 = 16, NOT (4+3)×4 = 28. The classic safety net is brackets: when in doubt, add parentheses to make your intention the interpreter's instruction — and in traces, write one operation per line to show the order you used.",
        "<code>Comparison operators</code> ask questions instead of computing quantities: <code>==</code> equal to (TWO equals signs — one means assignment!), <code>!=</code> not equal, <code>&gt;</code>, <code>&lt;</code>, <code>&gt;=</code>, <code>&lt;=</code>. Every comparison returns a <code>bool</code>: <code>5 &gt; 3</code> is <code>True</code>, <code>marks == 88</code> is True only when marks holds exactly 88. The single most expensive typo in beginner Python is writing <code>if marks = 88:</code> — assignment inside a condition is a SyntaxError, precisely because the two jobs must never blur.",
        "Comparisons chain and combine. Python allows the mathematical range form directly: <code>0 &lt;= marks &lt;= 100</code> is legal and reads beautifully. For combining independent questions, the <code>logical operators</code> <code>and</code> (both sides must be True), <code>or</code> (at least one side True) and <code>not</code> (flips True/False) build any compound condition you need: <code>percentage &gt;= 80 and attendance &gt;= 75</code> gates an A grade on both requirements. Chapter 4 turns these into decisions; for now, practise evaluating them to a single True or False on paper."
      ],
      codeExamples: [
        {
          title: "The division family on one number pair",
          code: String.raw`a, b = 17, 5
print(a / b)    # true division
print(a // b)   # floor division
print(a % b)    # remainder
print((a // b) * b + a % b)   # rebuilds a`,
          output: "3.4\n3\n2\n17",
          explain: "/ gives the exact quotient 3.4 as a float; // drops the fraction to 3; % keeps the remainder 2. The final line shows the pair identity: 3 × 5 + 2 = 17."
        },
        {
          title: "Precedence, step by step",
          code: String.raw`print(4 + 3 * 2 ** 2)
print((4 + 3) * 2 ** 2)
print(2 ** 3 ** 2)   # ** is right-to-left!`,
          output: "16\n28\n512",
          explain: "2 ** 2 first (4), then 3 * 4 (12), then 4 + 12 = 16. Brackets force (4+3) first, giving 28. Even ** chains go right-to-left: 2 ** (3 ** 2) = 2 ** 9 = 512."
        },
        {
          title: "Comparisons and the even/odd test",
          code: String.raw`n = 42
print(n % 2 == 0)
print(n > 40 and n < 50)
print(n == 42 or n == 43)
print(not n < 100)`,
          output: "True\nTrue\nTrue\nFalse",
          explain: "n % 2 == 0 is the even test. The range check needs and; the choice needs or; not flips the answer — 42 < 100 is True, so not makes it False."
        }
      ],
      keyTerms: [
        { term: "expression", def: "Values, variables and operators combined into something Python evaluates to one value." },
        { term: "modulo (%)", def: "The remainder after floor division; the standard tool for even/odd and divisibility tests." },
        { term: "floor division (//)", def: "Division that drops the fractional part, returning an int when both operands are ints." },
        { term: "precedence", def: "The fixed priority order deciding which operator in an expression is applied first." },
        { term: "comparison operator", def: "==, !=, <, <=, >, >= — operators that ask a question and return True or False." }
      ],
      misconceptions: [
        { wrong: "/ and // do the same job.", right: "/ always returns the exact float quotient (17 / 5 = 3.4); // returns the floored int (17 // 5 = 3). Exams test this difference constantly." },
        { wrong: "% calculates a percentage.", right: "% is the remainder operator: 17 % 5 is 2. Percentages need arithmetic like obtained / total * 100." },
        { wrong: "In an expression without brackets, Python works strictly left to right.", right: "Precedence outranks position: ** beats * / // % which beat + -. Only within the same rung does left-to-right apply." }
      ],
      check: [
        {
          q: "The value of the expression 17 % 5 is:",
          options: ["3", "3.4", "2", "0"],
          answer: 2,
          explain: "17 = 5 × 3 + 2, so the remainder — and the value of 17 % 5 — is 2."
        },
        {
          q: "Following Python's operator precedence, what is 4 + 3 * 2 ** 2?",
          options: ["16", "20", "28", "12"],
          answer: 0,
          explain: "** first (2 ** 2 = 4), then * (3 × 4 = 12), then + (4 + 12 = 16)."
        },
        {
          q: "Which expression correctly tests whether n is an odd number?",
          options: ["n / 2 == 1", "n % 2 == 1", "n // 2 == 1", "n ** 2 == 1"],
          answer: 1,
          explain: "Odd numbers leave remainder 1 when divided by 2, so n % 2 == 1 is the standard odd test (and n % 2 == 0 tests even)."
        }
      ]
    },
    {
      id: "py-casting",
      module: "python-basics",
      num: "2.3",
      name: "Type Conversion (Casting)",
      short: "Turning \"17\" into 17: int(), float() and str(), why int(7.9) is 7 and not 8, and the one-line input recipe every program uses.",
      prereqs: ["py-operators"],
      objectives: [
        "Convert values with int(), float() and str() and predict each result.",
        "State that int() truncates toward zero — int(7.9) is 7, int(-7.9) is -7 — while round() rounds.",
        "Explain why input() always returns a str and cast it before arithmetic.",
        "Predict the ValueError raised by int(\"abc\") and the TypeError from \"17\" + 1.",
        "Reconstruct the standard recipe: number = int(input(prompt))."
      ],
      notes: [
        "Values of different types behave differently — lesson 2.1 showed \"2\" + \"3\" making \"23\" while 2 + 3 makes 5. <code>Type conversion</code> (or <code>casting</code>) is the deliberate act of producing a new value of a chosen type from an existing one, using three built-in functions: <code>int()</code>, <code>float()</code> and <code>str()</code>. Each returns a NEW value of the target type; the original value and variable are untouched unless you assign the result back. That last clause is the exam trap: <code>str(x)</code> on its own changes nothing — <code>x = str(x)</code> is what rebinds the name.",
        "<code>int()</code> converts floats and numeric strings to whole numbers, and its behaviour on floats is tested every year: it <code>truncates</code> — chops the fraction toward zero — it does NOT round. So <code>int(7.9)</code> is 7, <code>int(7.1)</code> is also 7, and <code>int(-7.9)</code> is -7. When you actually want nearest-value rounding, that is the separate <code>round()</code> function: <code>round(7.6)</code> is 8. Converting strings follows the same spirit: <code>int(\"45\")</code> is the integer 45, but <code>int(\"45.5\")</code> raises a <code>ValueError</code> — int() refuses decimal text; go through float first: <code>int(float(\"45.5\"))</code>.",
        "<code>float()</code> accepts ints and numeric strings (<code>float(7)</code> → 7.0, <code>float(\"3.14\")</code> → 3.14), and <code>str()</code> accepts anything (<code>str(88)</code> → \"88\", <code>str(True)</code> → \"True\"). Conversions fail loudly when the text is not a number at all: <code>int(\"abc\")</code> is a <code>ValueError</code>. Failing loudly is a feature — chapter 9's try/except exists precisely to catch these moments and ask the user again instead of crashing.",
        "The reason casting earns a whole lesson is one function: <code>input()</code>. Whatever the user types — digits, letters, spaces — input() hands you a <code>str</code>, always. Ask for an age with <code>age = input(\"Age: \")</code> and then write <code>age + 1</code>, and Python raises <code>TypeError: can only concatenate str</code> — you tried to add a number to text. The universal recipe, used in virtually every stdin-style challenge in the Labs, is one line: <code>age = int(input(\"Age: \"))</code> — read text and cast it in the same breath.",
        "Casting also polishes output. Adding a float to a message needs <code>str()</code> or, better, an f-string (next module): <code>\"Result: \" + str(percentage)</code> works, and <code>f\"Result: {percentage}\"</code> reads nicer. And remember the reverse direction — <code>str(4.0)</code> is \"4.0\", keeping the decimal point, because str() preserves the value's exact form. Trace every conversion as a two-column table (before → after) in your notebook; the habit turns the whole topic into free marks."
      ],
      codeExamples: [
        {
          title: "int() truncates, round() rounds",
          code: String.raw`print(int(7.9), int(7.1), int(-7.9))
print(round(7.9), round(7.4))
print(int("45") + 5)`,
          output: "7 7 -7\n8 7\n50",
          explain: "int() chops toward zero (7.9 → 7, -7.9 → -7); round() picks the nearest value (7.9 → 8, 7.4 → 7). int(\"45\") turns text into the integer 45, so 45 + 5 = 50."
        },
        {
          title: "The input() recipe — read and cast in one line",
          stdin: "12.5\n4",
          code: String.raw`price = float(input())
qty = int(input())
total = price * qty
print("Total:", total)`,
          output: "Total: 50.0",
          explain: "The program is fed 12.5 and then 4 (shown as Program input). Both arrive as text; casting at the same line makes the multiplication legal, and price × qty computes 50.0 as a float."
        },
        {
          title: "Two classic conversion errors",
          code: String.raw`print("17" + 1)`,
          output: "TypeError: can only concatenate str (not \"int\") to str",
          explain: "Python refuses to guess whether you wanted 18 or \"171\". Cast explicitly: int(\"17\") + 1 gives 18, or \"17\" + str(1) gives \"171\" — your choice, stated in code."
        }
      ],
      keyTerms: [
        { term: "casting / type conversion", def: "Producing a new value of a chosen type from an existing one with int(), float() or str()." },
        { term: "truncate", def: "To drop the fractional part toward zero — int(7.9) is 7, int(-7.9) is -7." },
        { term: "ValueError", def: "The runtime error when a conversion receives text that cannot be parsed, e.g. int(\"abc\")." },
        { term: "TypeError", def: "The runtime error when an operation mixes incompatible types, e.g. \"17\" + 1." },
        { term: "round()", def: "The built-in that rounds to the nearest value — the correct tool when int()'s truncation is not what you mean." }
      ],
      misconceptions: [
        { wrong: "int(7.9) rounds up to 8.", right: "int() truncates: the fraction is discarded, giving 7. Rounding is round()'s job." },
        { wrong: "str(marks) changes the variable marks into a string.", right: "It returns a NEW string value; marks itself is unchanged unless you assign: marks = str(marks)." },
        { wrong: "int(\"45.5\") is 45.5 or 45.", right: "int() rejects decimal text with a ValueError. Convert through float first: int(float(\"45.5\"))." }
      ],
      check: [
        {
          q: "What is the value of int(\"45\") + 5?",
          options: ["\"455\"", "50", "455", "TypeError"],
          answer: 1,
          explain: "int(\"45\") converts the text to the number 45, so the addition is numeric: 50."
        },
        {
          q: "Which statement converts the string \"45\" into the integer 45?",
          options: ["float(\"45\")", "int(\"45\")", "str(\"45\")", "num(\"45\")"],
          answer: 1,
          explain: "int() parses digit text into an integer; float(\"45\") would give 45.0 and str() returns the string unchanged."
        },
        {
          q: "input() always returns:",
          options: ["An int if the user typed digits", "A float if the user typed a decimal", "A str, whatever the user typed", "A bool depending on yes/no"],
          answer: 2,
          explain: "input() hands you the typed characters as a str. Casting with int() or float() is your job — the standard one-line recipe."
        }
      ]
    },
    {
      id: "py-input-output",
      module: "python-io-strings",
      num: "3.1",
      name: "print(), input() & Escape Sequences",
      short: "Talking to the user: print with sep and end, prompts that make input() friendly, and the backslash codes \\n and \\t that shape output.",
      prereqs: ["py-casting"],
      objectives: [
        "Print multiple values in one call and control the separator with sep.",
        "Suppress or replace the automatic newline using end.",
        "Write input() with a clear prompt and cast the result in the same line.",
        "Use the escape sequences \\n, \\t, \\\\ and \\\" inside strings.",
        "Format a small receipt/table of output using \\n and \\t."
      ],
      notes: [
        "<code>print()</code> is the first function every Python programmer meets, and it is more configurable than it looks. Pass several values separated by commas and print outputs them in order with a single space between each — <code>print(\"Marks:\", 88)</code> gives <code>Marks: 88</code>. The space is just the default value of the <code>sep</code> (separator) parameter: <code>print(\"A\", \"B\", sep=\"-\")</code> gives <code>A-B</code>, and <code>sep=\"\"</code> glues values with nothing between them. <code>sep</code> answers 'what goes BETWEEN my values?' and is a favourite 2-mark question.",
        "The other default worth mastering: print finishes each call by moving to a new line. That newline is the value of the <code>end</code> parameter — by default <code>end=\"\\n\"</code>. Override it and consecutive prints share a line: <code>print(1, end=\" \"); print(2)</code> outputs <code>1 2</code> instead of stacking them. Building progress bars, rows of a pattern and comma-separated lines all use <code>end</code>; the pattern-printing challenges in the Labs lean on it heavily.",
        "<code>input()</code> pauses the program and waits for the user to type a line and press Enter. Its one optional argument is the <code>prompt</code> — the text shown to the user before they type: <code>name = input(\"Your name: \")</code>. Without a prompt the program sits there silently, which feels broken to the person using it, so professional code always prompts. Remember lesson 2.2b: whatever arrives comes back as a <code>str</code>, so numbers arrive pre-quoted and the cast belongs on the same line: <code>age = int(input(\"Age: \"))</code>.",
        "Some characters cannot be typed directly into a string — a newline, a tab, a quote that would end the string early. <code>Escape sequences</code> solve this: a backslash tells Python 'the next character is special'. The working set: <code>\\n</code> newline, <code>\\t</code> tab, <code>\\\\</code> a literal backslash, <code>\\\"</code> a double quote inside a double-quoted string, and <code>\\'</code> similarly for single quotes. <code>print(\"Name:\\tAyesha\\nRoll:\\t41\")</code> prints two tab-aligned lines. Escape sequences are how one print can lay out a whole receipt.",
        "Output design is examinable: 'Write a program that reads two numbers and prints their sum, formatted as ...' appears in every past paper. The recipe is always the same — prompt, read, cast, compute, print with a labelled message. Keep labels human (<code>Total = 50</code>, not <code>50</code>), align columns with <code>\\t</code>, and build multi-line blocks with <code>\\n</code> before resorting to extra print calls. The next lessons give you f-strings, which make all of this even cleaner — but <code>sep</code>, <code>end</code> and escapes remain the fundamentals underneath."
      ],
      codeExamples: [
        {
          title: "sep and end — the two dials of print",
          code: String.raw`print("A", "B", "C")            # default sep and end
print("A", "B", "C", sep="-")   # custom separator
print("Loading", end="... ")    # no newline
print("done")                   # continues the line`,
          output: "A B C\nA-B-C\nLoading... done",
          explain: "Default sep is one space and default end is a newline. sep=\"-\" replaces the between-values text; end=\"... \" replaces the newline, so the next print continues on the same line."
        },
        {
          title: "Input, cast in one line",
          stdin: "Ayesha\n17",
          code: String.raw`name = input()
age = int(input())
print("Salam,", name + "!")
print("Next year you will be", age + 1)`,
          output: "Salam, Ayesha!\nNext year you will be 18",
          explain: "The program is fed Ayesha, then 17. In a real terminal you would add a prompt inside input() — input(\"Your name: \") — so the user knows what to type. age is cast with int() immediately, so age + 1 does real arithmetic: 18, not \"171\"."
        },
        {
          title: "Escape sequences build a formatted receipt",
          code: String.raw`print("Item\tQty\tPrice")
print("Pen\t4\t50.0")
print("Total\t\t" + str(4 * 12.5))
print("She said: \"Bring the receipt\"")`,
          output: "Item\tQty\tPrice\nPen\t4\t50.0\nTotal\t\t50.0\nShe said: \"Bring the receipt\"",
          explain: "\\t jumps to the next tab stop, aligning the columns; \\n (not needed here — print adds one) would break lines; \\\" places quote marks inside the double-quoted string."
        }
      ],
      keyTerms: [
        { term: "prompt", def: "The message printed by input() before waiting, telling the user what to type." },
        { term: "sep", def: "print's separator parameter — the text placed between values (default: one space)." },
        { term: "end", def: "print's terminator parameter — the text placed after the last value (default: a newline)." },
        { term: "escape sequence", def: "A backslash pair (\\n, \\t, \\\\, \\\") representing a character that cannot be typed directly." },
        { term: "newline", def: "The invisible character that moves output to the next line; \\n inside strings, print's default end." }
      ],
      misconceptions: [
        { wrong: "print() always starts a fresh line before printing.", right: "The newline comes AFTER each call (that is end=\"\\n\"). print(1, end=\"\") leaves the line open for the next print." },
        { wrong: "input() can return an int when the user types digits.", right: "input() always returns a str. \"17\" is text until you cast it: int(input(...))." },
        { wrong: "\\n prints the two characters backslash and n.", right: "Inside a string literal, \\n is the newline character. To print a literal backslash-n you would write \"\\\\n\"." }
      ],
      check: [
        {
          q: "What does print(\"x\", \"y\", sep=\"*\") output?",
          options: ["x y", "x*y", "x, y", "xy"],
          answer: 1,
          explain: "sep replaces the default single space between values with *, giving x*y."
        },
        {
          q: "Which line keeps the next print() on the SAME line?",
          options: ["print(\"A\")", "print(\"A\", end=\"\")", "print(\"A\\n\")", "print(\"A\", sep=\"\")"],
          answer: 1,
          explain: "end=\"\" replaces the default newline with nothing, so the output line stays open for the next print."
        },
        {
          q: "The user types 25 at the prompt. What is returned by input(\"Age: \")?",
          options: ["The int 25", "The float 25.0", "The string \"25\"", "The bool True"],
          answer: 2,
          explain: "input() always returns text — the three characters \"25\". Cast with int(input(...)) before arithmetic."
        }
      ]
    },
    {
      id: "py-strings",
      module: "python-io-strings",
      num: "3.2",
      name: "String Indexing & Slicing",
      short: "Text as a numbered chain of characters: indexes from 0, negative indexes from the end, slices that stop before the stop — and why strings refuse to be edited in place.",
      prereqs: ["py-input-output"],
      objectives: [
        "Index single characters with positive and negative indexes and state that counting starts at 0.",
        "Extract sub-strings with [start:stop] and [start:stop:step], including [::-1].",
        "Use len() to measure a string and predict the IndexError at s[len(s)].",
        "Explain string immutability and the TypeError from s[0] = \"J\".",
        "Build new strings from pieces — concatenation and repetition."
      ],
      notes: [
        "A <code>string</code> is an ordered chain of characters, and Python numbers every character with an <code>index</code> — starting at zero, not one. For <code>word = \"PYTHON\"</code>: <code>word[0]</code> is \"P\", <code>word[1]</code> is \"Y\", … <code>word[5]</code> is \"N\". Asking for <code>word[6]</code> raises <code>IndexError: string index out of range</code>, because a 6-character string owns indexes 0-5. The zero-based rule is the single most quoted fact on ICS papers; drill it until <code>s[0]</code> reflexively means 'first character'.",
        "Negative indexes count from the right end and are legal, documented Python — not a trick: <code>word[-1]</code> is the last character (\"N\"), <code>word[-2]</code> the second last (\"O\"), and generally <code>s[-n]</code> is <code>s[len(s)-n]</code>. The pair of rules together gives you a two-way map: position 0 from the left is position -len(s) from the right. Examiners adore questions like 'What is \"QUIZ\"[-3]?' — trace it calmly: -3 counts U, I from the end... it is \"U\".",
        "A <code>slice</code> copies out a section: <code>s[start:stop]</code> starts at index <code>start</code> and stops <em>before</em> index <code>stop</code> — the stop character is never included. In \"PYTHON\", <code>word[1:4]</code> is \"YTH\" (indexes 1, 2, 3). The stop-excluded rule hides a gift: the slice's length is exactly <code>stop − start</code>. Omit either side: <code>word[:3]</code> means 'from the beginning', <code>word[3:]</code> means 'to the end', <code>word[:]</code> copies everything. A third number, the <code>step</code>, skips: <code>word[::2]</code> takes every second character (\"PTO\"), and the famous <code>word[::-1]</code> walks backwards — the one-line string reversal every paper includes.",
        "Strings are <code>immutable</code>: once created, no character can be swapped. <code>word[0] = \"J\"</code> raises <code>TypeError: 'str' object does not support item assignment</code>. This is not a limitation to fight but a design to use — strings are safe to share, hash and cache precisely because nothing can change them underneath you. To 'modify' a string you build a new one: <code>word = \"J\" + word[1:]</code> produces \"JYTHON\", and every string method you will meet next lesson (upper(), replace(), strip()…) returns a new string for the same reason.",
        "New strings also come from <code>concatenation</code> (+, joining two strings) and <code>repetition</code> (*, repeating one): <code>\"-\" * 20</code> draws a divider, <code>\"ha\" * 3</code> is \"hahaha\", and <code>first + \" \" + last</code> builds full names. The classic companion error lives here: <code>\"Age: \" + 18</code> is a TypeError because str + int is undefined — cast with <code>str(18)</code> or, better, use an f-string next lesson. With indexing, slicing, len() and these two operators, you can already dissect and rebuild any text the board can throw at you."
      ],
      codeExamples: [
        {
          title: "Indexes from both ends",
          code: String.raw`word = "PYTHON"
print(word[0], word[3], word[5])
print(word[-1], word[-3])
print(len(word))`,
          output: "P H N\nN H\n6",
          explain: "Forward indexes start at 0 (word[3] is the 4th character, H); negative indexes count from the end (word[-3] is H as well). len() reports 6 characters owning indexes 0-5."
        },
        {
          title: "Slices: start included, stop excluded",
          code: String.raw`word = "PYTHON"
print(word[1:4])    # indexes 1,2,3
print(word[:3])     # beginning to before 3
print(word[3:])     # from 3 to the end
print(word[::-1])   # step -1: reversed`,
          output: "YTH\nPYT\nHON\nNOHTYP",
          explain: "word[1:4] stops before 4, so only three characters come out — length equals stop − start. Omitted sides mean 'from the edge', and step -1 walks the string backwards."
        },
        {
          title: "Immutability — build a new string instead",
          code: String.raw`word = "PYTHON"
word[0] = "J"`,
          output: "TypeError: 'str' object does not support item assignment",
          explain: "Strings cannot be edited in place. The fix creates a new string: word = \"J\" + word[1:] gives \"JYTHON\", rebinding the name to the fresh value."
        }
      ],
      keyTerms: [
        { term: "index", def: "A character's position in a string, counted from 0; negative indexes count from the end." },
        { term: "slice", def: "A copied section of a string, s[start:stop:step]; the stop index is excluded." },
        { term: "step", def: "The optional third slice number — how far to jump each time; -1 reverses the string." },
        { term: "immutable", def: "Cannot be changed after creation — strings are immutable; 'editing' means building a new string." },
        { term: "len()", def: "Built-in returning the number of characters; the last valid index is len(s) − 1." }
      ],
      misconceptions: [
        { wrong: "word[1] is the first character.", right: "Indexing starts at 0, so word[0] is first and word[1] is the second character — the classic examiner trap." },
        { wrong: "The slice word[1:4] includes word[4].", right: "Slices stop BEFORE the stop index: word[1:4] yields indexes 1, 2, 3 — exactly three characters." },
        { wrong: "You can fix one letter with word[0] = \"J\".", right: "Strings are immutable — that line raises a TypeError. Build a new string: \"J\" + word[1:]." }
      ],
      check: [
        {
          q: "For s = \"QUIZ\", what is s[-3]?",
          options: ["\"Q\"", "\"U\"", "\"I\"", "\"Z\""],
          answer: 1,
          explain: "Negative indexes count from the end: s[-1] is Z, s[-2] is I, s[-3] is U."
        },
        {
          q: "What does \"PYTHON\"[1:4] return?",
          options: ["\"PYTH\"", "\"YTH\"", "\"YTHO\"", "\"THO\""],
          answer: 1,
          explain: "The slice starts at index 1 and stops before index 4, taking exactly the characters at indexes 1, 2 and 3: YTH."
        },
        {
          q: "Which expression reverses the string s?",
          options: ["s.sort(-1)", "s[::-1]", "reverse(s)", "s[-1]"],
          answer: 1,
          explain: "The slice [::-1] walks the whole string with step -1 — the standard one-line reversal."
        }
      ]
    },
    {
      id: "py-string-formatting",
      module: "python-io-strings",
      num: "3.3",
      name: "String Methods & f-strings",
      short: "upper(), lower(), strip(), replace(), split() and join() — plus f-strings, the cleanest way to mix text and numbers in one readable line.",
      prereqs: ["py-strings"],
      objectives: [
        "Call the common string methods and state that each returns a NEW string.",
        "Clean user input with strip() and lower()/upper() before comparing.",
        "Break a sentence into words with split() and rebuild text with join().",
        "Substitute values into text with f-strings, including formatting numbers as {value:.2f}.",
        "Choose between + concatenation and f-strings and justify the choice."
      ],
      notes: [
        "A <code>method</code> is a function attached to a value and called with a dot: <code>name.upper()</code>, <code>sentence.split()</code>. Strings ship with a whole toolbox of them, and five do most of the work. <code>upper()</code> and <code>lower()</code> change case. <code>strip()</code> removes surrounding whitespace — invisible spaces users accidentally type around input are the classic bug it prevents. <code>replace(old, new)</code> substitutes every occurrence. <code>split()</code> cuts a string into a <em>list</em> of pieces (default: cut at every run of whitespace), and <code>join()</code> glues a list of strings back together with a chosen glue: <code>\" \".join(words)</code>.",
        "The law that governs all of them is immutability from last lesson: <strong>every string method returns a new string</strong> and leaves the original untouched. <code>name = \"ayesha\"</code> followed by <code>name.upper()</code> alone prints nothing and changes nothing — the new string \"AYESHA\" is created and dropped. The working pattern is assignment: <code>name = name.upper()</code>. This one sentence — 'methods return new strings' — is the most-marked misconception in the strings chapter, and it follows directly from the TypeError you saw with word[0] = \"J\".",
        "<code>f-strings</code> are Python's modern answer to building messages: prefix the quote with f and drop variables — or any expression — inside braces. <code>f\"Name: {name}\"</code>, <code>f\"Total: {price * qty}\"</code>, <code>f\"Next year: {age + 1}\"</code>. Inside the braces you may compute, call functions and index — the expression runs and its result is placed into the text. Compared with <code>\"Total: \" + str(total)</code>, the f-string version needs no casting gymnastics, keeps the sentence in one readable piece, and refuses to raise the str+int TypeError because substitution handles every type.",
        "F-strings also format numbers on request with a <code>format specifier</code> after a colon: <code>{percentage:.2f}</code> means 'as a fixed-point number with exactly 2 decimal places'. <code>f\"{81.45454:.2f}%\"</code> prints <code>81.45%</code>; <code>f\"{1234567.891:,.2f}\"</code> adds thousands separators: 1,234,567.89. Rounding for display is not the same as rounding the stored value — <code>percentage</code> keeps its full precision and only the output is tidied, which is exactly what a good report wants. Padding and alignment (<code>{name:&gt;10}</code>) exist too, but :.2f is the workhorse for this course.",
        "Put the toolbox together and every input-handling chore becomes a one-liner: normalise a search term with <code>query.strip().lower()</code>, count the words in a paragraph with <code>len(paragraph.split())</code>, initials with <code>full[0] + \".\"</code> after splitting, and clean reports with f-strings. These five methods plus f-strings cover approximately everything the board asks under 'string handling' — and the Labs' io-strings tier drills each one until it is automatic."
      ],
      codeExamples: [
        {
          title: "Cleaning input before comparing",
          stdin: "  Islamabad ",
          code: String.raw`answer = input()
answer = answer.strip().lower()
print(answer == "islamabad")`,
          output: "True",
          explain: "The fed input carries leading/trailing spaces and mixed case. strip() removes the edges, lower() normalises the case — and the comparison succeeds. Cleaning input is the first step of every robust program."
        },
        {
          title: "split() and join(): a sentence in, a sentence out",
          code: String.raw`sentence = "ICS students learn Python"
words = sentence.split()
print(len(words), words)
print("-".join(words))
print(" ".join(reversed(words)))`,
          output: "4 ['ICS', 'students', 'learn', 'Python']\nICS-students-learn-Python\nPython learn students ICS",
          explain: "split() with no argument cuts at whitespace runs, returning a list of 4 words. join() glues them back with any separator — here a hyphen, and reversed() feeds the words back in opposite order."
        },
        {
          title: "f-strings with expressions and :.2f",
          code: String.raw`name = "Ayesha"
obtained, total = 448, 550
percentage = obtained / total * 100
print(f"{name} scored {obtained}/{total}")
print(f"Percentage: {percentage:.2f}%")
print(f"Next year target: {percentage + 5:.1f}%")`,
          output: "Ayesha scored 448/550\nPercentage: 81.45%\nNext year target: 86.5%",
          explain: "Anything inside the braces is evaluated — variables, arithmetic, even new expressions. The :.2f specifier trims the display to 2 decimal places while the stored value keeps full precision."
        }
      ],
      keyTerms: [
        { term: "method", def: "A function attached to a value, called with a dot: name.upper(), sentence.split()." },
        { term: "strip()", def: "Returns the string without leading/trailing whitespace — the standard input-cleaner." },
        { term: "split()", def: "Cuts a string into a list of pieces; with no argument it splits at every whitespace run." },
        { term: "join()", def: "Glues a list of strings together with the given separator: \"-\".join(items)." },
        { term: "f-string", def: "A string prefixed with f that evaluates {expressions} inline; {x:.2f} formats a number to 2 decimal places." }
      ],
      misconceptions: [
        { wrong: "name.upper() changes the variable name in place.", right: "Every string method returns a NEW string — capture it: name = name.upper(). The original is never modified." },
        { wrong: "split() always splits on commas.", right: "With no argument, split() cuts at any run of whitespace. To split on commas you must ask: s.split(\",\")." },
        { wrong: "f\"{x:.2f}\" changes x to 2 decimal places.", right: "It only formats the DISPLAY of x inside that string; x keeps its full precision. Use round(x, 2) to actually round the stored value." }
      ],
      check: [
        {
          q: "s = \" hello \". What is s.strip()?",
          options: ["\"hello\"", "\" hello\"", "\"hello \"", "\"hello\\t\""],
          answer: 0,
          explain: "strip() removes leading and trailing whitespace, leaving the inner characters untouched: \"hello\"."
        },
        {
          q: "After city = \"lahore\" and city.upper(), what does print(city) show?",
          options: ["LAHORE", "lahore", "Lahore", "Nothing"],
          answer: 1,
          explain: "Methods return new strings; city was never reassigned, so it still holds \"lahore\". city = city.upper() would be needed to keep LAHORE."
        },
        {
          q: "Which print shows the value of average with exactly 2 decimal places?",
          options: ["print(f\"{average}\")", "print(f\"{average:.2f}\")", "print(average(2))", "print(\"%.2\" % average)"],
          answer: 1,
          explain: "The format specifier :.2f inside an f-string renders the number as fixed-point text with exactly two decimal places."
        }
      ]
    }
  ];
  N.csCurriculumCore = N.csCurriculumCore || [];
  N.csCurriculumCore = N.csCurriculumCore.concat(TOPICS);
})(window.NERDLYY = window.NERDLYY || {});
