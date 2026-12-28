import type { Tool } from './types'

export const tools: Tool[] = [
  {
    slug: 'tip-calculator',
    title: 'Tip Calculator',
    h1: 'Tip calculator with bill splitting',
    description:
      'Tip calculator for the tip and the total, with percentage presets, a slider, pre-tax tipping, round-up options and an exact per-person split.',
    keywords: [
      'tip calculator',
      'gratuity calculator',
      'how much to tip',
      'restaurant tip calculator',
      '20 percent tip',
      'tip per person',
    ],
    category: 'everyday',
    icon: 'Receipt',
    popular: true,
    faqs: [
      {
        q: 'Should I tip on the pre-tax or post-tax amount?',
        a: 'Etiquette guides say pre-tax, because sales tax is not part of the service. Most people tip on the printed total, which costs about 1.6% more with 8% tax and a 20% tip. Switch on "tip on the pre-tax subtotal" to use the first method.',
      },
      {
        q: 'What is a normal tip in the US?',
        a: 'For table service, 18–20% is usual, 15% is for adequate service and 25% for outstanding service. Counters, takeout and bars differ, and tips in most other countries are lower or included in the price.',
      },
      {
        q: 'How does the round-up option work?',
        a: 'It changes only the tip. "Total up" raises the total to the next whole unit, and "Share up" raises each person\'s share. The tool shows the tip percentage you end up with.',
      },
      {
        q: 'How do you split a bill that will not divide evenly?',
        a: 'The first people in the list pay the one or two cents left over, so the shares add up to the total.',
      },
    ],
    related: ['bill-split-calculator', 'percentage-off-calculator', 'sales-tax-calculator', 'percentage-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'bill-split-calculator',
    title: 'Bill Split Calculator',
    h1: 'Split a bill evenly or by item',
    description:
      'Split a restaurant bill evenly or item by item, share dishes between people, divide tax and tip in proportion, and see what each person owes.',
    keywords: [
      'split bill calculator',
      'restaurant bill splitter',
      'who owes what',
      'split check by item',
      'group dinner calculator',
      'itemized bill split',
    ],
    category: 'everyday',
    icon: 'Users',
    faqs: [
      {
        q: 'How is tax and tip shared out in itemized mode?',
        a: 'In proportion. If your food is 30% of the subtotal, you pay 30% of the tax and 30% of the tip.',
      },
      {
        q: 'Can two or three people share one dish?',
        a: 'Yes. Tap every name that shared it. The price is divided equally, and the dish shows in each list with a mark such as ÷4.',
      },
      {
        q: 'Why do the individual totals sometimes end in odd cents?',
        a: 'Each share is rounded to a cent. The cents left over go to the people with the largest fractions, so the totals add up to the bill.',
      },
      {
        q: 'Does it handle a service charge that is already on the bill?',
        a: 'Yes. Set the tax field to "a fixed amount" and enter the service charge. Set the tip to 0% if the service charge replaces it.',
      },
    ],
    related: ['tip-calculator', 'sales-tax-calculator', 'percentage-calculator', 'discount-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'discount-calculator',
    title: 'Discount Calculator',
    h1: 'Discount calculator with stacked coupons',
    description:
      'Discount calculator for the sale price, savings and true discount after stacked coupons and tax. Reverse modes find the original price or the % off.',
    keywords: [
      'discount calculator',
      'sale price calculator',
      'stacked discount calculator',
      'original price calculator',
      'markdown calculator',
      'coupon calculator',
    ],
    category: 'everyday',
    icon: 'Tag',
    faqs: [
      {
        q: 'Do stacked discounts add together?',
        a: 'No. 30% off and then 20% off is 44% off, because the second coupon applies to the reduced price. The step table shows what each coupon takes off.',
      },
      {
        q: 'How do I find the original price from what I paid?',
        a: 'Divide by the part you paid. $70 after 30% off was 70 ÷ 0.70 = $100. The "Find original" tab does this and can remove sales tax first.',
      },
      {
        q: 'Is sales tax charged before or after the discount?',
        a: 'After it, in the US and almost everywhere else, so a coupon also lowers the tax. A switch covers the rare case where tax is charged on the full price.',
      },
      {
        q: 'Why is the percentage back to the original price bigger than the discount?',
        a: 'The two percentages have different bases. After 20% off, you must add 25% to the smaller sale price to get back to the original.',
      },
    ],
    related: ['percentage-off-calculator', 'sales-tax-calculator', 'percentage-calculator', 'tip-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'sales-tax-calculator',
    title: 'Sales Tax Calculator',
    h1: 'Sales tax calculator: add or remove tax',
    description:
      'Add sales tax to a price or back it out of a total, using a built-in table of US state rates, an editable local rate, or any VAT or GST rate you enter.',
    keywords: [
      'sales tax calculator',
      'reverse sales tax calculator',
      'vat calculator',
      'state sales tax rates',
      'add tax to price',
      'tax from total',
    ],
    category: 'everyday',
    icon: 'Landmark',
    faqs: [
      {
        q: 'How do I remove sales tax from a total?',
        a: 'Divide by 1 plus the rate. A $108.25 total at 8.25% is 108.25 ÷ 1.0825 = $100.00 before tax. If you subtract 8.25% instead, you get $99.32, which is wrong.',
      },
      {
        q: 'Is the state rate the rate at my address?',
        a: 'Often not. Most states let counties, cities and districts add their own tax. The local field starts with a typical rate. Replace it with the rate on your receipt.',
      },
      {
        q: 'Which states have no sales tax?',
        a: 'Alaska, Delaware, Montana, New Hampshire and Oregon have no state sales tax. Some places in Alaska and Montana charge a local one.',
      },
      {
        q: 'Can I use this for VAT or GST?',
        a: 'Yes. Switch to a custom rate and enter, for example, 20 for UK VAT, 19 for German VAT or 5 for Canadian GST.',
      },
      {
        q: 'Are the rates current?',
        a: 'They can be out of date, because rates change by law. Check with your state revenue department before you use a figure on a return or an invoice.',
      },
    ],
    related: ['discount-calculator', 'tip-calculator', 'percentage-calculator', 'salary-calculator', 'bill-split-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'percentage-off-calculator',
    title: 'Percentage Off Calculator',
    h1: 'What is X% off Y?',
    description:
      'Percentage off calculator for "what is 20% off $80?". Shows the amount saved, the price you pay, a tax line and a table of common discounts.',
    keywords: [
      'percent off calculator',
      'what is 20 percent off',
      '15 percent off calculator',
      'how much is 30 off',
      'sale price calculator',
      'percentage off chart',
    ],
    category: 'everyday',
    icon: 'Percent',
    popular: true,
    faqs: [
      {
        q: 'What is 20% off $80?',
        a: '$64. Twenty percent of 80 is 16, and 80 − 16 = 64. In one step: 80 × 0.80 = 64.',
      },
      {
        q: 'How do I work out a discount in my head?',
        a: 'Take 10% by moving the decimal point one place, then multiply. For 30% off £45, 10% is £4.50, so 30% is £13.50 and you pay £31.50.',
      },
      {
        q: 'Is the sales tax charged on the discounted price?',
        a: 'Yes, almost everywhere, so a discount lowers the tax too. Switch on the tax line to see the total.',
      },
      {
        q: 'How do I go from the sale price back to the original?',
        a: 'Divide it by (1 − discount). A $63 jacket after 30% off was 63 ÷ 0.7 = $90. The discount calculator can do this for you.',
      },
    ],
    related: ['discount-calculator', 'percentage-calculator', 'sales-tax-calculator', 'tip-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'grade-calculator',
    title: 'Grade Calculator',
    h1: 'Weighted grade calculator',
    description:
      'Calculate your class grade from weighted categories or raw points, then find the score you need on the final exam to reach your target grade.',
    keywords: [
      'grade calculator',
      'weighted grade calculator',
      'final grade calculator',
      'what do i need on my final',
      'test grade calculator',
      'class grade percentage',
    ],
    category: 'everyday',
    icon: 'GraduationCap',
    faqs: [
      {
        q: 'How is a weighted grade calculated?',
        a: 'Multiply each category score by its weight, add the results and divide by the total weight graded so far. A 92% homework score worth 20% gives 18.4 of 20 points.',
      },
      {
        q: 'What do I need on the final to get an A?',
        a: 'In the "Final needed" tab, enter your current grade, the weight of the final and the grade you want. The answer is (target − current × (1 − weight)) ÷ weight.',
      },
      {
        q: 'Do my weights need to add up to 100%?',
        a: 'No. Before the end of the term, the calculator uses only the part that is graded, and tells you when the total is not 100%.',
      },
      {
        q: 'What is the difference between weighted and points-based grading?',
        a: 'With weights, each category has a fixed share of the grade. With points, every point counts the same, so a 100-point exam matters five times as much as a 20-point quiz.',
      },
    ],
    related: ['gpa-calculator', 'percentage-calculator', 'average-calculator', 'standard-deviation-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'gpa-calculator',
    title: 'GPA Calculator',
    h1: 'GPA calculator: semester, cumulative and weighted',
    description:
      'Turn letter grades and credit hours into a 4.0 GPA, add honors and AP weighting, include your cumulative average and solve for a target GPA.',
    keywords: [
      'gpa calculator',
      'weighted gpa calculator',
      'cumulative gpa calculator',
      'college gpa calculator',
      'high school gpa',
      'grade point average',
    ],
    category: 'everyday',
    icon: 'School',
    popular: true,
    faqs: [
      {
        q: 'How is GPA calculated?',
        a: 'Multiply the grade points of each course (A = 4.0, B = 3.0 and so on) by its credits, add the results, and divide by the total credits.',
      },
      {
        q: 'What is the difference between weighted and unweighted GPA?',
        a: 'Unweighted GPA stops at 4.0 for each course. Weighted GPA usually adds 0.5 for honors and 1.0 for AP or IB, so it can be above 4.0. Colleges often calculate their own unweighted GPA from your transcript.',
      },
      {
        q: 'How do I calculate my cumulative GPA?',
        a: 'Enter your earlier GPA and its credits. The tool multiplies them, adds this semester\'s points and credits, and divides again.',
      },
      {
        q: 'Can I work out what I need next semester?',
        a: 'Yes. Enter the cumulative GPA you want and the credits you have left, and you get the average you need. Above 4.0, the tool tells you that you need more credits.',
      },
      {
        q: 'Does an A+ count as 4.0 or 4.3?',
        a: 'It depends on the school. Many stop at 4.0, others give 4.3. A switch sets it.',
      },
    ],
    related: ['grade-calculator', 'average-calculator', 'percentage-calculator', 'standard-deviation-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'fuel-cost-calculator',
    title: 'Fuel Cost Calculator',
    h1: 'Fuel cost calculator for any trip',
    description:
      'Estimate the fuel cost of a drive in MPG or L/100km, split it between passengers, add the return leg, and compare two vehicles on the same journey.',
    keywords: [
      'fuel cost calculator',
      'gas cost calculator',
      'trip cost calculator',
      'petrol cost calculator',
      'cost per mile',
      'road trip fuel',
    ],
    category: 'everyday',
    icon: 'Fuel',
    faqs: [
      {
        q: 'Which fuel economy units are supported?',
        a: 'US MPG, imperial (UK) MPG, liters per 100 km and kilometers per liter. You can mix units, for example US MPG with a price per liter.',
      },
      {
        q: 'Why is UK MPG higher than US MPG for the same car?',
        a: 'An imperial gallon is 4.546 liters and a US gallon 3.785, so the same car goes about 20% further on an imperial gallon. 40 US MPG is about 48 UK MPG.',
      },
      {
        q: 'Should I use the manufacturer\'s MPG figure?',
        a: 'Use your own figure if you can. Real consumption is typically 10–20% worse than the official test, and more in cold weather, on short trips or with a roof box. Fill up, reset the trip meter, and divide distance by fuel at the next fill.',
      },
      {
        q: 'Does this include the full cost of driving?',
        a: 'No, only fuel. Tires, servicing, insurance and depreciation about double the cost per mile for an average car.',
      },
    ],
    related: ['fuel-economy-converter', 'length-converter', 'speed-converter', 'car-loan-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'roman-numeral-converter',
    title: 'Roman Numeral Converter',
    h1: 'Roman numeral converter',
    description:
      'Convert numbers to Roman numerals and back, from 1 to 3,999,999, with strict checks, the overline for thousands and a reference chart.',
    keywords: [
      'roman numeral converter',
      'roman numerals to numbers',
      'number to roman numerals',
      'roman numeral chart',
      'roman numeral date',
      'vinculum roman numerals',
    ],
    category: 'everyday',
    icon: 'ScrollText',
    faqs: [
      {
        q: 'How do Roman numerals go above 3,999?',
        a: 'A bar over a numeral (a vinculum) multiplies it by 1,000: V with a bar is 5,000. In plain text the same value is often in parentheses, such as (MMM)CMXCIX. The converter reads both.',
      },
      {
        q: 'Why is 4 written IV and not IIII?',
        a: 'A smaller symbol before a larger one is subtracted, and I, X and C may repeat at most three times. IIII appears on some clock faces, but it is not standard.',
      },
      {
        q: 'Is there a Roman numeral for zero?',
        a: 'No, and there are no negative numbers. Medieval writers used the word "nulla" for nothing.',
      },
      {
        q: 'What is 2026 in Roman numerals?',
        a: 'MMXXVI: two thousands (MM), two tens (XX), a five (V) and a one (I).',
      },
    ],
    related: ['number-to-words-converter', 'number-base-converter', 'percentage-calculator', 'date-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'number-to-words-converter',
    title: 'Number to Words Converter',
    h1: 'Number to words converter',
    description:
      'Number to words converter for English: cardinal, ordinal or check wording for amounts, with lakh/crore support and a words-to-digits reverse mode.',
    keywords: [
      'number to words',
      'spell out numbers',
      'amount in words',
      'cheque amount in words',
      'words to number converter',
      'number spelling',
    ],
    category: 'everyday',
    icon: 'SpellCheck',
    faqs: [
      {
        q: 'How do I write an amount in words on a check?',
        a: 'Write the whole amount in words and the cents as xx/100: "One thousand two hundred dollars and 50/100". Draw a line through the space that is left, so nobody can add to it.',
      },
      {
        q: 'Do I write "one hundred and five" or "one hundred five"?',
        a: 'British, Irish, Australian and Indian English use "and". American English usually drops it. A switch changes all the results.',
      },
      {
        q: 'Does it handle lakh and crore?',
        a: 'Yes. With the lakh/crore system, 12,500,000 is "one crore twenty-five lakh". The reverse mode reads those words too.',
      },
      {
        q: 'How large a number can it spell?',
        a: 'Up to duodecillion (42 digits), with no loss of precision. Decimals are read digit by digit after "point".',
      },
    ],
    related: ['roman-numeral-converter', 'number-base-converter', 'case-converter', 'word-counter'],
    updated: '2026-12-28',
  },
  {
    slug: 'dice-roller',
    title: 'Dice Roller',
    h1: 'Online dice roller with full notation',
    description:
      'Dice roller for any dice notation, such as 3d6+2, 1d20 or 4d6kh3, with keep-highest support, roll history and a chart of the totals you rolled.',
    keywords: [
      'dice roller',
      'roll d20',
      'virtual dice',
      '3d6 roller',
      'dnd dice roller',
      'random dice generator',
    ],
    category: 'everyday',
    icon: 'Dices',
    faqs: [
      {
        q: 'What dice notation does it understand?',
        a: 'NdX with any number of terms: 3d6+2, 1d20-1, 2d8+1d6+3. Also keep-highest and keep-lowest: 4d6kh3 rolls four dice and keeps the best three.',
      },
      {
        q: 'Are the rolls random?',
        a: 'Yes. They come from crypto.getRandomValues, the secure random generator of the browser, with rejection sampling, so every face is equally likely.',
      },
      {
        q: 'How do I roll with advantage or disadvantage?',
        a: 'Advantage is 2d20kh1 (roll two, keep the highest) and disadvantage is 2d20kl1. Both have a button, and the dropped die is shown struck through.',
      },
      {
        q: 'Why does 3d6 produce far more 10s and 11s than 3s?',
        a: 'There are 27 ways to roll 10 with three dice and only one way to roll 3. Roll a batch to see the shape in the chart.',
      },
    ],
    related: ['coin-flip', 'random-picker', 'uuid-generator', 'standard-deviation-calculator', 'random-number-generator'],
    updated: '2026-12-28',
  },
  {
    slug: 'coin-flip',
    title: 'Coin Flip',
    h1: 'Flip a coin online',
    description:
      'Flip a fair coin with an animated toss, or run up to 10,000 flips at once and see the share of heads move toward 50% in a live chart.',
    keywords: [
      'coin flip',
      'flip a coin',
      'heads or tails',
      'coin toss simulator',
      'random coin flip',
      'coin flip 10000 times',
    ],
    category: 'everyday',
    icon: 'Coins',
    faqs: [
      {
        q: 'Is this coin flip 50/50?',
        a: 'Yes. Each flip reads a new value from crypto.getRandomValues with rejection sampling, so heads and tails are equally likely and flips do not affect each other.',
      },
      {
        q: 'Why did I get eight heads in a row?',
        a: 'Runs are normal. In 1,000 flips, a run of ten identical results is more likely than not.',
      },
      {
        q: 'How many flips can I run at once?',
        a: 'Up to 10,000 in a batch, and batches add up.',
      },
      {
        q: 'Is a real coin toss fair?',
        a: 'Almost. Experiments find a slight bias, about 51%, toward the side that faced up when the coin was flipped.',
      },
    ],
    related: ['dice-roller', 'random-picker', 'yes-or-no-wheel', 'uuid-generator', 'percentage-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'random-picker',
    title: 'Random Picker',
    h1: 'Random name picker and list shuffler',
    description:
      'Random name picker: paste a list and draw winners with no repeats, add weights, or shuffle the whole list. Uses cryptographic randomness.',
    keywords: [
      'random name picker',
      'random picker wheel',
      'giveaway winner picker',
      'list randomizer',
      'random selector',
      'shuffle list',
    ],
    category: 'everyday',
    icon: 'Shuffle',
    faqs: [
      {
        q: 'Can I pick more than one winner?',
        a: 'Yes. Set the number of winners. Nobody is picked twice. If you ask for more winners than there are entries, everyone wins.',
      },
      {
        q: 'How do weights work?',
        a: 'Switch weights on and write "Name | 3" to give that line three times the chance of a line with weight 1. The odds table lists each chance.',
      },
      {
        q: 'Is this fair enough for a giveaway?',
        a: 'The draw uses crypto.getRandomValues with an unbiased Fisher–Yates shuffle. It leaves no record that others can check, so record your screen if you need proof.',
      },
    ],
    related: ['dice-roller', 'coin-flip', 'wheel-spinner', 'secret-santa-generator', 'sort-lines', 'remove-duplicate-lines'],
    updated: '2026-12-28',
  },
]
