/* Nerdlyy CS curriculum — module manifest, decision & loop topics, and the
   N.csData merger. Loaded AFTER cs-curriculum-core.js and
   cs-curriculum-extra.js (both push topic arrays into N.csCurriculumCore /
   N.csCurriculumExtra); this file owns the module list, adds the remaining
   Python-chapter topics (4 conditionals, 5 loops) and exposes the API:

     N.csData.MODULES            10 Python modules (the ICS Part-1 chapter)
     N.csData.TOPICS             { id → topic }
     N.csData.topicsByModule(m)  lessons of one module, ordered by num
     N.csData.relatedTopics(id)  prereqs + topics that build on this one
     N.csData.countsForModule(m) { lessons, challenges } */
(function (N) {
  'use strict';

  /* ---------------- module manifest: the Python chapter ---------------- */
  /* icon: topical SVG from the local asset pack (assets/icons/topics/python/). */
  var MODULES = [
    { id: "python-intro", num: 1, name: "Getting Started with Python", blurb: "What Python is, the IDE, your first program and the habits that make code readable.", icon: "icons/topics/python/python.svg" },
    { id: "python-basics", num: 2, name: "Variables, Types & Operators", blurb: "Storing values, the four core types, arithmetic, precedence and casting.", icon: "icons/topics/python/variable.svg" },
    { id: "python-io-strings", num: 3, name: "Input, Output & Strings", blurb: "print and input, indexing and slicing text, string methods and f-strings.", icon: "icons/topics/python/string.svg" },
    { id: "python-conditionals", num: 4, name: "Making Decisions", blurb: "if, elif, else, boolean logic and nested conditions — programs that choose.", icon: "icons/topics/python/conditionals.svg" },
    { id: "python-loops", num: 5, name: "Loops & Repetition", blurb: "while, for, range, accumulator patterns, break and continue.", icon: "icons/topics/python/for-loop.svg" },
    { id: "python-data-structures", num: 6, name: "Lists, Tuples, Dictionaries & Sets", blurb: "Python's four workhorse containers and when to reach for each.", icon: "icons/topics/python/dictionary.svg" },
    { id: "python-functions", num: 7, name: "Functions & Modules", blurb: "Defining and calling functions, parameters, scope and imports.", icon: "icons/topics/python/functions.svg" },
    { id: "python-algorithms", num: 8, name: "Algorithms & Problem Solving", blurb: "Searching, sorting, efficiency and recursion — the thinking tools.", icon: "icons/topics/python/bubble-sort.svg" },
    { id: "python-exceptions", num: 9, name: "Errors & Exceptions", blurb: "What errors mean, try/except and debugging like a professional.", icon: "icons/topics/python/try-except.svg" },
    { id: "python-data-analysis", num: 10, name: "Data Analysis with Python", blurb: "Records, statistics and readable reports from real datasets.", icon: "icons/topics/python/data-visualization.svg" }
  ];

  /* ---------------- module 4: conditionals ---------------- */
  var TOPICS = [
    {
      id: "py-conditionals",
      module: "python-conditionals",
      num: "4.1",
      name: "if, elif & else",
      short: "Programs that decide: the if statement, indentation as Python's grammar, elif chains and the else safety net.",
      prereqs: ["py-string-formatting"],
      objectives: [
        "Write if / elif / else blocks with correct four-space indentation.",
        "Explain that indentation — not brackets — defines which statements belong to a branch.",
        "Trace a multi-way elif ladder and state that exactly one branch (or none) runs.",
        "Predict the output of programs that combine comparisons with print.",
        "Spot and fix the classic errors: missing colon, = inside a condition, wrong indent."
      ],
      notes: [
        "Until now every program ran every line. Conditions change that: an <code>if statement</code> runs its block only when a question evaluates to True. The shape is <code>if condition:</code> — note the colon — followed by an indented block of statements. The <code>condition</code> is any expression that produces True or False (the comparison and logic operators from chapter 2), and the <code>block</code> is everything indented under the if. When the condition is False, Python skips the whole block and continues below it.",
        "Indentation is not cosmetic in Python — it <strong>is</strong> the grammar. Other languages wrap blocks in { }; Python measures the spaces. The convention is four spaces per level, and every line of a block must use the same depth or Python answers with <code>IndentationError</code>. This is also why a missing colon is the beginner's classic: <code>if marks &gt;= 50</code> without the colon is a <code>SyntaxError</code>, flagged before the program even starts. Both mistakes are one-glance fixes once you can read the error's line number.",
        "Two-way choices add <code>else:</code> — no condition, just a colon — whose block runs when the if's condition was False. Exactly one of the two blocks runs, never both, never neither. Multi-way choices stack <code>elif</code> (short for else-if) between them, and Python checks the ladder from the top: the first condition that is True runs its block and skips the rest of the ladder entirely. The <code>else</code> at the bottom is the safety net that catches every case no condition claimed. For grade bands, BMI categories or menu handling, the elif ladder IS the answer.",
        "Trace any ladder with a two-column table: condition on the left, verdict True/False on the right, stopping at the first True. The subtle point that loses marks: conditions are checked <em>in order</em>, so an over-broad condition earlier in the ladder can shadow a later one. <code>if percentage &gt;= 40:</code> placed above <code>elif percentage &gt;= 80:</code> makes the A-grade branch unreachable — every percentage ≥ 80 is also ≥ 40 and gets caught first. Order ladders from most specific to most general.",
        "Conditionals compose with everything you already know: the condition can call functions (<code>if name.strip() == \"\":</code>), use boolean operators (<code>if marks &gt;= 80 and attendance &gt;= 75:</code>), or chain comparisons (<code>if 33 &lt;= marks &lt;= 100:</code>). And blocks nest — an if inside an if — which the next lessons cover properly. What stays constant is the discipline: colon, four spaces, one question at a time, and a trace table whenever the branches get deep."
      ],
      codeExamples: [
        {
          title: "Pass or fail — the two-way form",
          stdin: "61",
          code: String.raw`marks = int(input())
if marks >= 33:
    print("Pass")
    print("Well done!")
else:
    print("Fail")
    print("Retry the paper")`,
          output: "Pass\nWell done!",
          explain: "The fed mark is 61, so the condition 61 >= 33 is True: the if-block's two lines run and the else-block is skipped. Feed 20 instead and the verdicts swap. Exactly one block ever runs."
        },
        {
          title: "The grade ladder — first True wins",
          stdin: "74",
          code: String.raw`percentage = int(input())
if percentage >= 80:
    grade = "A+"
elif percentage >= 70:
    grade = "A"
elif percentage >= 60:
    grade = "B"
else:
    grade = "C or below"
print("Grade:", grade)`,
          output: "Grade: A",
          explain: "The fed 74 fails the ≥ 80 check but passes ≥ 70, so grade becomes \"A\" and the remaining ladder is skipped. Ladders must be ordered from most specific to most general."
        },
        {
          title: "One-line if for tiny choices",
          code: String.raw`n = 7
parity = "even" if n % 2 == 0 else "odd"
print(n, "is", parity)`,
          output: "7 is odd",
          explain: "The conditional expression (ternary) chooses between two values inside one line — perfect for assignments, less readable for long logic. The statement form remains the workhorse."
        }
      ],
      keyTerms: [
        { term: "condition", def: "An expression that evaluates to True or False and decides whether a branch runs." },
        { term: "block", def: "The statements indented under if / elif / else that run together as one unit." },
        { term: "elif", def: "else-if — the next question in a ladder, checked only when every earlier condition was False." },
        { term: "IndentationError", def: "The error raised when a block's lines are not indented consistently." },
        { term: "ladder", def: "A chain of if / elif / else tests checked top to bottom; the first True wins." }
      ],
      misconceptions: [
        { wrong: "Every condition in an elif ladder is checked.", right: "Checking stops at the first True — its block runs and the rest of the ladder is skipped entirely." },
        { wrong: "Indentation only makes code look neat.", right: "In Python, indentation defines block membership. Wrong indent depth is not style — it is an IndentationError or a different program." },
        { wrong: "if marks = 88: is how you test equality.", right: "= assigns; == compares. Assignment inside a condition is a SyntaxError that protects you from this exact bug." }
      ],
      check: [
        {
          q: "n = 15. What does this print?\nif n > 10:\n    print(\"A\")\nelif n > 5:\n    print(\"B\")\nelse:\n    print(\"C\")",
          options: ["A then B", "B", "A", "C"],
          answer: 2,
          explain: "n > 10 is True, so \"A\" prints and the whole remaining ladder — including the True-looking n > 5 — is skipped."
        },
        {
          q: "What follows an if statement's condition and starts its block?",
          options: ["Then", "{ }", "A colon :", "The word begin"],
          answer: 2,
          explain: "Python blocks start with a colon and are defined by indentation — there are no braces and no then keyword."
        },
        {
          q: "In an if/elif/else ladder, how many blocks can run?",
          options: ["All whose conditions are True", "Exactly one", "At least one, maybe more", "Exactly two"],
          answer: 1,
          explain: "The first True condition's block runs; everything else in the ladder is skipped. The else (if present) runs only when no condition was True — still just one block."
        }
      ]
    },
    {
      id: "py-boolean-logic",
      module: "python-conditionals",
      num: "4.2",
      name: "Comparison & Logical Operators",
      short: "Combining questions: and, or, not with their precedence order, chained range checks, and the truth tables the exam loves to ask.",
      prereqs: ["py-conditionals"],
      objectives: [
        "Build compound conditions with and, or and not and evaluate them to a single bool.",
        "State the precedence: not binds tightest, then and, then or.",
        "Use Python's chained comparison form 0 <= x <= 100 correctly.",
        "Complete two-column truth tables for and and or.",
        "Rewrite a nested condition as a compound one and choose the clearer version."
      ],
      notes: [
        "Real decisions rarely rest on one question. A merit scholarship needs marks <em>and</em> attendance; a warning fires when the temperature is too high <em>or</em> the pressure too low; an alarm sounds when the system is <em>not</em> armed. Python's three <code>logical operators</code> express exactly this. <code>A and B</code> is True only when both sides are True. <code>A or B</code> is True when at least one side is True (including both). <code>not A</code> flips its single operand. Each of A and B is itself a bool — usually a comparison like <code>marks &gt;= 80</code>.",
        "The <code>truth tables</code> are short enough to memorise and appear on papers as explicit questions. For and: True/True → True; True/False, False/True, False/False → False. For or: only False/False → False; the other three combinations → True. For not: not True is False, not False is True. A useful reading: <code>and</code> is strict (one failure fails everything), <code>or</code> is generous (one success saves everything). When in doubt in an exam, rebuild the table for the actual values rather than trusting intuition.",
        "Precedence matters the moment operators mix: <code>not</code> binds tightest, then <code>and</code>, then <code>or</code> — with comparisons binding tighter than all three. So <code>not a == b or c &gt; d</code> parses as <code>(not (a == b)) or (c &gt; d)</code>. The professional habit is not to memorise beyond this but to parenthesise: <code>(marks &gt;= 80) and (attendance &gt;= 75)</code> costs nothing and reads instantly. Brackets in logic are like brackets in arithmetic — they trade a little ink for absolute clarity.",
        "Python has one more elegance most languages lack: <code>chained comparisons</code>. The mathematical range check <code>0 &lt;= marks &lt;= 100</code> is valid Python and means exactly <code>0 &lt;= marks and marks &lt;= 100</code> — the variable is written once and evaluated once. This form kills the classic beginner bug <code>0 &lt;= marks &lt;= 100</code> written as <code>0 &lt;= marks or marks &lt;= 100</code> (always True — every number satisfies at least one half). Whenever a condition describes a range, the chain form is the right spelling.",
        "Finally, meet <code>short-circuit evaluation</code>: Python evaluates compound conditions left to right and stops as soon as the answer is decided. In <code>A and B</code>, if A is False the whole thing is False — B is never even computed. In <code>A or B</code>, a True A settles it. Programs exploit this for safety: <code>if n != 0 and total / n &gt; 0.5:</code> guards the division — when n is 0, the dangerous right side never runs. Remember the order (guard on the left) and the trick is yours for life."
      ],
      codeExamples: [
        {
          title: "Truth tables, printed",
          code: String.raw`print(True and True, True and False)
print(False or True, False or False)
print(not True, not (4 > 10))`,
          output: "True False\nTrue False\nFalse True",
          explain: "and is strict — one False fails it. or is generous — one True saves it. not flips its operand; not (4 > 10) is not False, i.e. True."
        },
        {
          title: "Precedence and the bracket habit",
          code: String.raw`marks, attendance = 84, 70
print(marks >= 80 and attendance >= 75)
print(not marks < 80 or attendance >= 75)
print(marks >= 80 and not attendance >= 75)`,
          output: "False\nTrue\nTrue",
          explain: "Line 1: both questions needed True, attendance failed. Line 2: not binds first — (not (84 < 80)) = True, so the or is True without reading further. Line 3: marks passes and not (70 >= 75) is also True, so the and prints True."
        },
        {
          title: "Range chains and short-circuit safety",
          code: String.raw`marks = 112
print(0 <= marks <= 100)

total, n = 180, 0
if n != 0 and total / n > 10:
    print("high average")
else:
    print("guarded — division never ran")`,
          output: "False\nguarded — division never ran",
          explain: "The chain 0 <= 112 <= 100 fails at the second link. In the guard, n != 0 is False, so and short-circuits: total / n is never evaluated and the ZeroDivisionError never happens."
        }
      ],
      keyTerms: [
        { term: "compound condition", def: "Several questions joined with and / or / not into one True-or-False expression." },
        { term: "truth table", def: "A table listing every input combination of a logical operator and its output." },
        { term: "short-circuit", def: "Stopping evaluation as soon as the result is decided — the right side of and/or may never run." },
        { term: "chained comparison", def: "The form lo <= x <= hi, equivalent to lo <= x and x <= hi but written and evaluated once." },
        { term: "guard", def: "A safety condition placed first (usually with and) so a risky operation only runs when it is safe." }
      ],
      misconceptions: [
        { wrong: "A or B means 'either A or B but not both'.", right: "Python's or is inclusive: True or True is True. (The exclusive version exists but is spelled differently.)" },
        { wrong: "not and or have equal priority, so read left to right.", right: "not binds tightest, then and, then or. Comparisons bind tighter than all of them — and brackets beat everything." },
        { wrong: "0 <= x or x <= 100 tests whether x is in range.", right: "That is always True — every number passes at least one half. Range checks need and (or the chained form)." }
      ],
      check: [
        {
          q: "What is (5 > 3) and (2 == 2) or (1 > 9)?",
          options: ["False", "True", "Error", "None"],
          answer: 1,
          explain: "and binds first: (True and True) = True. Then True or (1 > 9) = True or False = True."
        },
        {
          q: "Which condition is True only when age is a teenager (13-19)?",
          options: ["age >= 13 or age <= 19", "age >= 13 and age <= 19", "not age < 13", "age == 13 or age == 19"],
          answer: 1,
          explain: "Both bounds must hold, so and is required — or the chained form 13 <= age <= 19, which means the same thing."
        },
        {
          q: "In if n != 0 and 100 / n > 5:, why is the order important?",
          options: ["and is faster that way", "Short-circuiting: when n is 0, the division never runs", "or would be slower", "Order has no effect"],
          answer: 1,
          explain: "and evaluates left first; a False left side settles the result before the right side runs. That guard prevents ZeroDivisionError."
        }
      ]
    },
    {
      id: "py-nested-conditions",
      module: "python-conditionals",
      num: "4.3",
      name: "Nested & Multi-way Decisions",
      short: "Decisions inside decisions: nesting ifs with clean indentation, flattening to elif ladders, and reading other people's branching code.",
      prereqs: ["py-boolean-logic"],
      objectives: [
        "Write a nested if with correct indentation for both levels.",
        "Trace nested branches with a decision table (outer verdict × inner verdict).",
        "Flatten a nested if into an elif ladder using and, and choose the clearer form.",
        "Explain when nesting is genuinely better than a ladder (dependent checks).",
        "Read a multi-branch program and state its output for given inputs."
      ],
      notes: [
        "A <code>nested condition</code> is simply an if (or if/else) written inside the block of another if. The outer question is asked first; only if it passes does the inner question even get asked. Nesting expresses <em>dependent</em> logic: 'IF the student is enrolled, THEN check whether attendance is sufficient — but if they are not enrolled, attendance is irrelevant.' The indentation grows one level per nesting, which is why Python's four-space rule earns its keep: the visual shape of the code IS the shape of the logic.",
        "Tracing nested branches calls for a slightly bigger tool than the one-row table: a <code>decision table</code>. List the outer condition's outcomes as rows and the inner condition's outcomes as columns; each cell names the actions that run in that combination. For the enrolled/attendance example: (enrolled True, attendance True) → 'allowed'; (enrolled True, attendance False) → 'too many absences'; (enrolled False, ·) → 'not enrolled' regardless of the second column. Building the table before coding turns nested spaghetti into a checklist.",
        "Nesting is often chosen when a ladder would do — and that is usually a mistake. <code>if marks >= 60: { if marks >= 80: A else: B } else: Fail</code> can be flattened to a ladder: <code>if marks >= 80: A elif marks >= 60: B else: Fail</code>. The ladder has one indent level, reads top to bottom, and scales to five bands without deepening. The rule of thumb: if the inner condition does not <em>depend</em> on passing the outer one (it would still make sense asked alone), flatten it with <code>and</code> into a ladder or a compound condition.",
        "When IS nesting right? When the inner check is genuinely dependent or expensive. Validating a form field: only check 'is this a valid email?' after 'did the user type anything?' — asking the second on empty text is meaningless. Division safety: inside <code>if n != 0:</code> it is finally legal to compute <code>total / n</code>. Performance: skip a heavy database lookup when the cheap validation already failed. In each case the inner block exists <em>because</em> the outer condition held — that dependence is the signal to nest.",
        "Reading nested code is a skill with its own technique: re-indent mentally, name each level aloud ('outer: enrolled?', 'inner: attendance?'), and mark where each block ENDS before starting the next. Python's consistent indentation makes this far easier than brace-matching in other languages — the block is literally the visible shape. This lesson closes the decision-making module: from here, every Labs challenge in the conditionals tier is one of the three shapes you now own — if/else, ladder, or a deliberate nest."
      ],
      codeExamples: [
        {
          title: "Nesting for dependent checks — lab entry",
          stdin: "y\n61",
          code: String.raw`enrolled = input() == "y"
if enrolled:
    attendance = int(input())
    if attendance >= 75:
        print("Enter the lab")
    else:
        print("Attendance too low")
else:
    print("Not enrolled")`,
          output: "Attendance too low",
          explain: "The program is fed y, then 61. The attendance question is only asked when enrolled passed — it depends on it. A fed n would answer 'Not enrolled' without ever reading attendance."
        },
        {
          title: "Flattening a nest into a ladder",
          code: String.raw`marks = 84
# Nested version
if marks >= 60:
    if marks >= 80:
        print("Grade A")
    else:
        print("Grade B")
else:
    print("Fail")

# Flattened — same behaviour, one level
if marks >= 80:
    print("Grade A (ladder)")
elif marks >= 60:
    print("Grade B (ladder)")
else:
    print("Fail (ladder)")`,
          output: "Grade A\nGrade A (ladder)",
          explain: "The inner question (>= 80) makes sense on its own, so the nest can flatten. Both versions print identically — but the ladder needs one indent level and scales to more bands painlessly."
        },
        {
          title: "A decision table becomes code — shipping fee",
          stdin: "1500\nn",
          code: String.raw`total = int(input())
member = input() == "y"
if total >= 2000:
    fee = 0                       # big orders: free always
else:
    fee = 0 if member else 150    # small orders: members free
print("Delivery fee:", fee)`,
          output: "Delivery fee: 150",
          explain: "Fed 1500 and n, the decision table gives the (small, non-member) cell: 150. The table has four cells — (big, member) → 0, (big, non-member) → 0, (small, member) → 0, (small, non-member) → 150 — and the code covers each exactly once."
        }
      ],
      keyTerms: [
        { term: "nested condition", def: "An if/else written inside another if's block; the inner question is asked only after the outer passes." },
        { term: "decision table", def: "A grid of every condition combination and the actions for each — the design tool for nested logic." },
        { term: "flatten", def: "Rewriting a nest as an elif ladder (using and where needed) so the code stays one indent deep." },
        { term: "dependent check", def: "A question that only makes sense after another passed — the correct reason to nest." },
        { term: "guard block", def: "An outer if that protects the inner block from running in an unsafe or meaningless case." }
      ],
      misconceptions: [
        { wrong: "Nested code is always more 'advanced' and therefore better.", right: "Nesting is for dependent checks only. A flat ladder is clearer, scales better, and is what examiners prefer for grade-band problems." },
        { wrong: "The inner if runs even when the outer condition is False.", right: "The inner block belongs to the outer block — if the outer fails, the inner question is never asked." },
        { wrong: "Each indent level may use any number of spaces as long as it looks neat.", right: "Lines in the SAME block must match exactly, and the convention is four spaces per level. Mixed depths raise IndentationError (or silently change the logic)." }
      ],
      check: [
        {
          q: "In a nested if, when is the inner condition evaluated?",
          options: ["Always, before the outer one", "Only when the outer condition is True", "Only when the outer condition is False", "Both are evaluated together"],
          answer: 1,
          explain: "The inner if lives inside the outer block, so it is reached only when the outer condition passed."
        },
        {
          q: "Which structure suits 'if marks >= 80 print A, elif >= 60 print B, else Fail'?",
          options: ["A three-level nest", "An elif ladder", "A while loop", "Three separate ifs with no else"],
          answer: 1,
          explain: "The bands are mutually exclusive alternatives — the elif ladder expresses that directly in one indent level."
        },
        {
          q: "n = 0. What happens with:\nif n != 0:\n    print(100 / n)\nelse:\n    print(\"safe\")",
          options: ["ZeroDivisionError", "safe", "0", "SyntaxError"],
          answer: 1,
          explain: "The guard checks n first; since n == 0, the else prints \"safe\" and the risky division inside the if-block never runs."
        }
      ]
    },
    {
      id: "py-while-loops",
      module: "python-loops",
      num: "5.1",
      name: "while Loops: Repeating Until Done",
      short: "Repeat as long as a question stays True: counters, sentinel input loops, trace tables, and the two ingredients that stop an infinite loop.",
      prereqs: ["py-nested-conditions"],
      objectives: [
        "Write a while loop whose condition eventually becomes False.",
        "Identify the two stopping ingredients: a condition that can fail and a body that moves toward it.",
        "Build counter-controlled loops (counting up and down) and predict the final counter value.",
        "Write a sentinel-controlled input loop (e.g. stop when the user types 0 or a negative).",
        "Trace a loop with a table (pass, condition, variable values) and count the iterations."
      ],
      notes: [
        "The <code>while loop</code> is the if statement's repeating cousin. Where an if asks its question once, a while asks it <em>again after every pass</em>: <code>while condition:</code> runs the indented body, then re-checks the condition, then runs the body again — for as long as the condition stays True. The moment the re-check returns False, the loop ends and execution continues on the first line after the block. One question, asked over and over, is the entire mechanism.",
        "That mechanism carries a warning every beginner must hear once: if the condition <em>never</em> becomes False, the loop never ends — the <code>infinite loop</code>. The classic is <code>count = 1; while count <= 5: print(count)</code> with nothing moving count upward: the condition is re-checked forever with the same True answer. A healthy while loop therefore has two ingredients: a <code>condition</code> that CAN fail, and a <code>body that works toward that failure</code> — usually by updating the very variable the condition reads. In the browser playground a runaway loop is killed by a time limit; on your own machine it freezes the terminal until Ctrl+C.",
        "The most common shape is the <code>counter-controlled</code> loop, which repeats a known number of times by hand: start a counter before the loop, test it in the condition, update it as the last line of the body. <code>i = 1; while i <= 5: print(i); i += 1</code> prints 1 through 5 — and the compound operator <code>+=</code> (add and reassign) is the idiomatic way to write the update. Counting down is the same skeleton with <code>i -= 1</code> and a reversed condition. Remember the exam favourite: after this loop ends, i is 6 — the variable keeps the value that FAILED the test.",
        "The second great shape is the <code>sentinel-controlled</code> loop, which repeats an unknown number of times until a special value appears. Reading numbers until the user types 0, or lines until an empty line: the <code>sentinel</code> is the agreed stop signal, and the pattern reads the first value BEFORE the loop (the <code>priming read</code>), then re-reads at the bottom of the body. This order matters — it is the standard board question on while loops — because the condition must see a real value the first time it is checked.",
        "Finally, the tracing discipline that turns while loops from scary to mechanical: draw a table with one row per pass and columns for the condition's verdict and each variable's value after the body. Ten seconds of table beats ten minutes of staring, and it produces the two things papers ask for — the printed output and the iteration count. Trace loops 1 and 2 below yourself before running them; the table you draw should match the console exactly."
      ],
      codeExamples: [
        {
          title: "Counter-controlled: countdown with += and -=",
          code: String.raw`t = 5
while t > 0:
    print(t, "seconds left")
    t -= 1
print("Lift off!")`,
          output: "5 seconds left\n4 seconds left\n3 seconds left\n2 seconds left\n1 seconds left\nLift off!",
          explain: "The body runs while t > 0; t -= 1 moves t toward failing that test. When t reaches 0 the condition is False and Lift off! prints. The loop ran exactly 5 times."
        },
        {
          title: "Sentinel-controlled: read numbers until 0",
          stdin: "12\n8\n5\n0",
          code: String.raw`total = 0
n = int(input())          # priming read
while n != 0:
    total += n
    n = int(input())
print("Total:", total)`,
          output: "Total: 25",
          explain: "The program is fed 12, 8, 5 and finally the sentinel 0. The 0 is never added — the priming read and the bottom re-read feed the condition, and the body adds only real values. Sentinel loops handle inputs of unknown length."
        },
        {
          title: "Re-asking until valid — while as a guard",
          stdin: "300\n17",
          code: String.raw`age = int(input())
while age < 1 or age > 120:
    print("Out of range, try again.")
    age = int(input())
print("Accepted:", age)`,
          output: "Out of range, try again.\nAccepted: 17",
          explain: "Fed 300 first, then 17: the condition repeats the question whenever the value is unacceptable — input validation is the most practical while loop in everyday programs."
        }
      ],
      keyTerms: [
        { term: "iteration", def: "One complete pass through a loop's body." },
        { term: "infinite loop", def: "A loop whose condition never becomes False — usually a missing update inside the body." },
        { term: "counter", def: "A variable that tracks how many passes have happened, updated each iteration." },
        { term: "sentinel", def: "The special agreed value (0, -1, empty line) that ends a sentinel-controlled loop." },
        { term: "priming read", def: "The input taken BEFORE the loop so the condition has a real value to test on the first check." }
      ],
      misconceptions: [
        { wrong: "The condition is checked once, at the start.", right: "It is re-checked after EVERY pass of the body — that re-checking is precisely what makes it a loop." },
        { wrong: "An infinite loop eventually stops by itself.", right: "It never does — nothing changes the condition's verdict. One variable must move toward making the condition False." },
        { wrong: "After the loop ends, the counter still holds its last valid value (e.g. 5).", right: "It holds the value that FAILED the test: after while i <= 5, i is 6. Papers test this constantly." }
      ],
      check: [
        {
          q: "i = 1\nwhile i <= 3:\n    print(i)\n    i += 1\nHow many lines does this print, and what is i afterwards?",
          options: ["3 lines; i is 3", "3 lines; i is 4", "4 lines; i is 4", "2 lines; i is 3"],
          answer: 1,
          explain: "The body runs for i = 1, 2, 3 (three prints), then i = 4 fails i <= 3 — so three lines print and i ends at 4."
        },
        {
          q: "What is missing from:\nn = 5\nwhile n > 0:\n    print(n)",
          options: ["A colon", "An update that lowers n — the loop is infinite", "An else branch", "Nothing, it runs five times"],
          answer: 1,
          explain: "n never changes, so n > 0 stays True forever. The body must move n toward failing the condition (n -= 1)."
        },
        {
          q: "In a sentinel loop reading numbers until -1, what is the priming read for?",
          options: ["To waste one input", "So the condition has a real value on its first check", "To print the sentinel", "To count the inputs"],
          answer: 1,
          explain: "while must test a value the first time it runs; the read before the loop provides it, and the body re-reads at the bottom."
        }
      ]
    },
    {
      id: "py-for-loops",
      module: "python-loops",
      num: "5.2",
      name: "for Loops & range()",
      short: "Looping over a known sequence: range in its 1-, 2- and 3-argument forms, walking through strings and lists, and choosing for vs while.",
      prereqs: ["py-while-loops"],
      objectives: [
        "Write for loops over range() in all three forms: range(stop), range(start, stop), range(start, stop, step).",
        "State and apply the rule that the stop value is excluded.",
        "Iterate directly over a string's characters and a list's items.",
        "Choose sensibly between for (known collection) and while (unknown count).",
        "Predict the loop variable's value after the loop ends."
      ],
      notes: [
        "The <code>for loop</code> is Python's tool for visiting every item of a <em>known sequence</em>, one at a time. Its shape reads like English: <code>for item in sequence:</code> — 'for each item in the sequence, do the indented body'. The <code>loop variable</code> (item) is automatically assigned each value in turn; you never update it by hand. This is the biggest practical difference from while: while counts passes manually, for hands you the values directly.",
        "Most often the sequence is produced by <code>range()</code>, and its three forms must be memorised as a set. <code>range(5)</code> is 0, 1, 2, 3, 4 — five numbers starting at 0, and NOT including 5. <code>range(2, 8)</code> is 2 through 7 — stop excluded again. <code>range(0, 10, 2)</code> steps by 2: 0, 2, 4, 6, 8. The stop-excluded rule is the same slice rule you learned with strings, and it means <code>len(sequence)</code> is always exactly stop − start when step is 1 — the loop count is readable straight off the arguments.",
        "Because strings ARE sequences, for walks them character by character with no indexes at all: <code>for ch in \"PYTHON\": print(ch)</code> prints the six letters downwards. The same pattern runs through lists (next module) — <code>for mark in marks_list:</code> — and this 'iterate directly' style is considered the most Pythonic. When you genuinely need position numbers (like a numbered guest list), combine them: <code>for i in range(len(word)):</code> — a pairing so common it appears on virtually every exam paper.",
        "for and while overlap — any for can be rewritten as a while — but the idiomatic split is simple. Use <code>for</code> when the collection is known in advance: every character, every item, a fixed number of repetitions. Use <code>while</code> when the repetition count is unknown until runtime: user input, sensor readings, a search that ends early. Writing <code>for i in range(1000000)</code> hoping the user types something in the middle is a beginner smell; a sentinel while is the honest tool for that job.",
        "Two final details close the lesson. First, the loop variable survives the loop with the LAST value it received: after <code>for i in range(4)</code>, i is 3 — the last item, not the stop value (a delightful contrast with while, where the counter ends on the first FAILING value). Second, range() is lazy: it produces numbers as asked rather than building a list in memory, which is why <code>range(10_000_000)</code> costs no memory. The next lesson builds on both facts to construct the accumulator patterns that dominate the exam's loop questions."
      ],
      codeExamples: [
        {
          title: "The three forms of range()",
          code: String.raw`for n in range(5):
    print(n, end=" ")
print()
for n in range(2, 8):
    print(n, end=" ")
print()
for n in range(0, 10, 2):
    print(n, end=" ")`,
          output: "0 1 2 3 4 \n2 3 4 5 6 7 \n0 2 4 6 8",
          explain: "range(5) starts at 0 and excludes 5; range(2, 8) excludes 8; range(0, 10, 2) jumps by 2. In every form the stop is never included."
        },
        {
          title: "for over a string — with and without indexes",
          code: String.raw`word = "QUIZ"
for ch in word:
    print(ch, end="!")
print()
for i in range(len(word)):
    print(i, word[i])`,
          output: "Q!U!I!Z!\n0 Q\n1 U\n2 I\n3 Z",
          explain: "The first loop hands you characters directly — the Pythonic default. The second pairs each position with its character via range(len(word)), the standard pattern when the index itself matters."
        },
        {
          title: "Counting down and the surviving loop variable",
          code: String.raw`for t in range(3, 0, -1):
    print(t, "...")
print("Go!")
print("t is now", t)`,
          output: "3 ...\n2 ...\n1 ...\nGo!\nt is now 1",
          explain: "A negative step counts down — and even here the stop (0) is excluded. After the loop, t keeps the LAST value it was given (1), unlike a while counter that ends on the first failing value."
        }
      ],
      keyTerms: [
        { term: "loop variable", def: "The name after for that receives each sequence value in turn; it survives the loop with the last value." },
        { term: "range(start, stop, step)", def: "Builds the integer sequence for for loops; stop is always excluded." },
        { term: "iterate", def: "To visit each item of a sequence once — what a for loop does." },
        { term: "sequence", def: "Anything whose items come in order: strings, lists, ranges." },
        { term: "range(len(s))", def: "The pairing pattern that yields every index of s, used when positions matter." }
      ],
      misconceptions: [
        { wrong: "range(1, 5) produces 1, 2, 3, 4, 5.", right: "The stop is excluded: 1, 2, 3, 4 — four numbers. Range behaves exactly like slices." },
        { wrong: "range() must be given a list or string to work.", right: "range() generates its own integer sequence — that is its purpose; no existing collection is needed." },
        { wrong: "for loops can only count numbers; strings need while loops.", right: "Strings and lists are sequences and for walks them directly — for ch in word is the idiomatic form." }
      ],
      check: [
        {
          q: "How many numbers does range(2, 8) produce, and what is the last one?",
          options: ["6 numbers, last 8", "6 numbers, last 7", "7 numbers, last 8", "5 numbers, last 7"],
          answer: 1,
          explain: "stop − start = 6 numbers: 2, 3, 4, 5, 6, 7. The stop value 8 is excluded."
        },
        {
          q: "What does this print?\nfor c in \"ABC\":\n    print(c, end=\"-\")",
          options: ["A-B-C", "ABC", "A - B - C -", "A,B,C"],
          answer: 0,
          explain: "for visits each character; end=\"-\" joins the prints with dashes and no final newline."
        },
        {
          q: "After for i in range(4): print(i) finishes, what is i?",
          options: ["0", "3", "4", "undefined"],
          answer: 1,
          explain: "The loop variable keeps the LAST value it received — 3. (A while counter would end on the first failing value, 4.)"
        }
      ]
    },
    {
      id: "py-loop-patterns",
      module: "python-loops",
      num: "5.3",
      name: "Accumulators, Totals & Nested Loops",
      short: "The exam's favourite loop shapes: running totals, counting matches, tracking max without built-ins, and loops inside loops that print tables and patterns.",
      prereqs: ["py-for-loops"],
      objectives: [
        "Apply the accumulator pattern: initialise before the loop, update inside, use after.",
        "Count items matching a condition with a counter variable.",
        "Track the maximum/minimum of a sequence without max()/min().",
        "Write nested loops and predict the total number of inner passes.",
        "Print patterns (triangle of stars, multiplication grid) with nested loops and end=\"\"."
      ],
      notes: [
        "A handful of shapes cover nearly every loop question ever set. The first is the <code>accumulator</code>: a variable that gathers a result across the whole loop. The recipe has three beats, and every beat matters — initialise <em>before</em> the loop (<code>total = 0</code>), update <em>inside</em> the body (<code>total = total + n</code>, usually written <code>total += n</code>), and use the result <em>after</em> the loop. Initialise-inside-the-loop is the classic bug: the total resets to zero every pass and the final answer is just the last item.",
        "The same skeleton with different updates produces the whole family. <code>count += 1</code> inside an if makes a <code>counter</code> that answers 'how many students passed?'. Replacing the arithmetic with a comparison makes a <code>tracker</code>: <code>if n > biggest: biggest = n</code> walks a list keeping the largest value seen so far — the from-scratch max() the board loves to demand (initialise with the FIRST item, not with 0, or negative lists will defeat you). Swapping > for < turns it into a minimum. One skeleton, three tools.",
        "Averages and summaries compose the pieces: accumulate a total, count the items, divide — and remember the guard for an empty sequence (dividing by zero is a chapter 9 concern, but checking <code>if count > 0</code> first is already good style). The f-string from module 3 then formats the report: <code>f\"Average: {total / count:.2f}\"</code>. Almost every 'data analysis' challenge in the Labs is exactly this loop wearing slightly nicer clothes.",
        "<code>Nested loops</code> — a loop inside a loop — appear whenever data has two dimensions or output has rows and columns. The <code>outer loop</code> advances row by row; the <code>inner loop</code> sweeps across each row completely before the outer's next pass. Their trip counts MULTIPLY: 3 outer × 4 inner passes = 12 inner executions, a fact papers test directly ('how many times does print run?'). Trace nested loops with a two-column table (outer value, inner value) — one row per inner pass.",
        "Pattern printing is nested loops' favourite exam appearance, and <code>end=\"\"</code> from module 3 is the trick that makes it work. A right triangle of stars: the outer loop counts rows 1..5; the inner loop prints <code>row</code> stars with <code>end=\"\"</code> so they sit on one line; a bare <code>print()</code> after the inner loop closes the row. The multiplication grid follows the same frame with numbers. Master these two and every 'print the pattern' question becomes assembly of known parts."
      ],
      codeExamples: [
        {
          title: "Accumulator + counter + average",
          code: String.raw`marks = [72, 91, 55, 84, 28]
total = 0
passed = 0
for m in marks:
    total += m
    if m >= 33:
        passed += 1
print("Total:", total)
print("Average:", round(total / len(marks), 2))
print("Passed:", passed, "of", len(marks))`,
          output: "Total: 330\nAverage: 66.0\nPassed: 4 of 5",
          explain: "Two accumulators share one loop: total gathers every mark, passed counts the ≥ 33 ones. Both initialise before the loop and report after — the pattern is identical to while loops, but for walks the list for free."
        },
        {
          title: "Max and min without max() / min()",
          code: String.raw`readings = [21, -4, 37, 8]
biggest = readings[0]      # first item, NOT 0
smallest = readings[0]
for r in readings[1:]:
    if r > biggest:
        biggest = r
    if r < smallest:
        smallest = r
print(biggest, smallest)`,
          output: "37 -4",
          explain: "Trackers initialise with the first element and update only when a better value appears. Starting biggest at 0 would wrongly report 0 instead of 37 for an all-negative list — the exam's favourite trap."
        },
        {
          title: "Nested loops: triangle of stars and the times grid",
          code: String.raw`for row in range(1, 6):
    for star in range(row):
        print("*", end=" ")
    print()

for r in range(1, 4):
    for c in range(1, 4):
        print(r * c, end="\t")
    print()`,
          output: "* \n* * \n* * * \n* * * * \n* * * * * \n1\t2\t3\t\n2\t4\t6\t\n3\t6\t9\t",
          explain: "The inner loop's range DEPENDS on the outer's row value — that dependence is what bends a square of stars into a triangle. In the grid the inner loop completes fully for every outer pass: 3 × 3 = 9 cells, tab-separated with \\t."
        }
      ],
      keyTerms: [
        { term: "accumulator", def: "A variable initialised before a loop and updated inside it, collecting a running result." },
        { term: "counter", def: "An accumulator that increments by one for each matching item, answering 'how many?'." },
        { term: "tracker", def: "A variable holding the best value seen so far (max or min), updated by comparison." },
        { term: "nested loop", def: "A loop inside another; the inner completes all its passes for every single outer pass." },
        { term: "end=\"\"", def: "print's setting that keeps output on one line — the tool that lets a loop draw a row." }
      ],
      misconceptions: [
        { wrong: "total = 0 can go inside the loop, just before the update.", right: "That resets the total every pass and the 'final' value is only the last item. Accumulators initialise once, BEFORE the loop." },
        { wrong: "biggest = 0 is a safe starting point for finding a maximum.", right: "For all-negative data the tracker would end at 0, which was never in the data. Initialise with the first element." },
        { wrong: "A nested loop with 3 outer and 4 inner passes runs the inner body 7 times.", right: "Trip counts multiply: 3 × 4 = 12 inner executions — one full inner sweep per outer pass." }
      ],
      check: [
        {
          q: "total = 0\nfor n in [4, 9, 2]:\n    total += n\nprint(total)\nWhat is printed?",
          options: ["15", "4", "2", "0"],
          answer: 0,
          explain: "The accumulator gathers 4, then 13, then 15 — one running total across the loop, reported after it ends."
        },
        {
          q: "How many times does the inner print run?\nfor r in range(3):\n    for c in range(4):\n        print(r, c)",
          options: ["7", "12", "3", "4"],
          answer: 1,
          explain: "Trip counts multiply: 3 outer passes × 4 inner passes = 12 executions of the inner body."
        },
        {
          q: "Why initialise biggest = readings[0] instead of biggest = 0?",
          options: ["It is faster", "So an all-negative list still reports a real maximum", "Because 0 is not a number", "It is required syntax"],
          answer: 1,
          explain: "Starting from 0 breaks on data that never exceeds 0 (e.g. winter temperatures). The first element is always a genuine candidate."
        }
      ]
    },
    {
      id: "py-break-continue",
      module: "python-loops",
      num: "5.4",
      name: "break, continue & Loop Else",
      short: "Steering a loop mid-flight: break to leave early, continue to skip one pass, while True + break for input menus — and the loop's own else clause.",
      prereqs: ["py-loop-patterns"],
      objectives: [
        "Use break to exit a loop immediately (search loops, first-match problems).",
        "Use continue to skip the rest of one pass without ending the loop.",
        "Write the while True + break input pattern safely (a guaranteed exit path).",
        "State that break exits only the innermost loop and that else runs only when no break fired.",
        "Trace loops containing break/continue, including which lines get skipped."
      ],
      notes: [
        "Sometimes the loop's own condition is too blunt an instrument: you want to stop <em>the moment</em> something is found, or skip <em>one</em> awkward item without ending the sweep. Python gives every loop two steering levers. <code>break</code> abandons the loop immediately — execution jumps to the first line after the loop body. <code>continue</code> abandons only the current pass — execution jumps back to the condition (while) or to the next item (for), skipping whatever remained below it in the body.",
        "<code>break</code> is the natural tool of <em>search</em>. Looking for the first number above 100 in a list? Once found, checking the remaining items is wasted work — <code>break</code> says 'we have our answer'. The classic trace question: which lines run after the break fires? None of them — the loop is over. Equally examinable is the scope rule: break exits <strong>only the innermost loop containing it</strong>; in a nested pair, the outer loop keeps running (and will likely start the inner one again).",
        "<code>continue</code> is the tool of <em>filtering</em>: process the good items, skip the bad ones with one early jump. Printing only odd numbers in 1-10: when <code>n % 2 == 0</code>, <code>continue</code> jumps straight to the next n — the print below never sees even numbers. The subtle trap: in a <code>while</code> loop, a continue placed BEFORE the counter update skips that update — reinventing the infinite loop in one careless line. In for loops this cannot happen (the loop variable advances itself), which is one more reason Pythonists prefer for.",
        "The pair powers Python's most recognisable idiom, the <code>while True + break</code> loop: the condition is deliberately always-True, and the loop ends only through break when a real exit condition appears. Menus and input validation use it because the exit test can sit anywhere it reads best — usually right after the input. The one safety rule: a while True loop MUST contain a break reachable on some input path, or it can never end.",
        "Last, the obscure-but-examinable <code>loop else</code>: a while or for loop may carry its own <code>else:</code> block, which runs only when the loop finished <em>without</em> firing break — Python's built-in 'search failed' hook. <code>for n in nums: if n == target: break else: print(\"not found\")</code> prints 'not found' exactly when the whole list was scanned without a match. Rarely used in the wild, but a favourite 2-mark question — and conceptually it is just 'break skipped, else earned'."
      ],
      codeExamples: [
        {
          title: "break: stop at the first match",
          code: String.raw`found = None
for n in [7, 13, 42, 108, 250]:
    print("checking", n)
    if n > 100:
        found = n
        break
print("First above 100:", found)`,
          output: "checking 7\nchecking 13\nchecking 42\nchecking 108\nFirst above 100: 108",
          explain: "The loop stops the moment 108 qualifies — 250 is never checked. After break, control lands on the print below the loop; the loop's own range is abandoned."
        },
        {
          title: "continue: skip the awkward ones",
          code: String.raw`for n in range(1, 11):
    if n % 2 == 0:
        continue        # jump to next n
    print(n, end=" ")
print()
word = "mississippi"
count = 0
for ch in word:
    if ch != "s":
        continue
    count += 1
print("s count:", count)`,
          output: "1 3 5 7 9 \ns count: 4",
          explain: "continue jumps past the rest of THIS pass only — evens are skipped, odds still print (note the trailing space the end=\" \" leaves). The census uses the same jump to count only the s characters."
        },
        {
          title: "while True + break: the menu pattern (with loop else)",
          stdin: "jump\nstop",
          code: String.raw`while True:
    cmd = input()
    if cmd == "stop":
        break
    print("doing:", cmd)
else:
    print("ended without break")
print("menu closed")`,
          output: "doing: jump\nmenu closed",
          explain: "The program is fed jump, then stop. The always-True condition delegates the exit to break. Reaching break skips the loop's else; if the loop had ever ended by exhausting normally, else would print 'ended without break'. Either way, menu closed prints once."
        }
      ],
      keyTerms: [
        { term: "break", def: "Exits the innermost loop immediately; execution continues after the loop." },
        { term: "continue", def: "Skips the rest of the current pass and jumps to the next iteration." },
        { term: "while True + break", def: "The idiom of an explicitly endless loop whose real exit conditions live in break statements." },
        { term: "loop else", def: "An else block on a loop that runs only when the loop ended WITHOUT break." },
        { term: "early exit", def: "Leaving a loop as soon as the answer is known, instead of scanning the remaining items." }
      ],
      misconceptions: [
        { wrong: "break exits ALL the loops around it.", right: "It exits only the innermost loop containing it. In nested loops the outer loop continues its passes." },
        { wrong: "continue ends the loop.", right: "continue skips only the remainder of the current pass; the loop itself keeps going." },
        { wrong: "A loop's else runs after every normal loop.", right: "The loop else runs only when NO break fired — its meaning is 'the loop completed without early exit'." }
      ],
      check: [
        {
          q: "for n in [1, 2, 3, 4]:\n    if n == 3:\n        break\n    print(n)\nWhat prints?",
          options: ["1 2 3", "1 2", "1 2 3 4", "3"],
          answer: 1,
          explain: "When n is 3, break fires before the print — so only 1 and 2 print, and 3, 4 are never printed."
        },
        {
          q: "What does continue do inside a for loop?",
          options: ["Ends the loop", "Restarts the program", "Jumps to the next item, skipping the rest of this pass", "Exits the function"],
          answer: 2,
          explain: "continue abandons only the current pass — control jumps to the loop variable's next value."
        },
        {
          q: "In a nested pair of loops, a break inside the inner loop:",
          options: ["Ends both loops", "Ends only the inner loop", "Ends the outer loop", "Is a SyntaxError"],
          answer: 1,
          explain: "break always applies to the innermost loop containing it; the outer loop continues (and will re-enter the inner one on its next pass)."
        }
      ]
    }
  ];

  /* ---------------- merge everything into N.csData ---------------- */
  var merged = (N.csCurriculumExtra || []).concat(N.csCurriculumCore || [], TOPICS);
  var TOPIC_MAP = {};
  merged.forEach(function (t) {
    if (t && t.id && !TOPIC_MAP[t.id]) TOPIC_MAP[t.id] = t;
  });

  function topicsByModule(moduleId) {
    return Object.keys(TOPIC_MAP)
      .map(function (k) { return TOPIC_MAP[k]; })
      .filter(function (t) { return t.module === moduleId; })
      .sort(function (a, b) { return String(a.num) < String(b.num) ? -1 : 1; });
  }

  function moduleById(id) {
    return MODULES.filter(function (m) { return m.id === id; })[0] || null;
  }

  function relatedTopics(topicId) {
    var t = TOPIC_MAP[topicId];
    if (!t) return [];
    var ids = (t.prereqs || []).slice();
    Object.keys(TOPIC_MAP).forEach(function (k) {
      if (k !== topicId && (TOPIC_MAP[k].prereqs || []).indexOf(topicId) >= 0) ids.push(k);
    });
    return ids.filter(function (id, i) { return ids.indexOf(id) === i && TOPIC_MAP[id]; })
      .map(function (id) { return TOPIC_MAP[id]; });
  }

  function countsForModule(moduleId) {
    var lessons = topicsByModule(moduleId).length;
    var challenges = (N.csChallenges && N.csChallenges.byChapter) ? N.csChallenges.byChapter(moduleId).length : 0;
    return { lessons: lessons, challenges: challenges };
  }

  N.csData = {
    MODULES: MODULES,
    TOPICS: TOPIC_MAP,
    topicsByModule: topicsByModule,
    moduleById: moduleById,
    relatedTopics: relatedTopics,
    countsForModule: countsForModule,
    countTopics: Object.keys(TOPIC_MAP).length
  };
})(window.NERDLYY = window.NERDLYY || {});
