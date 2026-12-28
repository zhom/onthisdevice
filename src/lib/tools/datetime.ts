import type { Tool } from './types'

export const tools: Tool[] = [
  {
    slug: 'age-calculator',
    title: 'Age Calculator',
    h1: 'Age calculator: exact age in years, months and days',
    description:
      'Age calculator for your exact age in years, months and days, plus total weeks, hours and minutes lived, your birth weekday and next birthday.',
    keywords: [
      'how old am i',
      'age in days',
      'date of birth calculator',
      'birthday calculator',
      'chronological age',
      'age in months',
    ],
    category: 'datetime',
    icon: 'Cake',
    popular: true,
    faqs: [
      {
        q: 'How is exact age in years, months and days calculated?',
        a: 'It counts whole years, then whole months from that birthday, then the days that are left. From 1 January to 1 March is "2 months, 0 days".',
      },
      {
        q: 'What happens if I was born on 29 February?',
        a: 'In non-leap years your birthday counts as 28 February, as in most legal systems and calendar libraries. The total-days figure does not change.',
      },
      {
        q: 'Does the timezone matter?',
        a: 'It sets what "today" is, so your age can shift by one day around midnight. You can change the time zone.',
      },
      {
        q: 'Can I calculate my age on a future or past date?',
        a: 'Yes. Set the "age at date" field to any date.',
      },
    ],
    related: ['date-difference-calculator', 'days-until-christmas', 'countdown-timer', 'week-number-calculator', 'pregnancy-due-date-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'date-difference-calculator',
    title: 'Date Difference Calculator',
    h1: 'Date difference calculator: days between two dates',
    description:
      'Date difference calculator: count the days, weeks, months and years between two dates, with or without the end date, or in business days only.',
    keywords: [
      'days between dates',
      'date duration calculator',
      'how many days between',
      'weeks between dates',
      'time between two dates',
    ],
    category: 'datetime',
    icon: 'CalendarRange',
    popular: true,
    faqs: [
      {
        q: 'Should I include the end date?',
        a: 'Include it when both dates are days you count: a hotel stay of 3–5 June is three days. Exclude it for elapsed time, which is usual for deadlines, notice periods and interest.',
      },
      {
        q: 'Why is "months" not days ÷ 30?',
        a: 'Calendar months have 28–31 days, so the tool counts whole months from the start date and then the days left. It also shows days ÷ 30.44 as an average.',
      },
      {
        q: 'How are business days counted?',
        a: 'Every day between the two dates except Saturdays and Sundays. To leave out public holidays, use the business days calculator.',
      },
      {
        q: 'Does it handle dates before 1970 or far in the future?',
        a: 'Yes, from year 1 to year 9999, with the Gregorian leap year rules.',
      },
    ],
    related: ['business-days-calculator', 'date-calculator', 'age-calculator', 'week-number-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'date-calculator',
    title: 'Date Calculator',
    h1: 'Date calculator: add or subtract days from a date',
    description:
      'Date calculator to add or subtract days, weeks, months and years from any date. The business-days mode skips Saturdays and Sundays.',
    keywords: [
      'add days to date',
      'subtract days from date',
      'date plus days',
      '90 days from today',
      'what date will it be',
    ],
    category: 'datetime',
    icon: 'CalendarPlus',
    faqs: [
      {
        q: 'What does "31 January plus one month" give?',
        a: '28 February, or 29 in a leap year. When the month has no such day, the result is the last day of that month.',
      },
      {
        q: 'In what order are the units applied?',
        a: 'Years, then months, weeks and days. The order matters at month ends, so the steps show each date on the way.',
      },
      {
        q: 'What does business-days mode do?',
        a: 'It counts only Monday to Friday: 10 business days from a Thursday is the Thursday two weeks later. From a weekend, the first day counted is Monday.',
      },
      {
        q: 'Can I count backwards?',
        a: 'Yes. Choose Subtract, or enter negative numbers.',
      },
    ],
    related: ['date-difference-calculator', 'business-days-calculator', 'countdown-timer', 'age-calculator', 'pregnancy-due-date-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'business-days-calculator',
    title: 'Business Days Calculator',
    h1: 'Business days calculator: working days between two dates',
    description:
      'Business days calculator: count working days between two dates with your own weekend days and holiday list, and see each day that was excluded.',
    keywords: [
      'working days calculator',
      'weekdays between dates',
      'business day count',
      'net workdays',
      'holiday calendar calculator',
    ],
    category: 'datetime',
    icon: 'Briefcase',
    faqs: [
      {
        q: 'Which days count as the weekend?',
        a: 'Saturday and Sunday by default. Turn each weekday on or off, for example Friday and Saturday for some Gulf states.',
      },
      {
        q: 'Where are my holidays stored?',
        a: 'In this browser only. If you clear site data or change browser, the list is lost. Export it as CSV to keep a copy.',
      },
      {
        q: 'Are the start and end dates included?',
        a: 'Yes, both, when they are working days. SLAs and notice periods are normally counted this way.',
      },
      {
        q: 'What if a holiday falls on a weekend?',
        a: 'It is not subtracted twice. The tool removes weekends first, then lists the holidays that fall on a working day.',
      },
    ],
    related: ['date-difference-calculator', 'date-calculator', 'week-number-calculator', 'days-until-christmas'],
    updated: '2026-12-28',
  },
  {
    slug: 'countdown-timer',
    title: 'Countdown Timer',
    h1: 'Countdown timer to any date and time',
    description:
      'Countdown timer to any date and time, with milestone presets, an optional alarm and a share link that holds the target date, title and timezone.',
    keywords: [
      'countdown to date',
      'days until',
      'event countdown',
      'countdown clock',
      'time until',
      'deadline timer',
    ],
    category: 'datetime',
    icon: 'Timer',
    faqs: [
      {
        q: 'Does the countdown keep running if I close the tab?',
        a: 'The target is in the page link. Open the link again and the countdown shows the correct time left.',
      },
      {
        q: 'How does the shareable link work?',
        a: 'It holds the target time, title and time zone. Everyone who opens it counts down to the same moment.',
      },
      {
        q: 'Will the alarm fire while the tab is in the background?',
        a: 'Usually yes, but some browsers slow down background tabs and can delay the sound by a few seconds. Keep the tab visible if the second matters.',
      },
      {
        q: 'Is it accurate over long periods?',
        a: 'Yes. Each tick is calculated from the clock of your device, so the countdown does not drift.',
      },
    ],
    related: ['days-until-christmas', 'date-difference-calculator', 'online-timer', 'stopwatch', 'alarm-clock', 'timezone-converter', 'time-duration-calculator', 'sleep-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'unix-timestamp-converter',
    title: 'Unix Timestamp Converter',
    h1: 'Unix timestamp converter: epoch to date and back',
    description:
      'Unix timestamp converter for epoch time to date and back. It detects seconds or milliseconds, shows ISO 8601 and RFC 2822, and has a batch mode.',
    keywords: [
      'epoch converter',
      'unix time',
      'timestamp to date',
      'date to timestamp',
      'epoch to human date',
      'milliseconds timestamp',
    ],
    category: 'datetime',
    icon: 'Clock',
    popular: true,
    faqs: [
      {
        q: 'How does it tell seconds from milliseconds?',
        a: 'By size. Up to about 10 digits is seconds, 13 digits milliseconds, 16 microseconds and 19 nanoseconds. You can also set the unit yourself.',
      },
      {
        q: 'What is the year 2038 problem?',
        a: 'A signed 32-bit counter of seconds overflows on 19 January 2038 at 03:14:07 UTC. This converter is not affected.',
      },
      {
        q: 'Are Unix timestamps timezone dependent?',
        a: 'No. A timestamp is always the seconds since 1970-01-01 00:00:00 UTC. Only the date you read depends on a time zone, which you can change here.',
      },
      {
        q: 'Can I convert a whole list at once?',
        a: 'Yes. Batch mode takes one timestamp per line, or values with commas, and gives a table to copy or download as CSV.',
      },
      {
        q: 'Do leap seconds affect the result?',
        a: 'No. Unix time ignores leap seconds: every day has 86,400 seconds.',
      },
    ],
    related: ['timezone-converter', 'date-difference-calculator', 'countdown-timer', 'cron-expression-parser', 'json-formatter'],
    updated: '2026-12-28',
  },
  {
    slug: 'timezone-converter',
    title: 'Time Zone Converter',
    h1: 'Time zone converter and meeting planner',
    description:
      'Time zone converter for one time across many zones at once. A color-coded hour strip shows when working hours overlap, with the DST offset for each date.',
    keywords: [
      'time zone converter',
      'world clock',
      'meeting planner',
      'time difference between cities',
      'utc converter',
      'est to cet',
    ],
    category: 'datetime',
    icon: 'Globe',
    faqs: [
      {
        q: 'Is daylight saving time handled?',
        a: 'Yes. Each zone uses its offset on the date you pick, including the weeks in spring and autumn when regions change their clocks on different dates.',
      },
      {
        q: 'How do I read the overlap strip?',
        a: 'Each row is a zone and each cell an hour of the day. Cells inside your working hours are highlighted. A column that is highlighted in every row suits everyone.',
      },
      {
        q: 'Which timezone list is used?',
        a: 'The IANA list in your browser, typically 400+ zones. It uses names such as Europe/Lisbon, because CST and other abbreviations mean more than one zone.',
      },
      {
        q: 'Can I share a planned meeting time?',
        a: 'Copy the summary. It lists the time in each zone, ready for an email or chat.',
      },
    ],
    related: ['unix-timestamp-converter', 'countdown-timer', 'world-clock', 'time-duration-calculator', 'date-difference-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'time-duration-calculator',
    title: 'Time Duration Calculator',
    h1: 'Time duration calculator: add and subtract hours and minutes',
    description:
      'Time duration calculator to add or subtract HH:MM:SS durations, total a timesheet in hours and decimal hours, and convert between time units.',
    keywords: [
      'hours calculator',
      'add time',
      'timesheet calculator',
      'hours and minutes calculator',
      'time addition',
      'decimal hours',
    ],
    category: 'datetime',
    icon: 'Hourglass',
    faqs: [
      {
        q: 'What input formats are accepted?',
        a: 'HH:MM, HH:MM:SS, plain minutes, and forms such as "1h 30m" or "90m". A line in the timesheet can also be a clock range such as "09:15-17:45".',
      },
      {
        q: 'What are decimal hours?',
        a: 'Minutes as a fraction of an hour: 7:30 is 7.5. Payroll systems and invoices normally use them. Each total is shown in both forms.',
      },
      {
        q: 'Can a result be negative?',
        a: 'Yes. If you subtract a longer duration, the total has a minus sign.',
      },
      {
        q: 'Does it handle durations longer than 24 hours?',
        a: 'Yes. A weekly total of 47:30 shows as 47:30.',
      },
    ],
    related: ['date-difference-calculator', 'timezone-converter', 'countdown-timer', 'business-days-calculator', 'sleep-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'week-number-calculator',
    title: 'Week Number Calculator',
    h1: 'Week number calculator: ISO 8601 week of the year',
    description:
      'Find the ISO 8601 week number for any date, look up the exact date range of a week number, and see the current week with the full year calendar.',
    keywords: [
      'iso week number',
      'what week is it',
      'week of the year',
      'week number to date',
      'calendar week',
      'kw calculator',
    ],
    category: 'datetime',
    icon: 'CalendarSearch',
    faqs: [
      {
        q: 'What makes a week "ISO week 1"?',
        a: 'The week with the first Thursday of January, which is also the week with 4 January. Weeks run Monday to Sunday.',
      },
      {
        q: 'Why do some years have 53 weeks?',
        a: 'A year has 53 ISO weeks when 1 January is a Thursday, or a Wednesday in a leap year. All other years have 52.',
      },
      {
        q: 'Why can early January belong to the previous year?',
        a: 'A week belongs to the year of its Thursday. 1 January 2027 is a Friday, so it is in week 53 of 2026. The tool shows this ISO year next to the calendar year.',
      },
      {
        q: 'How does this differ from the US week numbering?',
        a: 'The common US system starts weeks on Sunday, and week 1 is the week with 1 January, so its number is often one different. The tool shows both.',
      },
    ],
    related: ['date-difference-calculator', 'business-days-calculator', 'date-calculator', 'age-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'sleep-calculator',
    title: 'Sleep Calculator',
    h1: 'Sleep calculator: best bedtimes and wake-up times',
    description:
      'Sleep calculator for bedtimes and wake-up times that match 90-minute sleep cycles, plus the time you take to fall asleep. Works in both directions.',
    keywords: [
      'bedtime calculator',
      'sleep cycle calculator',
      'when should i go to sleep',
      'wake up time calculator',
      '90 minute sleep cycles',
    ],
    category: 'datetime',
    icon: 'Moon',
    faqs: [
      {
        q: 'Why 90 minutes?',
        a: 'An adult sleep cycle (light, deep, then REM sleep) takes about 90 minutes on average. You tend to feel less groggy when you wake at the end of one.',
      },
      {
        q: 'How accurate is the 90-minute figure?',
        a: 'It is an average. Real cycles take about 70 to 120 minutes. Set the cycle length to what works for you.',
      },
      {
        q: 'How long should it take to fall asleep?',
        a: 'Ten to twenty minutes is typical for a healthy adult. The default is 15. If you fall asleep in under five minutes most nights, you probably sleep too little.',
      },
      {
        q: 'How many cycles should I aim for?',
        a: 'Five or six (7.5 to 9 hours), the sleep most adults need. Four cycles (6 hours) is only for an occasional short night.',
      },
    ],
    related: ['countdown-timer', 'time-duration-calculator', 'age-calculator', 'timezone-converter'],
    updated: '2026-12-28',
  },
  {
    slug: 'days-until-christmas',
    title: 'Days Until Christmas',
    h1: 'Days until Christmas and every other holiday',
    description:
      'Days until Christmas: a live countdown with days remaining, the weekday the date falls on, and every other major holiday still ahead this year.',
    keywords: [
      'how many days until christmas',
      'christmas countdown',
      'days until halloween',
      'days until thanksgiving',
      'holiday countdown',
      'when is easter',
    ],
    category: 'datetime',
    icon: 'Gift',
    faqs: [
      {
        q: 'How is Easter calculated?',
        a: 'With the Meeus/Jones/Butcher algorithm for the Gregorian calendar. Easter Sunday is the first Sunday after the first church full moon on or after 21 March.',
      },
      {
        q: 'When are Thanksgiving and Black Friday?',
        a: 'US Thanksgiving is the fourth Thursday of November, from the 22nd to the 28th. Black Friday is the day after, and Cyber Monday the Monday after that.',
      },
      {
        q: 'Does the countdown depend on my timezone?',
        a: 'Yes. It counts calendar days from today in your time zone, which you can change.',
      },
      {
        q: 'Will the page still be right next year?',
        a: 'Yes. Each holiday moves to next year the day after it passes.',
      },
    ],
    related: ['countdown-timer', 'date-difference-calculator', 'business-days-calculator', 'age-calculator'],
    updated: '2026-12-28',
  },
]
