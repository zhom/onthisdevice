import type { Tool } from './types'

/**
 * Round-2 batch `calc-money` — finance, work and home calculators.
 *
 * Ten tools plus ten sibling URLs. Every entry has its own description, FAQs
 * and related rail; the pages that share a React island differ in copy, H1 and
 * reference content.
 */
export const tools: Tool[] = [
  /* ───────────────────────────── finance ───────────────────────────── */
  {
    slug: 'amortization-schedule-calculator',
    title: 'Amortization Schedule Calculator',
    h1: 'Amortization schedule calculator',
    description:
      'Amortization schedule calculator: a month-by-month table with extra payments and lump sums, ready to export to CSV, Excel or PDF.',
    keywords: [
      'loan amortization table',
      'amortization calculator with extra payments',
      'mortgage amortization schedule',
      'loan payoff schedule',
      'principal and interest breakdown',
    ],
    category: 'finance',
    icon: 'TableProperties',
    popular: true,
    faqs: [
      {
        q: 'What is an amortization schedule?',
        a: 'The payment-by-payment plan of a loan: how much of each installment is interest, how much reduces the balance and what you still owe. Early payments are mostly interest, because interest is charged on the balance.',
      },
      {
        q: 'How much interest do extra payments save?',
        a: 'On a 30-year loan at 6.25%, an extra 200 a month usually removes several years and tens of thousands in interest. Enter your own numbers to see the saving.',
      },
      {
        q: 'Why does the last payment differ from the others?',
        a: 'The payment is rounded to the cent, which leaves a small amount at the end. Lenders add it to the last payment, and so does this calculator.',
      },
      {
        q: 'Can I export the schedule?',
        a: 'Yes, as CSV, Excel (.xlsx) or PDF.',
      },
      {
        q: 'Does this work for car loans and personal loans?',
        a: 'Yes, for any fixed-rate loan with equal monthly payments: mortgages, car, student and personal loans.',
      },
    ],
    related: [
      'mortgage-calculator',
      'loan-calculator',
      'car-loan-calculator',
      'house-affordability-calculator',
      'credit-card-payoff-calculator',
      'debt-payoff-calculator',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'house-affordability-calculator',
    title: 'Home Affordability Calculator',
    h1: 'How much house can I afford?',
    description:
      'Home affordability calculator: find the highest home price your income supports under the 28/36 DTI rule, with property tax, insurance, HOA and PMI.',
    keywords: [
      'how much house can i afford',
      'home affordability',
      'debt to income ratio calculator',
      'mortgage affordability',
      'dti calculator',
    ],
    category: 'finance',
    icon: 'House',
    faqs: [
      {
        q: 'What is the 28/36 rule?',
        a: 'A lender benchmark: housing costs under 28% of gross monthly income (the front-end ratio) and all debt payments under 36% (the back-end ratio). The calculator shows which one limits you.',
      },
      {
        q: 'Does this include property tax and insurance?',
        a: 'Yes. It uses the full payment that a lender tests: principal, interest, tax, insurance and HOA fees, plus PMI when the loan is above 80% of the price.',
      },
      {
        q: 'Why does the answer drop so much when I add debts?',
        a: 'Card and car payments use the same 36% limit as your mortgage. Every 100 of monthly debt removes about 15,000–20,000 of borrowing power at current rates.',
      },
      {
        q: 'Should I borrow the maximum?',
        a: 'Usually not. The lender’s maximum ignores childcare, commuting and maintenance, and property tax and insurance rise every year. Many buyers use a 25/33 rule instead.',
      },
    ],
    related: [
      'mortgage-calculator',
      'amortization-schedule-calculator',
      'budget-calculator',
      'debt-payoff-calculator',
      'savings-goal-calculator',
      'loan-calculator',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'credit-card-payoff-calculator',
    title: 'Credit Card Payoff Calculator',
    h1: 'Credit card payoff calculator',
    description:
      'Credit card payoff calculator: see how many months your balance takes to clear and the interest it costs, and compare it with paying only the minimum.',
    keywords: [
      'credit card interest calculator',
      'how long to pay off credit card',
      'minimum payment calculator',
      'card payoff plan',
      'apr calculator',
    ],
    category: 'finance',
    icon: 'CreditCard',
    faqs: [
      {
        q: 'How is credit card interest calculated?',
        a: 'The APR divided by twelve applies to the balance you carry into the month. A 22.9% APR is 1.908% a month, which is 122 of interest on a balance of 6,400.',
      },
      {
        q: 'Why does the minimum payment take so long?',
        a: 'The minimum falls with the balance. At 2% of the balance, on a card that charges nearly 2% a month, it is only a little more than the interest, so the payoff can take decades.',
      },
      {
        q: 'What payment do I need to be debt-free by a certain date?',
        a: 'Choose "payment from a deadline" and enter the number of months.',
      },
      {
        q: 'Does paying in full every month avoid interest?',
        a: 'On purchases, yes, because of the grace period. Cash advances and balance transfers usually have no grace period and charge interest from the first day.',
      },
    ],
    related: [
      'debt-payoff-calculator',
      'amortization-schedule-calculator',
      'budget-calculator',
      'loan-calculator',
      'simple-interest-calculator',
      'compound-interest-calculator',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'debt-payoff-calculator',
    title: 'Debt Snowball vs Avalanche',
    h1: 'Debt payoff calculator: snowball vs avalanche',
    description:
      'Debt payoff calculator: compare the snowball and avalanche methods for all your debts, with payoff order, monthly plan, interest paid and time saved.',
    keywords: [
      'debt snowball calculator',
      'debt avalanche calculator',
      'debt payoff plan',
      'pay off debt faster',
      'multiple debt calculator',
    ],
    category: 'finance',
    icon: 'Snowflake',
    faqs: [
      {
        q: 'What is the difference between snowball and avalanche?',
        a: 'Snowball pays the smallest balance first. Avalanche pays the highest APR first and always costs less in interest. Both pay the minimum on the other debts and move each cleared minimum to the next debt.',
      },
      {
        q: 'Which one should I use?',
        a: 'Avalanche costs less, and this page shows how much. Snowball gives an early win that helps some people keep going. If the difference is small, pick the method you will finish.',
      },
      {
        q: 'What is the rollover?',
        a: 'When a debt is paid off, its payment goes to the next debt in the order, so the payment on each next debt grows. Both methods do this.',
      },
      {
        q: 'Does this save my debts?',
        a: 'Only if you turn on the save switch, and then only in this browser. A delete button is next to it.',
      },
      {
        q: 'Should I include my mortgage?',
        a: 'Usually not. A large low-rate mortgage distorts the plan. Use the amortization schedule for it.',
      },
    ],
    related: [
      'credit-card-payoff-calculator',
      'amortization-schedule-calculator',
      'budget-calculator',
      'loan-calculator',
      'house-affordability-calculator',
      'savings-goal-calculator',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'budget-calculator',
    title: '50/30/20 Budget Calculator',
    h1: '50/30/20 budget calculator',
    description:
      '50/30/20 budget calculator: split your take-home pay into needs, wants and savings, add your own line items and see the variance from each target.',
    keywords: [
      '50 30 20 rule',
      'monthly budget planner',
      'budget percentage calculator',
      'take home pay budget',
      'needs wants savings',
    ],
    category: 'finance',
    icon: 'PiggyBank',
    faqs: [
      {
        q: 'What is the 50/30/20 rule?',
        a: 'Half of your take-home pay goes to needs, 30% to wants and 20% to savings and extra debt payments. The rule comes from the book All Your Worth by Elizabeth Warren and Amelia Warren Tyagi.',
      },
      {
        q: 'Is it based on gross or net income?',
        a: 'Net: the money that reaches your account after tax and payroll deductions. With gross pay, each target is too high by about your average tax rate.',
      },
      {
        q: 'What counts as a need?',
        a: 'What you must pay in a bad month: rent or mortgage, utilities, groceries, transport to work, insurance and the minimum payment on every debt. Anything above the minimum counts as savings.',
      },
      {
        q: 'My rent is more than 50% of my pay. What can I do?',
        a: 'Change the split. The 60/20/20 preset suits an expensive city.',
      },
      {
        q: 'Is my budget saved?',
        a: 'Only if you turn on the save switch, and then only in this browser. A delete button is next to it.',
      },
    ],
    related: [
      'hourly-to-salary-calculator',
      'debt-payoff-calculator',
      'savings-goal-calculator',
      'house-affordability-calculator',
      'salary-calculator',
      'credit-card-payoff-calculator',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'hourly-to-salary-calculator',
    title: 'Hourly to Salary Calculator',
    h1: 'Hourly to salary calculator',
    description:
      'Hourly to salary calculator: convert an hourly rate to weekly, monthly and annual pay and back, with hours per week, unpaid time off and overtime.',
    keywords: [
      'hourly to annual salary',
      'salary to hourly',
      'yearly income calculator',
      'wage converter',
      'how much is 25 an hour a year',
    ],
    category: 'finance',
    icon: 'Banknote',
    faqs: [
      {
        q: 'How do I convert an hourly rate to an annual salary?',
        a: 'Multiply the hourly rate by the hours a week and the paid weeks a year. At 40 hours and 52 weeks that is 2,080 hours, so 25 an hour is 52,000 a year before tax.',
      },
      {
        q: 'Why is "weekly pay × 4" wrong for a monthly figure?',
        a: 'An average month has 4.33 weeks, so four weeks gives a figure about 8% too low. Divide the annual figure by twelve.',
      },
      {
        q: 'What is the difference between semi-monthly and bi-weekly pay?',
        a: 'Semi-monthly is 24 payments a year and bi-weekly is 26, so each check differs for the same salary. With bi-weekly pay, two months a year have three pay dates.',
      },
      {
        q: 'Are these figures before or after tax?',
        a: 'Before tax. Take-home pay depends on your country, state, filing status and deductions.',
      },
      {
        q: 'How should I enter paid vacation?',
        a: 'Leave the weeks per year at 52. Reduce the number only for unpaid weeks, or use the unpaid-days field.',
      },
    ],
    related: [
      'salary-calculator',
      'time-card-calculator',
      'budget-calculator',
      'hours-calculator',
      'decimal-hours-converter',
      'house-affordability-calculator',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'margin-and-markup-calculator',
    title: 'Margin and Markup Calculator',
    h1: 'Margin and markup calculator',
    description:
      'Margin and markup calculator: solve for cost, price, margin or markup, see both percentages side by side, and price a pasted list of costs.',
    keywords: [
      'margin vs markup',
      'gross margin calculator',
      'markup percentage',
      'selling price calculator',
      'pricing calculator',
    ],
    category: 'finance',
    icon: 'Percent',
    faqs: [
      {
        q: 'What is the difference between margin and markup?',
        a: 'Margin is profit divided by the selling price. Markup is profit divided by the cost. A 50% markup is a 33.3% margin.',
      },
      {
        q: 'How do I price for a target margin?',
        a: 'Divide the cost by one minus the margin. For a 40% margin on a cost of 30: 30 ÷ 0.60 = 50. If you add 40% to the cost you get 42, which is only a 28.6% margin.',
      },
      {
        q: 'Can I price a whole list at once?',
        a: 'Yes. Paste a column of costs, or "name, cost" lines, into the bulk panel. Each row gets a price at your margin or markup, and you can download a CSV.',
      },
      {
        q: 'Is this gross or net margin?',
        a: 'Gross, based on the cost of the goods only. Overheads, shipping, payment fees, returns and tax are not included.',
      },
    ],
    related: [
      'profit-margin-calculator',
      'markup-calculator',
      'break-even-calculator',
      'vat-calculator',
      'discount-calculator',
      'percentage-calculator',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'profit-margin-calculator',
    title: 'Profit Margin Calculator',
    h1: 'Profit margin calculator',
    description:
      'Profit margin calculator: get the gross margin from cost and selling price, or the price that reaches a target margin, with the working shown.',
    keywords: [
      'gross profit margin',
      'margin percentage calculator',
      'profit calculator',
      'net margin',
      'margin formula',
    ],
    category: 'finance',
    icon: 'ChartColumn',
    faqs: [
      {
        q: 'What is the profit margin formula?',
        a: 'Margin % = (selling price − cost) ÷ selling price × 100.',
      },
      {
        q: 'What is a good profit margin?',
        a: 'It depends on the sector. Grocery stores have single-digit gross margins, bars about 60–70% on drinks, and software 80% or more.',
      },
      {
        q: 'Why can a margin never reach 100%?',
        a: 'Profit is a share of the price, so a 100% margin would mean the goods cost you nothing. Markup has no such limit.',
      },
      {
        q: 'Is this gross margin or net margin?',
        a: 'Gross margin: revenue minus the direct cost of the goods. Net margin also subtracts overheads, salaries, marketing, interest and tax.',
      },
    ],
    related: [
      'margin-and-markup-calculator',
      'markup-calculator',
      'break-even-calculator',
      'roi-calculator',
      'percentage-calculator',
      'vat-calculator',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'markup-calculator',
    title: 'Markup Calculator',
    h1: 'Markup calculator',
    description:
      'Markup calculator: apply a markup percentage to a cost to get the selling price, and see the gross margin that the markup gives.',
    keywords: [
      'markup percentage calculator',
      'cost plus pricing',
      'markup formula',
      'wholesale to retail price',
      'keystone markup',
    ],
    category: 'finance',
    icon: 'Tags',
    faqs: [
      {
        q: 'What is the markup formula?',
        a: 'Markup % = (price − cost) ÷ cost × 100, and price = cost × (1 + markup). A 100% markup ("keystone" pricing in retail) doubles the cost and gives a 50% margin.',
      },
      {
        q: 'What markup do I need for a given margin?',
        a: 'Markup = margin ÷ (1 − margin). A 40% margin needs a 66.7% markup and a 50% margin needs 100%. The table on this page lists common pairs.',
      },
      {
        q: 'Is markup the same as profit?',
        a: 'No. Profit is the cash difference between price and cost. Markup is that profit as a percentage of the cost.',
      },
      {
        q: 'Can I mark up a whole price list at once?',
        a: 'Yes. Paste your costs into the bulk panel to get a price and a margin for each line.',
      },
    ],
    related: [
      'margin-and-markup-calculator',
      'profit-margin-calculator',
      'sales-tax-calculator',
      'vat-calculator',
      'discount-calculator',
      'break-even-calculator',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'vat-calculator',
    title: 'VAT Calculator',
    h1: 'VAT calculator: add or remove VAT',
    description:
      'Add or remove VAT at any rate, with UK, Irish and EU presets, reverse VAT, and a multi-line invoice totaling net, VAT and gross.',
    keywords: [
      'add vat',
      'remove vat',
      'reverse vat calculator',
      'uk vat 20 percent',
      'vat inclusive price',
    ],
    category: 'finance',
    icon: 'ReceiptText',
    faqs: [
      {
        q: 'How do I remove VAT from a price?',
        a: 'Divide by 1 plus the rate. For UK 20%, divide the gross price by 1.2. If you subtract 20% from the gross price, the net figure is too low.',
      },
      {
        q: 'What is the VAT fraction?',
        a: 'The share of a gross amount that is tax: rate ÷ (100 + rate). At 20% it is 20/120, so a sixth of the gross price is VAT.',
      },
      {
        q: 'Are the country rates kept up to date?',
        a: 'The page shows the date they were checked. Confirm the current rate with your tax authority before you file.',
      },
      {
        q: 'Can I do a whole invoice?',
        a: 'Yes. The multi-line panel takes any number of lines, each with its own rate. It rounds each line separately, as accounting software does, and exports to CSV, Excel or PDF.',
      },
      {
        q: 'Should I calculate margin before or after VAT?',
        a: 'On the net price. VAT goes to the tax authority and is not part of your revenue.',
      },
    ],
    related: [
      'gst-calculator',
      'sales-tax-calculator',
      'margin-and-markup-calculator',
      'discount-calculator',
      'percentage-calculator',
      'markup-calculator',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'gst-calculator',
    title: 'GST Calculator',
    h1: 'GST calculator: add or remove GST',
    description:
      'GST calculator: add or remove GST at Australian, New Zealand, Indian, Singaporean and Canadian rates, with a multi-line invoice to export.',
    keywords: [
      'gst calculator australia',
      'gst inclusive price',
      'nz gst 15',
      'india gst 18 percent',
      'hst calculator',
    ],
    category: 'finance',
    icon: 'Receipt',
    faqs: [
      {
        q: 'How do I work out GST from a GST-inclusive price?',
        a: 'For Australia’s 10% GST, divide the total by 11 to get the GST and by 1.1 to get the price without it. For New Zealand’s 15%, divide by 7.6667 and 1.15.',
      },
      {
        q: 'Which Indian GST rate applies?',
        a: 'Since 22 September 2025 India has two main slabs, 5% and 18%, plus 40% for luxury and sin goods. All three are presets. Pick the slab of your HSN or SAC code.',
      },
      {
        q: 'How does Canadian GST, HST and PST work?',
        a: 'Some provinces charge only the 5% federal GST, some add a provincial PST, and others use a combined HST: 13% in Ontario, 14% in Nova Scotia and 15% in the other Atlantic provinces. For a province with PST, enter the two taxes as two lines.',
      },
      {
        q: 'Is GST the same as VAT?',
        a: 'The arithmetic is the same. Both tax each stage of a sale and give credit for tax already paid. The name and the rules differ by country.',
      },
      {
        q: 'Are the rates current?',
        a: 'The page shows the date they were checked. You can also type your own rate.',
      },
    ],
    related: [
      'vat-calculator',
      'sales-tax-calculator',
      'markup-calculator',
      'margin-and-markup-calculator',
      'discount-calculator',
      'percentage-calculator',
    ],
    updated: '2026-12-28',
  },

  /* ───────────────────────────── datetime ───────────────────────────── */
  {
    slug: 'time-card-calculator',
    title: 'Time Card Calculator',
    h1: 'Time card calculator',
    description:
      'Time card calculator: add up a week of clock-in and clock-out times with unpaid breaks, overtime rules and a pay rate, then print or export it.',
    keywords: [
      'timesheet calculator',
      'weekly time card',
      'work hours calculator with breaks',
      'overtime calculator',
      'punch clock calculator',
    ],
    category: 'datetime',
    icon: 'AlarmClock',
    popular: true,
    faqs: [
      {
        q: 'How do I enter times?',
        a: 'In any common form: 9, 9:00, 0900, 9am and 09:00 all work.',
      },
      {
        q: 'Does it handle overnight shifts?',
        a: 'Yes. If the out time is at or before the in time, the shift ends the next day. 22:00 to 06:00 is eight hours.',
      },
      {
        q: 'How is overtime calculated?',
        a: 'Use a daily rule, a weekly rule or both. Daily overtime counts hours above a limit per day, and weekly overtime counts the remaining hours above a weekly limit. No hour is counted twice.',
      },
      {
        q: 'Will a refresh delete my week?',
        a: 'Yes, unless you turn on the save switch. Then the week stays in this browser, and a delete button is next to the switch.',
      },
      {
        q: 'Can I print the time card for a signature?',
        a: 'Yes. The print button gives a card without the input controls. You can also export CSV, Excel and PDF.',
      },
    ],
    related: [
      'hours-calculator',
      'decimal-hours-converter',
      'military-time-converter',
      'hourly-to-salary-calculator',
      'time-duration-calculator',
      'salary-calculator',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'hours-calculator',
    title: 'Hours Calculator',
    h1: 'Hours calculator: time between two times',
    description:
      'Hours calculator: work out the hours between start and end times, add as many entries as you need, and get the total in h:mm and decimal hours.',
    keywords: [
      'hours between two times',
      'time duration calculator',
      'add up hours and minutes',
      'work hours calculator',
      'hours worked',
    ],
    category: 'datetime',
    icon: 'Clock',
    faqs: [
      {
        q: 'How many hours is 9:15 to 17:40?',
        a: 'Eight hours and twenty-five minutes, or 8.42 in decimal hours.',
      },
      {
        q: 'Can I add up several sessions?',
        a: 'Yes. Add a row for each session. The total covers all rows.',
      },
      {
        q: 'Does it subtract lunch breaks?',
        a: 'Yes. Enter the unpaid break of each entry in minutes. Leave paid breaks at zero.',
      },
      {
        q: 'What is the difference between 8:30 and 8.30?',
        a: '8:30 is eight hours thirty minutes. 8.30 is eight and three-tenths of an hour, or 8 hours 18 minutes. Payroll uses the decimal form. This page shows both.',
      },
    ],
    related: [
      'time-card-calculator',
      'decimal-hours-converter',
      'time-duration-calculator',
      'military-time-converter',
      'hourly-to-salary-calculator',
      'age-calculator',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'decimal-hours-converter',
    title: 'Decimal Hours Converter',
    h1: 'Decimal hours converter',
    description:
      'Decimal hours converter: change hours and minutes to decimal hours and back, with payroll rounding, for one time or a whole pasted column.',
    keywords: [
      'minutes to decimal hours',
      'hours and minutes to decimal',
      'payroll time conversion',
      'time to decimal chart',
      'decimal to hours minutes',
    ],
    category: 'datetime',
    icon: 'Timer',
    faqs: [
      {
        q: 'How do I convert minutes to decimal hours?',
        a: 'Divide the minutes by sixty. Fifteen minutes is 0.25, twenty is 0.333 and forty-five is 0.75. The table on this page lists every five-minute step.',
      },
      {
        q: 'Why does payroll use decimal hours?',
        a: 'Pay is hours times a rate, and you cannot multiply by 7:45. The decimal form is 7.75. If you write 7.45 instead, you lose eighteen minutes of pay per shift.',
      },
      {
        q: 'What is quarter-hour rounding?',
        a: 'It rounds each entry to the nearest 0.25 of an hour. It must round both up and down. Always rounding down is unlawful in several jurisdictions, including under the US FLSA.',
      },
      {
        q: 'Can I convert a whole column from a spreadsheet?',
        a: 'Yes. Paste it into the bulk panel. A line with a colon becomes decimal, a plain number becomes h:mm, and you can copy the results as a column.',
      },
    ],
    related: [
      'time-card-calculator',
      'hours-calculator',
      'military-time-converter',
      'time-converter',
      'hourly-to-salary-calculator',
      'time-duration-calculator',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'military-time-converter',
    title: 'Military Time Converter',
    h1: 'Military time converter',
    description:
      'Military time converter: change 24-hour military time to 12-hour AM/PM and back, with a full clock chart and conversion of a whole list.',
    keywords: [
      'military time chart',
      '24 hour clock converter',
      'army time',
      '1400 in military time',
      'am pm to 24 hour',
    ],
    category: 'datetime',
    icon: 'Clock',
    faqs: [
      {
        q: 'What is 1400 in normal time?',
        a: '2:00 PM. From 1300, subtract twelve to get the PM hour.',
      },
      {
        q: 'Is midnight 0000 or 2400?',
        a: 'Both are the same instant. 0000 starts a day and 2400 ends the day before. Schedules usually write 0000 for a start and 2359 for an end to avoid confusion.',
      },
      {
        q: 'Is military time the same as the 24-hour clock?',
        a: 'The numbers are the same. Military time has no colon (1430), reads whole hours as "hundred", and often adds a zone letter such as Z for UTC or J for local time.',
      },
      {
        q: 'Why is 12 PM noon and 12 AM midnight?',
        a: 'AM and PM mean before and after midday, and midday is neither, so the rule is a convention. Hospitals, airlines and the military use the 24-hour clock to avoid the confusion.',
      },
      {
        q: 'Can I convert a list of times at once?',
        a: 'Yes. Paste a column. Each line is converted to the other format.',
      },
    ],
    related: [
      'time-card-calculator',
      'decimal-hours-converter',
      'hours-calculator',
      'timezone-converter',
      'unix-timestamp-converter',
      'time-converter',
    ],
    updated: '2026-12-28',
  },

  /* ───────────────────────────── everyday ───────────────────────────── */
  {
    slug: 'square-footage-calculator',
    title: 'Square Footage Calculator',
    h1: 'Square footage calculator',
    description:
      'Square footage calculator for several rooms at once, in feet, inches or meters, with a waste allowance, a cost per square foot and list export.',
    keywords: [
      'sq ft calculator',
      'room area calculator',
      'square meters to square feet',
      'floor area calculator',
      'multi room square footage',
    ],
    category: 'home',
    icon: 'Ruler',
    faqs: [
      {
        q: 'How do I calculate square footage?',
        a: 'Multiply length by width in feet. A 12 by 14 foot room is 168 square feet. Divide an irregular space into rectangles and add a row for each.',
      },
      {
        q: 'Can I measure in meters or inches?',
        a: 'Yes. Pick one unit for all fields. Every field also accepts feet and inches such as 12\' 6". Totals show in square feet, square meters and square yards.',
      },
      {
        q: 'How do I handle an L-shaped room?',
        a: 'Use the L-shape option. Enter the full rectangle, then the length and width of the missing corner.',
      },
      {
        q: 'What waste allowance should I add?',
        a: 'Between 5% and 10% for most materials, and 15% for diagonal tile or rooms with many angles. It covers offcuts, breakage and wrong cuts.',
      },
      {
        q: 'Is my room list saved?',
        a: 'Only if you turn on the save switch, and then only in this browser.',
      },
    ],
    related: [
      'flooring-calculator',
      'paint-calculator',
      'tile-calculator',
      'concrete-calculator',
      'area-converter',
      'length-converter',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'paint-calculator',
    title: 'Paint Calculator',
    h1: 'Paint calculator: how much paint do I need?',
    description:
      'Paint calculator: work out how much paint a room needs from the wall size, number of coats and coverage, with doors and windows taken off.',
    keywords: [
      'how much paint do i need',
      'paint coverage calculator',
      'wall paint quantity',
      'litres of paint per room',
      'paint estimator',
    ],
    category: 'home',
    icon: 'PaintRoller',
    faqs: [
      {
        q: 'How much wall does a gallon of paint cover?',
        a: 'About 350 square feet on a smooth, painted wall, or about 10 square meters per liter. Bare drywall, rough plaster and a big color change need more paint, so enter a lower coverage.',
      },
      {
        q: 'How many coats do I need?',
        a: 'Usually two. One is enough only to repaint the same color on a sound wall. Light over dark, or bare plaster, often needs a primer plus two coats.',
      },
      {
        q: 'Does this deduct doors and windows?',
        a: 'Yes: 21 square feet for each door (3 × 7 ft) and 15 square feet for each window (3 × 5 ft). Set the counts to zero to use the full wall area.',
      },
      {
        q: 'How is the wall area worked out from room dimensions?',
        a: '2 × (length + width) × wall height. A 14 by 12 foot room with 8 foot ceilings has 416 square feet of wall before doors and windows.',
      },
      {
        q: 'Should I round up?',
        a: 'Yes, and the calculator does it, because paint is sold in whole cans. A second batch may not match the color.',
      },
    ],
    related: [
      'square-footage-calculator',
      'tile-calculator',
      'flooring-calculator',
      'concrete-calculator',
      'area-converter',
      'volume-converter',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'tile-calculator',
    title: 'Tile Calculator',
    h1: 'Tile calculator: how many tiles do I need?',
    description:
      'Tile calculator: turn floor and wall measurements into the number of tiles and boxes to buy, with grout joints and cutting waste included.',
    keywords: [
      'how many tiles do i need',
      'tile quantity calculator',
      'floor tile calculator',
      'tiles per square metre',
      'grout joint calculator',
    ],
    category: 'home',
    icon: 'Grid3x3',
    faqs: [
      {
        q: 'How many tiles do I need per square foot?',
        a: 'Divide by the area of one tile with its joint. A 12 × 12 inch tile with a 1/8 inch joint covers 12.125 × 12.125 inches, or 1.02 square feet, so 100 square feet needs about 98 tiles before waste.',
      },
      {
        q: 'Does the grout joint matter?',
        a: 'For small mosaic tiles, yes: a 1/8 inch joint takes about 11% of the area with 2 inch tiles. For large tiles the effect is small, but it can change the number of boxes by one.',
      },
      {
        q: 'How much extra should I buy?',
        a: '10% for a straight grid, 15% for diagonal or herringbone, and more for a room with many angles. Buy it in the same batch, because the color can differ between batches.',
      },
      {
        q: 'Can I mix floors and walls in one job?',
        a: 'Yes. Add a row for each surface, use the wall shape for walls, and set a quantity for equal walls.',
      },
    ],
    related: [
      'square-footage-calculator',
      'flooring-calculator',
      'paint-calculator',
      'concrete-calculator',
      'area-converter',
      'length-converter',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'flooring-calculator',
    title: 'Flooring Calculator',
    h1: 'Flooring calculator',
    description:
      'Flooring calculator: turn room measurements into the number of flooring boxes to buy, with a waste allowance and the total material cost.',
    keywords: [
      'flooring square footage',
      'how many boxes of laminate',
      'vinyl plank calculator',
      'hardwood flooring estimator',
      'flooring cost calculator',
    ],
    category: 'home',
    icon: 'Layers',
    faqs: [
      {
        q: 'How many boxes of flooring do I need?',
        a: 'Add the waste to the room area, divide by the coverage on the carton and round up. A 300 square foot room with 10% waste needs 330 square feet, which is 17 boxes of 20 square feet.',
      },
      {
        q: 'Where do I find the coverage per box?',
        a: 'Usually on the end label of the carton, in square feet and square meters. It differs for each product.',
      },
      {
        q: 'How much waste should I allow for planks?',
        a: '10% for a simple rectangular room laid straight, 15% for diagonal layouts, narrow rooms or many doorways. Keep a few spare planks for repairs.',
      },
      {
        q: 'Do I measure under the baseboard?',
        a: 'Measure the full floor to the wall. The flooring runs under the baseboard.',
      },
    ],
    related: [
      'square-footage-calculator',
      'tile-calculator',
      'paint-calculator',
      'concrete-calculator',
      'area-converter',
      'length-converter',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'concrete-calculator',
    title: 'Concrete Calculator',
    h1: 'Concrete calculator',
    description:
      'Concrete calculator: work out cubic yards, cubic meters and bags of concrete for slabs, footings and post holes, with a waste allowance.',
    keywords: [
      'cubic yards of concrete',
      'concrete slab calculator',
      'how many bags of concrete',
      'post hole concrete',
      'concrete volume calculator',
    ],
    category: 'home',
    icon: 'HardHat',
    faqs: [
      {
        q: 'How do I calculate cubic yards of concrete?',
        a: 'Multiply length by width by thickness in feet, then divide by 27. A 20 × 12 foot slab 4 inches thick is 80 cubic feet, or 2.96 cubic yards before waste.',
      },
      {
        q: 'How many bags of concrete are in a cubic yard?',
        a: 'Forty-five 80 lb bags, sixty 60 lb bags or ninety 40 lb bags. They yield 0.60, 0.45 and 0.30 cubic feet each. The calculator rounds up to whole bags.',
      },
      {
        q: 'When should I order ready-mix instead of bags?',
        a: 'From about one cubic yard, which is forty-five 80 lb bags to mix by hand. Most suppliers have a minimum load and a short-load charge.',
      },
      {
        q: 'How much extra should I order?',
        a: '5% to 10%. The ground is never level, forms bulge a little, and if you run out during a pour you get a cold joint that you cannot repair.',
      },
      {
        q: 'Can I mix slabs and post holes in one job?',
        a: 'Yes. Add a slab row for each flat pour and a round column row for each hole, and set a quantity for equal holes.',
      },
    ],
    related: [
      'square-footage-calculator',
      'flooring-calculator',
      'tile-calculator',
      'paint-calculator',
      'volume-converter',
      'weight-converter',
    ],
    updated: '2026-12-28',
  },
]
