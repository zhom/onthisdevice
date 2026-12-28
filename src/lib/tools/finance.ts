import type { Tool } from './types'

export const tools: Tool[] = [
  {
    slug: 'mortgage-calculator',
    title: 'Mortgage Calculator',
    h1: 'Mortgage calculator with taxes, insurance and PMI',
    description:
      'Mortgage calculator for the full monthly payment with property tax, insurance, HOA and PMI, plus total interest, payoff date and amortization schedule.',
    keywords: [
      'mortgage payment calculator',
      'home loan calculator',
      'amortization schedule',
      'pmi calculator',
      'house payment calculator',
      'extra mortgage payment calculator',
    ],
    category: 'finance',
    icon: 'House',
    popular: true,
    faqs: [
      {
        q: 'What does the monthly payment include?',
        a: 'Principal and interest, plus the costs most lenders collect with them: property tax, homeowners insurance, HOA fees, and PMI while you owe more than 80% of the home value. Set any of them to zero to leave it out.',
      },
      {
        q: 'When does PMI stop?',
        a: 'The calculator drops PMI when the balance falls below 80% of the purchase price. On a conventional US loan you can normally ask to cancel it then. Lenders must cancel it at 78%, and may use an appraised value in place of the price.',
      },
      {
        q: 'How much does one extra payment a month save?',
        a: 'Enter an amount in the extra monthly principal field to see the interest saved and the months cut. On a 30-year loan, a small extra amount often cuts several years.',
      },
      {
        q: 'Is the amortization schedule downloadable?',
        a: 'Yes. The CSV has every payment with its interest, principal and remaining balance.',
      },
    ],
    related: ['loan-calculator', 'car-loan-calculator', 'compound-interest-calculator', 'inflation-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'loan-calculator',
    title: 'Loan Calculator',
    h1: 'Loan calculator with amortization schedule',
    description:
      'Loan calculator: work out the monthly payment, total interest and total cost of any amortizing loan, with a payment schedule you can download as CSV.',
    keywords: [
      'personal loan calculator',
      'monthly payment calculator',
      'installment loan calculator',
      'amortization calculator',
      'student loan calculator',
      'interest calculator',
    ],
    category: 'finance',
    icon: 'Landmark',
    popular: true,
    faqs: [
      {
        q: 'What kind of loans does this cover?',
        a: 'Any loan repaid in equal monthly installments at a fixed rate: personal, student, business and home improvement loans, and most car loans. It does not cover interest-only or balloon loans.',
      },
      {
        q: 'What is the difference between the interest rate and the APR?',
        a: 'APR includes the fees, so it is higher than the interest rate when a loan has a fee. Enter the fee separately and compare the total cost of borrowing between lenders.',
      },
      {
        q: 'Why is so much of my first payment interest?',
        a: 'Interest is charged on the balance, which is largest at the start. As the balance falls, more of each payment goes to principal. The schedule shows the month where principal passes interest.',
      },
      {
        q: 'Does paying extra each month help?',
        a: 'Yes. Extra money reduces the principal, so you pay no more interest on that part. Enter an amount in the extra field to see the interest and time saved.',
      },
    ],
    related: ['mortgage-calculator', 'car-loan-calculator', 'simple-interest-calculator', 'compound-interest-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'car-loan-calculator',
    title: 'Car Loan Calculator',
    h1: 'Car loan calculator with tax, trade-in and fees',
    description:
      'Car loan calculator with price, trade-in, down payment, sales tax and fees. See the amount financed, the monthly payment and the total cost.',
    keywords: [
      'auto loan calculator',
      'car payment calculator',
      'vehicle finance calculator',
      'trade in calculator',
      'car loan interest',
      'sales tax on car',
    ],
    category: 'finance',
    icon: 'Car',
    faqs: [
      {
        q: 'How is the amount financed worked out?',
        a: 'Price plus sales tax and fees, minus your down payment, minus your trade-in value less what you still owe on it. Turn off the toggle if you pay the fees in cash.',
      },
      {
        q: 'Is sales tax charged on the trade-in?',
        a: 'In most US states you pay tax on the price after the trade-in credit, and the calculator does the same by default. A few states tax the full price. Turn the toggle off for those.',
      },
      {
        q: 'What is negative equity?',
        a: 'You owe more on your current car than the dealer gives you for it. The difference is added to the new loan, so you start out owing more than the new car is worth and pay more interest.',
      },
      {
        q: 'Is a longer term a good idea?',
        a: 'A 72 or 84-month loan has a lower payment but much more interest, and you owe more than the car is worth for longer. Compare the total cost of a few terms.',
      },
    ],
    related: ['loan-calculator', 'mortgage-calculator', 'simple-interest-calculator', 'salary-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'compound-interest-calculator',
    title: 'Compound Interest Calculator',
    h1: 'Compound interest calculator with regular deposits',
    description:
      'Compound interest calculator: project savings growth with regular deposits and any compounding frequency, and see how much of the balance is interest.',
    keywords: [
      'investment growth calculator',
      'savings interest calculator',
      'future value calculator',
      'daily compound interest',
      'monthly compounding',
      'apy calculator',
    ],
    category: 'finance',
    icon: 'TrendingUp',
    popular: true,
    faqs: [
      {
        q: 'What does compounding frequency change?',
        a: 'How often interest is added to the balance and starts to earn interest itself. At 7% nominal, annual compounding gives 7.00% effective, monthly 7.23% and daily 7.25%.',
      },
      {
        q: 'Can deposits and compounding have different frequencies?',
        a: 'Yes. The nominal rate is converted to the growth over one deposit period with (1 + r/m)^(m/c) − 1, so monthly deposits work in an account that compounds quarterly.',
      },
      {
        q: 'Should I choose deposits at the start or the end of the period?',
        a: 'Use the end of the period for most standing orders. A deposit at the start earns one more period of interest.',
      },
      {
        q: 'Does this account for inflation and tax?',
        a: 'No. The result is in future money before tax. Use the inflation calculator to see it in today’s money, and subtract fund fees from the return you enter.',
      },
    ],
    related: ['savings-goal-calculator', 'retirement-calculator', 'simple-interest-calculator', 'inflation-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'simple-interest-calculator',
    title: 'Simple Interest Calculator',
    h1: 'Simple interest calculator',
    description:
      'Calculate simple interest, or solve for the principal, rate or time, with the worked formula and a side-by-side comparison against compounding.',
    keywords: [
      'simple interest formula',
      'i = prt calculator',
      'interest on a loan',
      'principal rate time',
      'flat rate interest',
    ],
    category: 'finance',
    icon: 'Percent',
    faqs: [
      {
        q: 'What is the simple interest formula?',
        a: 'I = P × r × t, where P is the principal, r the annual rate as a decimal and t the time in years. The final balance is A = P × (1 + r × t).',
      },
      {
        q: 'How is it different from compound interest?',
        a: 'Simple interest is charged on the original principal only, so it grows in a straight line. Compound interest is also charged on earlier interest, so it grows faster each year. The chart compares both.',
      },
      {
        q: 'Can I solve for the rate or the time?',
        a: 'Yes. Pick what to solve for and enter the other three values. The formulas are P = I / (r × t), r = I / (P × t) and t = I / (P × r).',
      },
      {
        q: 'Where is simple interest used?',
        a: 'In short-term promissory notes, many private and family loans, some car loans, certain bond coupons and statutory interest on late payments. Savings accounts and credit cards almost always compound.',
      },
    ],
    related: ['compound-interest-calculator', 'loan-calculator', 'savings-goal-calculator', 'roi-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'savings-goal-calculator',
    title: 'Savings Goal Calculator',
    h1: 'Savings goal calculator',
    description:
      'Savings goal calculator: find the regular deposit to reach a target by a date, or how long your current deposit takes, with a year-by-year plan.',
    keywords: [
      'how much to save per month',
      'savings target calculator',
      'house deposit calculator',
      'emergency fund calculator',
      'save by date calculator',
    ],
    category: 'finance',
    icon: 'PiggyBank',
    faqs: [
      {
        q: 'Should I solve for the deposit or the time?',
        a: 'Solve for the deposit when the date is fixed, such as a wedding or a house deposit. Solve for the time when you know how much you can save each month.',
      },
      {
        q: 'What return should I assume?',
        a: 'For a goal under three years, use the rate on your savings account or term deposit. A higher market return over a longer time comes with the risk that the balance is down in the year you need it.',
      },
      {
        q: 'Why does the answer change so much with the return?',
        a: 'Interest earns interest for all the years left. For a short goal the deposits make up almost all of the total. For a ten-year goal the return can supply a third of it.',
      },
      {
        q: 'Does it account for inflation?',
        a: 'No. If you will buy something in several years, raise the target for inflation first. The inflation calculator helps with that.',
      },
    ],
    related: ['compound-interest-calculator', 'retirement-calculator', 'inflation-calculator', 'salary-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'monte-carlo-retirement-calculator',
    title: 'Monte Carlo Retirement Calculator',
    h1: 'Monte Carlo retirement calculator',
    description:
      'Will your money last? Run a million simulated retirements on real stock returns since 1871 and see your chance of success at each age and spending level.',
    keywords: [
      'retirement simulator',
      'will my money last',
      'retirement success rate',
      'safe withdrawal rate calculator',
      'sequence of returns risk',
      'fire calculator',
      'historical retirement calculator',
    ],
    category: 'finance',
    icon: 'Dices',
    faqs: [
      {
        q: 'What is a Monte Carlo retirement calculator?',
        a: 'It runs your plan many times with different market returns and counts how often the money lasts. One average return hides the order of good and bad years, and bad years early in retirement do the most damage.',
      },
      {
        q: 'Where do the returns come from?',
        a: 'From monthly US stock market data since 1871, with dividends reinvested and inflation removed. Each simulated life joins random 5-year runs of real months, so crashes and recoveries stay together as they happened.',
      },
      {
        q: 'What is a good success rate?',
        a: 'Many planners aim for 85 to 95%. Above that you may work longer than you need to. A failure means you would have to spend less for a time.',
      },
      {
        q: 'What does this calculator leave out?',
        a: 'Taxes, fund fees, pensions and social security. It uses only US history, which was one of the best markets of the period. To allow for this, plan with lower spending. Subtract pension income from your spending.',
      },
    ],
    related: ['retirement-calculator', 'stock-market-return-calculator', 'compound-interest-calculator', 'inflation-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'retirement-calculator',
    title: 'Retirement Calculator',
    h1: 'Retirement savings calculator',
    description:
      'Project your retirement savings in future money and in today’s money, then see the yearly income they support at a 4% withdrawal rate.',
    keywords: [
      'retirement savings calculator',
      '401k calculator',
      'pension projection',
      'nest egg calculator',
      '4 percent rule',
      'fire calculator',
    ],
    category: 'finance',
    icon: 'Umbrella',
    faqs: [
      {
        q: 'What is the difference between the nominal and real figures?',
        a: 'Nominal is the number on your future statement. Real is that number after inflation, in what money buys today. At 2.5% inflation over 30 years, the real figure is about half the nominal one.',
      },
      {
        q: 'What is the 4% rule?',
        a: 'A rule of thumb from studies of historical US portfolios: withdraw 4% of the balance in the first year, then raise that amount with inflation each year. It is not a guarantee. You can change the rate here.',
      },
      {
        q: 'Should I include my employer match?',
        a: 'Yes. Add it to the monthly contribution. Do the same for tax relief on pension contributions if it is paid into the account.',
      },
      {
        q: 'What return should I use?',
        a: 'Use a long-run average for your mix of assets, minus your fund fees. A global stock portfolio has returned about 7% nominal before fees in the past. A mix with many bonds returns less and moves less.',
      },
      {
        q: 'What does the yearly contribution increase do?',
        a: 'It raises your contribution each year, as your pay rises. Even 2% a year changes a 30-year projection noticeably.',
      },
    ],
    related: ['compound-interest-calculator', 'savings-goal-calculator', 'inflation-calculator', 'roi-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'roi-calculator',
    title: 'ROI Calculator',
    h1: 'Return on investment (ROI) calculator',
    description:
      'Calculate ROI, net profit and annualized return over any holding period, and compare the result against a benchmark rate you choose.',
    keywords: [
      'return on investment calculator',
      'annualized return calculator',
      'cagr calculator',
      'investment profit calculator',
      'roi formula',
    ],
    category: 'finance',
    icon: 'ChartLine',
    faqs: [
      {
        q: 'What is the difference between ROI and annualized ROI?',
        a: 'ROI is the total percentage gain over the whole time you held the investment. Annualized ROI (CAGR) is the steady yearly rate that gives the same result. Use it to compare a two-year deal with a ten-year one.',
      },
      {
        q: 'What counts as a cost?',
        a: 'Everything you paid: the purchase, commission, fees, stamp duty, renovation or campaign spend. If you leave costs out, the ROI is too high.',
      },
      {
        q: 'How do I handle dividends or rent?',
        a: 'Put the total cash you received in the income field. It is added to the final value.',
      },
      {
        q: 'What if I added money along the way?',
        a: 'ROI counts all the money as invested for the whole period. If you added or took out money on the way, use the IRR calculator.',
      },
    ],
    related: ['compound-interest-calculator', 'inflation-calculator', 'break-even-calculator', 'retirement-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'inflation-calculator',
    title: 'Inflation Calculator',
    h1: 'Inflation calculator (US CPI, 1913 to today)',
    description:
      'Compare purchasing power between any two years using the official CPI-U series from 1913, or project prices forward at a custom inflation rate.',
    keywords: [
      'purchasing power calculator',
      'cpi calculator',
      'value of money over time',
      'historical inflation',
      'cost of living calculator',
      'dollar value calculator',
    ],
    category: 'finance',
    icon: 'Coins',
    faqs: [
      {
        q: 'Where does the CPI data come from?',
        a: 'From the US Bureau of Labor Statistics: the annual average CPI-U, Consumer Price Index for All Urban Consumers, US city average, all items, index base 1982-84 = 100.',
      },
      {
        q: 'How is the equivalent value calculated?',
        a: 'Value = amount × CPI(to year) ÷ CPI(from year). The same ratio gives cumulative inflation and the average annual rate.',
      },
      {
        q: 'Why do my own prices rise faster?',
        a: 'CPI-U tracks a fixed basket for the average urban US household. If you spend more on housing, healthcare, childcare or tuition, your own rate has been higher for most of the last two decades.',
      },
      {
        q: 'Can I use it for other countries?',
        a: 'The CPI table covers only the US. For another country, choose the custom rate and enter its average inflation rate.',
      },
      {
        q: 'How current is the data?',
        a: 'It has annual averages up to the last complete year. The table is updated from the BLS.',
      },
    ],
    related: ['compound-interest-calculator', 'retirement-calculator', 'salary-calculator', 'savings-goal-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'salary-calculator',
    title: 'Salary Calculator',
    h1: 'Salary calculator: hourly to annual and back',
    description:
      'Salary calculator: convert pay between hourly, daily, weekly, bi-weekly, monthly and annual, adjust for holidays and leave, and see what a raise is worth.',
    keywords: [
      'hourly to salary calculator',
      'annual salary calculator',
      'wage converter',
      'pay raise calculator',
      'hourly rate calculator',
      'salary to hourly',
    ],
    category: 'finance',
    icon: 'Briefcase',
    faqs: [
      {
        q: 'How do I convert an hourly rate to an annual salary?',
        a: 'Multiply the hourly rate by your hours a week and by the weeks you work in a year. 40 hours over 52 weeks is 2,080 hours, so $30 an hour is $62,400 a year.',
      },
      {
        q: 'What does the adjusted column mean?',
        a: 'It counts public holidays and vacation days as unpaid. For an hourly worker, 10 holidays and 15 leave days remove five weeks of pay. Use it to compare an hourly rate with a salary that includes paid leave.',
      },
      {
        q: 'Why do bi-weekly and semi-monthly pay differ?',
        a: 'Bi-weekly is 26 pay dates a year and semi-monthly is 24, so each payment differs for the same annual pay. Some years have 27 bi-weekly pay dates.',
      },
      {
        q: 'Are these figures before or after tax?',
        a: 'Before tax. Income tax, social security or national insurance, pension contributions and health premiums come off later and depend on where you live.',
      },
    ],
    related: ['compound-interest-calculator', 'inflation-calculator', 'savings-goal-calculator', 'retirement-calculator', 'break-even-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'break-even-calculator',
    title: 'Break-Even Calculator',
    h1: 'Break-even point calculator',
    description:
      'Break-even calculator: find the units and revenue that cover your costs, with contribution margin, margin of safety and a cost and revenue chart.',
    keywords: [
      'break even point',
      'contribution margin calculator',
      'break even analysis',
      'fixed and variable costs',
      'margin of safety',
      'break even units',
    ],
    category: 'finance',
    icon: 'Scale',
    faqs: [
      {
        q: 'What is the break-even formula?',
        a: 'Break-even units = fixed costs ÷ (price − variable cost per unit). Break-even revenue is that number of units times the price.',
      },
      {
        q: 'Which costs are fixed and which are variable?',
        a: 'Fixed costs stay the same at any volume: rent, salaries, software, insurance. Variable costs grow with each unit: materials, packaging, shipping, payment processing. Treat a cost that rises in steps, such as a second shift, as fixed inside the range you study.',
      },
      {
        q: 'What is the margin of safety?',
        a: 'The gap between the sales you expect and the sales you need. With a 30% margin of safety, revenue can fall by nearly a third before you lose money.',
      },
      {
        q: 'What if I sell several products?',
        a: 'Use the average price and variable cost weighted by your expected sales mix, or calculate each product line on its own and divide the fixed costs between them.',
      },
    ],
    related: ['roi-calculator', 'loan-calculator', 'salary-calculator', 'percentage-calculator'],
    updated: '2026-12-28',
  },
]
