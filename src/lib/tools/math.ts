import type { Tool } from './types'

export const tools: Tool[] = [
  {
    slug: 'percentage-calculator',
    title: 'Percentage Calculator',
    h1: 'Percentage calculator with steps',
    description:
      'Percentage calculator for X% of Y, what percent one number is of another, percentage increase or decrease, and adding a percentage, with steps.',
    keywords: [
      'percent calculator',
      'percentage increase',
      'percentage decrease',
      'percent change',
      'what percent of',
      'percentage difference',
      'add percentage',
    ],
    category: 'math',
    icon: 'Percent',
    popular: true,
    faqs: [
      {
        q: 'How do I calculate a percentage of a number?',
        a: 'Divide the percentage by 100 and multiply by the number. 15% of 240 is 0.15 × 240 = 36.',
      },
      {
        q: 'What is the difference between percentage change and percentage difference?',
        a: 'Percentage change divides by the starting value. Percentage difference divides by the average of the two values, so the order does not matter.',
      },
      {
        q: 'Why does a 50% rise and then a 50% fall not give the start value?',
        a: 'The second percentage is taken from a different number. 100 rises to 150, and 50% of 150 is 75.',
      },
      {
        q: 'Can I use decimals and negative numbers?',
        a: 'Yes. For a percentage change from a negative value, the calculator divides by that value without its sign.',
      },
    ],
    related: ['fraction-calculator', 'ratio-calculator', 'average-calculator', 'discount-calculator', 'tip-calculator'],
    updated: '2026-11-01',
  },
  {
    slug: 'fraction-calculator',
    title: 'Fraction Calculator',
    h1: 'Fraction calculator with steps',
    description:
      'Fraction calculator that adds, subtracts, multiplies and divides fractions and mixed numbers, and shows the common denominator and the decimal value.',
    keywords: [
      'add fractions',
      'subtract fractions',
      'multiply fractions',
      'divide fractions',
      'mixed number calculator',
      'simplify fractions',
      'common denominator',
    ],
    category: 'math',
    icon: 'Divide',
    popular: true,
    faqs: [
      {
        q: 'How do I enter a mixed number?',
        a: 'Type the whole part, a space, then the fraction: 2 3/4. Fractions such as 11/4, whole numbers and decimals also work.',
      },
      {
        q: 'How does it find the common denominator?',
        a: 'It uses the least common multiple of the two denominators. The working shows it.',
      },
      {
        q: 'Are the results exact?',
        a: 'Yes. The calculator keeps whole numbers of any length and rounds only the decimal next to the answer.',
      },
      {
        q: 'Can it handle negative fractions?',
        a: 'Yes. Put the minus sign in front of the whole value, such as -2 1/2 or -7/8.',
      },
    ],
    related: ['decimal-to-fraction-converter', 'percentage-calculator', 'gcd-lcm-calculator', 'ratio-calculator'],
    updated: '2026-11-01',
  },
  {
    slug: 'decimal-to-fraction-converter',
    title: 'Decimal to Fraction',
    h1: 'Decimal to fraction converter',
    description:
      'Decimal to fraction converter with exact results, including repeating decimals written as 0.(3). Shows simplified, mixed and unreduced forms with steps.',
    keywords: [
      'decimal to fraction',
      'repeating decimal to fraction',
      'recurring decimal',
      'fraction to decimal',
      'convert decimal',
      'mixed number',
    ],
    category: 'math',
    icon: 'ArrowRightLeft',
    faqs: [
      {
        q: 'How do I type a repeating decimal?',
        a: 'Put the repeating block in brackets: 0.(3) for 0.333…, or 1.8(3) for 1.8333…. The tool also reads 0.333...',
      },
      {
        q: 'How is a repeating decimal turned into a fraction?',
        a: 'Multiply by a power of ten so that the repeating digits line up, then subtract. The repeating part cancels. The tool shows this for your number.',
      },
      {
        q: 'Why does 0.999… equal 1?',
        a: 'If x = 0.999…, then 10x − x = 9, so 9x = 9 and x = 1. Both are names for the same number.',
      },
      {
        q: 'Can it convert a fraction back to a decimal?',
        a: 'Yes. The second tab divides exactly and finds the repeating digits, so 5/7 gives 0.(714285).',
      },
    ],
    related: ['fraction-calculator', 'percentage-calculator', 'gcd-lcm-calculator', 'ratio-calculator', 'number-to-words-converter'],
    updated: '2026-11-01',
  },
  {
    slug: 'ratio-calculator',
    title: 'Ratio Calculator',
    h1: 'Ratio calculator and simplifier',
    description:
      'Ratio calculator that solves A:B = C:D for a missing term, simplifies a ratio to lowest terms, scales it up or down, and splits a total by a ratio.',
    keywords: [
      'ratio simplifier',
      'proportion calculator',
      'solve for x ratio',
      'aspect ratio',
      'scale ratio',
      'split by ratio',
      'equivalent ratios',
    ],
    category: 'math',
    icon: 'Ratio',
    faqs: [
      {
        q: 'How do I solve a proportion for the missing value?',
        a: 'Leave one of the four boxes empty. The calculator uses A × D = B × C and shows the steps.',
      },
      {
        q: 'Can it simplify a ratio with decimals?',
        a: 'Yes. It multiplies the terms by a power of ten, then divides by their greatest common divisor, so 2.5 : 1.5 becomes 5 : 3.',
      },
      {
        q: 'How does splitting a total by a ratio work?',
        a: 'Add the terms to get the number of shares, divide the amount by it, and multiply one share by each term. 1,200 in the ratio 2 : 3 : 5 is 240, 360 and 600.',
      },
      {
        q: 'Does it handle three-part ratios?',
        a: 'Yes, in the simplify, scale and split tabs, such as 3:5:8. The proportion tab takes two ratios of two terms.',
      },
    ],
    related: ['fraction-calculator', 'percentage-calculator', 'gcd-lcm-calculator', 'decimal-to-fraction-converter'],
    updated: '2026-11-01',
  },
  {
    slug: 'average-calculator',
    title: 'Average Calculator',
    h1: 'Average calculator: mean, median, mode',
    description:
      'Average calculator: paste a list of numbers to get the mean, median, mode, range, sum and count, plus quartiles and a sorted view of the data.',
    keywords: [
      'mean median mode',
      'mean calculator',
      'median calculator',
      'mode calculator',
      'range calculator',
      'sum of numbers',
      'central tendency',
    ],
    category: 'math',
    icon: 'Sigma',
    faqs: [
      {
        q: 'How do I separate the numbers?',
        a: 'With commas, spaces, tabs, semicolons, pipes or new lines, so you can paste a spreadsheet column. The tool lists each entry that is not a number.',
      },
      {
        q: 'What happens when there is no mode?',
        a: 'If every value appears once, there is no mode, and the tool says so. When several values tie, it lists all of them.',
      },
      {
        q: 'How is the median found for an even count?',
        a: 'The two middle values of the sorted list are averaged.',
      },
      {
        q: 'Which mean does it report?',
        a: 'The main figure is the arithmetic mean. The tool also shows the geometric mean, for growth rates, and the harmonic mean, for rates.',
      },
    ],
    related: ['standard-deviation-calculator', 'percentage-calculator', 'gcd-lcm-calculator', 'grade-calculator', 'gpa-calculator'],
    updated: '2026-11-01',
  },
  {
    slug: 'standard-deviation-calculator',
    title: 'Standard Deviation Calculator',
    h1: 'Standard deviation calculator with working',
    description:
      'Sample and population standard deviation and variance from any list of numbers, with the full deviation table, the formula and a dot plot.',
    keywords: [
      'standard deviation',
      'variance calculator',
      'sample standard deviation',
      'population standard deviation',
      'sigma calculator',
      'sum of squares',
    ],
    category: 'math',
    icon: 'ChartColumn',
    faqs: [
      {
        q: 'Should I use the sample or the population formula?',
        a: 'Use the sample formula (n − 1) when your numbers are part of a larger group. Use the population formula (n) only when you have measured every member.',
      },
      {
        q: 'Why divide by n − 1 for a sample?',
        a: 'The values of a sample are closer to their own mean than to the true mean, which makes the spread look too small. Dividing by n − 1 corrects this.',
      },
      {
        q: 'What does the dot plot show?',
        a: 'Each value as a point on a number line, with the mean and bands at one and two standard deviations.',
      },
      {
        q: 'How many numbers can I paste?',
        a: 'Tens of thousands. The deviation table shows the first 200 rows, and the statistics use all values.',
      },
      {
        q: 'Is the standard error included?',
        a: 'Yes. It is the sample standard deviation divided by the square root of n.',
      },
    ],
    related: ['average-calculator', 'percentage-calculator', 'quadratic-equation-solver', 'scientific-calculator'],
    updated: '2026-11-01',
  },
  {
    slug: 'quadratic-equation-solver',
    title: 'Quadratic Equation Solver',
    h1: 'Quadratic equation solver with steps',
    description:
      'Quadratic equation solver for ax² + bx + c = 0 with real or complex roots. Shows the discriminant, vertex, factored form and a parabola graph.',
    keywords: [
      'quadratic formula',
      'solve quadratic',
      'discriminant calculator',
      'roots of quadratic',
      'vertex form',
      'completing the square',
      'factor quadratic',
    ],
    category: 'math',
    icon: 'ChartSpline',
    faqs: [
      {
        q: 'What does the discriminant tell me?',
        a: 'If b² − 4ac is positive, there are two real roots. If it is zero, there is one repeated root. If it is negative, there are two complex roots.',
      },
      {
        q: 'Does it show complex roots?',
        a: 'Yes, in the form a ± bi.',
      },
      {
        q: 'Can I see the completed-square form?',
        a: 'Yes. The solver shows a(x − h)² + k and how to get h and k.',
      },
      {
        q: 'What if a is zero?',
        a: 'Then the equation is linear, and the solver solves bx + c = 0.',
      },
    ],
    related: ['scientific-calculator', 'exponent-and-log-calculator', 'triangle-calculator', 'standard-deviation-calculator'],
    updated: '2026-11-01',
  },
  {
    slug: 'scientific-calculator',
    title: 'Scientific Calculator',
    h1: 'Online scientific calculator',
    description:
      'Scientific calculator with trig in degrees or radians, logs, powers, roots, factorials, memory keys, parentheses and a history of results.',
    keywords: [
      'scientific calculator online',
      'trig calculator',
      'log calculator',
      'sin cos tan',
      'factorial calculator',
      'expression calculator',
      'free calculator',
    ],
    category: 'math',
    icon: 'Calculator',
    popular: true,
    faqs: [
      {
        q: 'Can I type instead of clicking?',
        a: 'Yes. Type expressions with function names such as sin, ln and sqrt. Enter evaluates and Escape clears.',
      },
      {
        q: 'Does it work in degrees or radians?',
        a: 'Both. The key above the keypad switches the mode for sin, cos, tan and their inverses, and the history records it.',
      },
      {
        q: 'How does the memory work?',
        a: 'MS stores the current result, MR puts it into the expression, M+ and M− add it to or subtract it from the stored value, and MC clears the memory.',
      },
      {
        q: 'What precision does it use?',
        a: 'About 15 significant digits. Results show 12, to hide small rounding errors.',
      },
    ],
    related: ['exponent-and-log-calculator', 'quadratic-equation-solver', 'percentage-calculator', 'triangle-calculator', 'prime-number-checker'],
    updated: '2026-11-01',
  },
  {
    slug: 'prime-number-checker',
    title: 'Prime Number Checker',
    h1: 'Prime number checker and generator',
    description:
      'Prime number checker: test if a number is prime, see its prime factorization and divisors, find the nearest primes and list the primes in a range.',
    keywords: [
      'is this number prime',
      'prime factorization',
      'prime numbers list',
      'sieve of eratosthenes',
      'factor calculator',
      'composite number',
    ],
    category: 'math',
    icon: 'Hash',
    faqs: [
      {
        q: 'How large a number can it test?',
        a: 'Up to 300 digits. The result is exact below 3.3 × 10²⁴ and a probable prime above that. Factors of up to about 35 digits can be found.',
      },
      {
        q: 'Why is 1 not prime?',
        a: 'A prime has two different divisors, 1 and itself. The number 1 has only one.',
      },
      {
        q: 'What does the range tab do?',
        a: 'It counts the primes in a range of up to a trillion numbers, with the twin primes and the largest gap, and lists the first 5,000.',
      },
      {
        q: 'How does it show the prime factors?',
        a: 'As powers, for example 360 = 2³ × 3² × 5, with the number of divisors and a list of them for smaller numbers.',
      },
    ],
    related: ['gcd-lcm-calculator', 'fraction-calculator', 'scientific-calculator', 'number-base-converter'],
    updated: '2026-11-01',
  },
  {
    slug: 'gcd-lcm-calculator',
    title: 'GCD and LCM Calculator',
    h1: 'GCD and LCM calculator with steps',
    description:
      'GCD and LCM calculator: find the greatest common divisor and least common multiple of a list of numbers, with Euclidean algorithm steps.',
    keywords: [
      'greatest common factor',
      'gcf calculator',
      'hcf calculator',
      'least common multiple',
      'lcm calculator',
      'euclidean algorithm',
      'prime factorization',
    ],
    category: 'math',
    icon: 'Grid2x2',
    faqs: [
      {
        q: 'What is the difference between GCD, GCF and HCF?',
        a: 'None. Greatest common divisor, greatest common factor and highest common factor are names for the largest whole number that divides all your inputs.',
      },
      {
        q: 'How does the Euclidean algorithm work?',
        a: 'Divide the larger number by the smaller and keep the remainder. Repeat with the smaller number and the remainder. When the remainder is zero, the last divisor is the GCD.',
      },
      {
        q: 'How is the LCM of more than two numbers found?',
        a: 'In pairs, with LCM(a, b) = a × b ÷ GCD(a, b). The tool also shows the method with prime factors.',
      },
      {
        q: 'Can it handle very large numbers?',
        a: 'Yes. GCD and LCM are exact for numbers with hundreds of digits. Prime factors are listed only for smaller numbers.',
      },
    ],
    related: ['prime-number-checker', 'fraction-calculator', 'ratio-calculator', 'decimal-to-fraction-converter'],
    updated: '2026-11-01',
  },
  {
    slug: 'triangle-calculator',
    title: 'Triangle Calculator',
    h1: 'Triangle calculator: sides, angles and area',
    description:
      'Triangle calculator that solves a triangle from SSS, SAS, ASA, AAS or SSA and gives every side, angle, height and the area, with a scale drawing.',
    keywords: [
      'triangle solver',
      'law of cosines',
      'law of sines',
      'triangle area calculator',
      'sss sas asa',
      'right triangle calculator',
      'hypotenuse',
    ],
    category: 'math',
    icon: 'Triangle',
    faqs: [
      {
        q: 'Which combinations of inputs can it solve?',
        a: 'Three sides, two sides and any angle, or two angles and any side. Three angles alone are not enough.',
      },
      {
        q: 'Why does SSA sometimes give two answers?',
        a: 'Two sides and an angle that is not between them can fit two different triangles. The tool then shows both.',
      },
      {
        q: 'How is the area calculated?',
        a: 'With Heron’s formula from the three sides, and with ½ab·sin(C) as a check.',
      },
      {
        q: 'Does the diagram match my numbers?',
        a: 'Yes, it is drawn to scale from the result.',
      },
      {
        q: 'What if my inputs are impossible?',
        a: 'The tool says which rule failed, for example that two sides together are shorter than the third.',
      },
    ],
    related: ['quadratic-equation-solver', 'scientific-calculator', 'exponent-and-log-calculator', 'area-converter', 'angle-converter'],
    updated: '2026-11-01',
  },
  {
    slug: 'exponent-and-log-calculator',
    title: 'Exponent and Log Calculator',
    h1: 'Exponent, root and logarithm calculator',
    description:
      'Exponent and log calculator: raise a number to any power, take nth roots, and find logs in any base, including ln and log₁₀, with the steps shown.',
    keywords: [
      'exponent calculator',
      'power calculator',
      'nth root calculator',
      'log base calculator',
      'natural log',
      'antilog',
      'scientific notation',
    ],
    category: 'math',
    icon: 'Superscript',
    faqs: [
      {
        q: 'How do I take a log in any base?',
        a: 'Enter the base and the number. The calculator uses log_b(x) = ln(x) ÷ ln(b) and shows both logs.',
      },
      {
        q: 'Can it handle negative and fractional exponents?',
        a: 'Yes. A negative exponent becomes a reciprocal and a fractional one becomes a root.',
      },
      {
        q: 'Why does an even root of a negative number fail?',
        a: 'No real number squared is negative. Odd roots work: the cube root of −27 is −3.',
      },
      {
        q: 'What does the scientific notation tab do?',
        a: 'It converts between a plain decimal and a × 10ⁿ in both directions, and shows the engineering notation.',
      },
    ],
    related: ['scientific-calculator', 'quadratic-equation-solver', 'percentage-calculator', 'standard-deviation-calculator'],
    updated: '2026-11-01',
  },
]
