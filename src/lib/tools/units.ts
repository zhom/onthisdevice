import type { Tool } from './types'

export const tools: Tool[] = [
  {
    slug: 'length-converter',
    title: 'Length Converter',
    h1: 'Length and distance converter',
    description:
      'Length converter for cm to inches, meters to feet, km to miles and 13 other units. Each result uses an exact factor and shows the formula.',
    keywords: [
      'cm to inches',
      'meters to feet',
      'km to miles',
      'distance converter',
      'mm to inches',
      'feet to meters',
      'inches to cm',
      'yards to meters',
    ],
    category: 'units',
    icon: 'Ruler',
    popular: true,
    faqs: [
      {
        q: 'How many centimeters are in an inch?',
        a: 'Exactly 2.54, by an international definition of 1959.',
      },
      {
        q: 'How do I convert meters to feet in my head?',
        a: 'Multiply by 3 and add ten percent: 10 m becomes about 33 ft. The exact value is 32.81 ft.',
      },
      {
        q: 'Is a nautical mile the same as a mile?',
        a: 'No. A nautical mile is exactly 1,852 m, about 15% longer than a statute mile of 1,609.344 m.',
      },
      {
        q: 'Can I convert astronomical distances?',
        a: 'Yes. Light-years and astronomical units are in the list.',
      },
    ],
    related: ['area-converter', 'weight-converter', 'speed-converter', 'volume-converter'],
    updated: '2026-11-01',
  },
  {
    slug: 'weight-converter',
    title: 'Weight Converter',
    h1: 'Weight and mass converter',
    description:
      'Weight converter for kg to lbs, grams to ounces, stone to kilos and tonnes to tons, with exact factors, two-way fields and a reference table.',
    keywords: [
      'kg to lbs',
      'pounds to kg',
      'grams to ounces',
      'stone to kg',
      'mass converter',
      'oz to grams',
      'tonnes to tons',
      'lbs to stone',
    ],
    category: 'units',
    icon: 'Scale',
    popular: true,
    faqs: [
      {
        q: 'How many pounds are in a kilogram?',
        a: '2.2046226218 lb. One pound is exactly 0.45359237 kg.',
      },
      {
        q: 'What is the difference between a US ton, a UK ton and a metric ton?',
        a: 'A US (short) ton is 2,000 lb or 907.18 kg, a UK (long) ton is 2,240 lb or 1,016.05 kg, and a metric ton (tonne) is 1,000 kg.',
      },
      {
        q: 'How is a troy ounce different from a normal ounce?',
        a: 'A troy ounce is 31.103 g and is used for precious metals. The everyday (avoirdupois) ounce is 28.35 g.',
      },
      {
        q: 'Is weight the same as mass?',
        a: 'In physics, no: mass is the amount of matter, and weight is the force of gravity on it. Every unit here is a unit of mass.',
      },
    ],
    related: ['length-converter', 'cooking-converter', 'volume-converter', 'bmi-calculator'],
    updated: '2026-11-01',
  },
  {
    slug: 'temperature-converter',
    title: 'Temperature Converter',
    h1: 'Temperature converter',
    description:
      'Temperature converter for Celsius, Fahrenheit, Kelvin, Rankine and Réaumur, with the formula shown, an absolute-zero check and a lookup chart.',
    keywords: [
      'celsius to fahrenheit',
      'fahrenheit to celsius',
      'c to f',
      'kelvin converter',
      'f to c',
      'temperature conversion formula',
      'rankine',
      'oven temperature conversion',
    ],
    category: 'units',
    icon: 'Thermometer',
    popular: true,
    faqs: [
      {
        q: 'What is the formula for Celsius to Fahrenheit?',
        a: '°F = °C × 1.8 + 32. The reverse is °C = (°F − 32) × 5⁄9.',
      },
      {
        q: 'At what temperature are Celsius and Fahrenheit the same?',
        a: 'At −40°.',
      },
      {
        q: 'Why can I not enter a temperature below −273.15 °C?',
        a: 'That is absolute zero, and no lower temperature exists.',
      },
      {
        q: 'When do I need Kelvin?',
        a: 'For scientific work, gas laws and the color temperature of lamps. Kelvin is Celsius plus 273.15.',
      },
      {
        q: 'What is Réaumur?',
        a: 'An 18th-century scale where water freezes at 0 °Ré and boils at 80 °Ré. A few traditional cheese, syrup and candy recipes use it.',
      },
    ],
    related: ['cooking-converter', 'energy-converter', 'pressure-converter', 'length-converter'],
    updated: '2026-11-01',
  },
  {
    slug: 'volume-converter',
    title: 'Volume Converter',
    h1: 'Volume and capacity converter',
    description:
      'Volume converter for liters, milliliters, US and imperial gallons, quarts, pints, cups and fluid ounces, with US and UK units kept separate.',
    keywords: [
      'litres to gallons',
      'ml to oz',
      'gallons to litres',
      'cups to ml',
      'us gallon vs imperial gallon',
      'quarts to litres',
      'pints to ml',
      'cubic meters to litres',
    ],
    category: 'units',
    icon: 'FlaskConical',
    faqs: [
      {
        q: 'Is a US gallon the same as a UK gallon?',
        a: 'No. A US liquid gallon is 3.785 L and an imperial gallon is 4.546 L, about 20% larger.',
      },
      {
        q: 'How many milliliters are in a fluid ounce?',
        a: '29.5735 mL in the US and 28.4131 mL in the UK.',
      },
      {
        q: 'Is a cc the same as a milliliter?',
        a: 'Yes. One milliliter is one cubic centimeter, and one liter is one cubic decimeter.',
      },
      {
        q: 'Which cup should I use for recipes?',
        a: 'The US cup (236.6 mL) for American recipes and the metric cup (250 mL) for recipes from the UK, Australia and New Zealand. To get weights, use the cooking converter.',
      },
    ],
    related: ['cooking-converter', 'weight-converter', 'length-converter', 'area-converter', 'fuel-cost-calculator'],
    updated: '2026-11-01',
  },
  {
    slug: 'area-converter',
    title: 'Area Converter',
    h1: 'Area converter',
    description:
      'Area converter for square meters to square feet, acres to hectares and other area units. Land units such as the acre use exact defined factors.',
    keywords: [
      'square meters to square feet',
      'acres to hectares',
      'hectares to acres',
      'sq ft to sq m',
      'land area converter',
      'square miles to km2',
      'acre to sq ft',
    ],
    category: 'units',
    icon: 'LandPlot',
    faqs: [
      {
        q: 'How many square feet are in a square meter?',
        a: '10.7639 ft². The factor is the square of the length factor: 3.28084² = 10.7639.',
      },
      {
        q: 'How big is an acre?',
        a: 'Exactly 43,560 ft², or 4,046.8564224 m² (about 0.4047 hectares). It is a little more than half a soccer field.',
      },
      {
        q: 'What is a hectare?',
        a: 'A square 100 m on each side: 10,000 m², or 2.4711 acres.',
      },
      {
        q: 'How many acres are in a square mile?',
        a: '640.',
      },
    ],
    related: ['length-converter', 'volume-converter', 'angle-converter', 'triangle-calculator', 'weight-converter'],
    updated: '2026-11-01',
  },
  {
    slug: 'speed-converter',
    title: 'Speed Converter',
    h1: 'Speed converter',
    description:
      'Speed converter for km/h to mph, m/s to km/h, knots, feet per second and Mach, with exact factors and a printable two-way speed chart.',
    keywords: [
      'kmh to mph',
      'mph to kmh',
      'm/s to km/h',
      'knots to mph',
      'knots to km/h',
      'mach to mph',
      'speed conversion',
      'fps to mph',
    ],
    category: 'units',
    icon: 'Gauge',
    faqs: [
      {
        q: 'How do I convert km/h to mph in my head?',
        a: 'Halve it, then add a quarter of the half: 100 km/h is about 50 + 12.5 = 62.5 mph. The exact value is 62.14 mph.',
      },
      {
        q: 'What is a knot?',
        a: 'One nautical mile per hour, or exactly 1.852 km/h. Ships and aircraft use it.',
      },
      {
        q: 'Is Mach 1 a fixed speed?',
        a: 'No. It is the local speed of sound, which depends on the air temperature. This tool uses 340.29 m/s, the standard value at sea level. At cruise altitude it is nearer 295 m/s.',
      },
      {
        q: 'How do I convert m/s to km/h?',
        a: 'Multiply by 3.6. To go from km/h to m/s, divide by 3.6.',
      },
    ],
    related: ['length-converter', 'time-converter', 'fuel-economy-converter', 'pace-calculator', 'power-converter'],
    updated: '2026-11-01',
  },
  {
    slug: 'time-converter',
    title: 'Time Converter',
    h1: 'Time unit converter',
    description:
      'Time converter for seconds, minutes, hours, days, weeks, months, years and nanoseconds. A year is the Gregorian average of 365.2425 days.',
    keywords: [
      'minutes to hours',
      'seconds to minutes',
      'days to hours',
      'hours to days',
      'weeks to months',
      'milliseconds to seconds',
      'years to days',
      'time unit conversion',
    ],
    category: 'units',
    icon: 'Clock',
    faqs: [
      {
        q: 'How long is a month here?',
        a: '30.436875 days, one twelfth of an average Gregorian year. Calendar months have 28 to 31 days, so use the date difference calculator for exact dates.',
      },
      {
        q: 'Why is a year 365.2425 days and not 365?',
        a: 'Because of leap years. The Gregorian calendar has 97 of them in 400 years, so the average is 365.2425 days.',
      },
      {
        q: 'How many seconds are in a day?',
        a: '86,400.',
      },
      {
        q: 'Can I convert milliseconds and nanoseconds?',
        a: 'Yes, and microseconds too.',
      },
    ],
    related: ['speed-converter', 'data-storage-converter', 'age-calculator', 'time-duration-calculator'],
    updated: '2026-11-01',
  },
  {
    slug: 'data-storage-converter',
    title: 'Data Storage Converter',
    h1: 'Data storage converter (KB, MB, GB, TB)',
    description:
      'Data storage converter for bytes, KB, MB, GB, TB and PB, with a switch between 1000-based and 1024-based units, plus the IEC KiB, MiB and GiB.',
    keywords: [
      'mb to gb',
      'gb to tb',
      'kb to mb',
      'bytes to mb',
      '1024 vs 1000',
      'gib to gb',
      'why is my hard drive smaller',
      'bits to bytes',
    ],
    category: 'units',
    icon: 'HardDrive',
    faqs: [
      {
        q: 'Is a gigabyte 1,000 or 1,024 megabytes?',
        a: 'Both are in use. Drive makers, macOS and the SI standard count 1,000. Windows and RAM sizes count 1,024. A switch above changes every KB, MB, GB and TB row.',
      },
      {
        q: 'Why does my 1 TB drive show as 931 GB?',
        a: 'The drive has 1,000,000,000,000 bytes. Windows divides by 1,024 three times and gets 931.32, which it labels GB although the unit is GiB.',
      },
      {
        q: 'What are KiB, MiB and GiB?',
        a: 'Units that always count in steps of 1,024. A kibibyte is 1,024 bytes and a mebibyte is 1,048,576 bytes.',
      },
      {
        q: 'How do I convert Mbps to MB per second?',
        a: 'Divide by 8, because a byte has 8 bits. A 100 Mbps line moves at most 12.5 MB per second.',
      },
    ],
    related: ['number-base-converter', 'time-converter', 'compress-image', 'compress-pdf', 'base64-encoder-decoder'],
    updated: '2026-11-01',
  },
  {
    slug: 'pressure-converter',
    title: 'Pressure Converter',
    h1: 'Pressure converter',
    description:
      'Pressure converter for bar to psi, kPa, MPa, atmospheres, torr, mmHg and inHg. Use it for tire pressure, blood pressure and weather readings.',
    keywords: [
      'bar to psi',
      'psi to bar',
      'kpa to psi',
      'mmhg to kpa',
      'atm to psi',
      'tyre pressure converter',
      'inhg to hpa',
      'pascal converter',
    ],
    category: 'units',
    icon: 'CircleGauge',
    faqs: [
      {
        q: 'How many psi are in a bar?',
        a: '14.5038 psi. 2.2 bar is 32 psi, and 2.5 bar is 36 psi.',
      },
      {
        q: 'Is 1 bar the same as 1 atmosphere?',
        a: 'Almost. A bar is 100 kPa and a standard atmosphere is 101.325 kPa, 1.325% more.',
      },
      {
        q: 'Why is blood pressure measured in mmHg?',
        a: 'The first instruments measured it with a column of mercury. A reading of 120 meant that the column rose 120 mm.',
      },
      {
        q: 'What is the difference between torr and mmHg?',
        a: 'A torr is exactly 1⁄760 of an atmosphere, and a millimeter of mercury is 133.322387415 Pa. They differ by about one part in seven million.',
      },
    ],
    related: ['temperature-converter', 'energy-converter', 'power-converter', 'weight-converter'],
    updated: '2026-11-01',
  },
  {
    slug: 'energy-converter',
    title: 'Energy Converter',
    h1: 'Energy converter',
    description:
      'Energy converter for joules, kilojoules, calories, kcal, watt-hours, kWh, BTU, therms and electronvolts, with exact definitions and the formula.',
    keywords: [
      'kcal to kj',
      'kj to calories',
      'kwh to joules',
      'btu to kwh',
      'joules to calories',
      'therms to kwh',
      'energy conversion',
      'ev to joules',
    ],
    category: 'units',
    icon: 'Zap',
    faqs: [
      {
        q: 'How many kilojoules are in a kilocalorie?',
        a: 'Exactly 4.184 kJ. A 500-Calorie meal is 2,092 kJ.',
      },
      {
        q: 'Is a food Calorie the same as a calorie?',
        a: 'No. The Calorie on a food label is a kilocalorie, or 1,000 small calories. Pick kcal for food.',
      },
      {
        q: 'How much energy is a kilowatt-hour?',
        a: '3.6 million joules, or 3,412 BTU: one kilowatt used for one hour.',
      },
      {
        q: 'What is a therm?',
        a: '100,000 BTU, or about 29.3 kWh. US gas bills use therms measured at 59 °F, which are 99,976 of the IT BTU in this converter.',
      },
    ],
    related: ['power-converter', 'temperature-converter', 'pressure-converter', 'calorie-calculator'],
    updated: '2026-11-01',
  },
  {
    slug: 'power-converter',
    title: 'Power Converter',
    h1: 'Power converter',
    description:
      'Power converter for kW to hp, PS to hp, watts, megawatts, BTU/h and tons of refrigeration. The three horsepower definitions are separate units.',
    keywords: [
      'kw to hp',
      'hp to kw',
      'ps to hp',
      'watts to horsepower',
      'btu to kw',
      'metric horsepower',
      'brake horsepower converter',
      'mw to kw',
    ],
    category: 'units',
    icon: 'Plug',
    faqs: [
      {
        q: 'How many horsepower is a kilowatt?',
        a: '1.341 mechanical hp, or 1.3596 metric hp (PS). A 150 PS engine is 148 hp or 110 kW.',
      },
      {
        q: 'What is the difference between hp, PS and bhp?',
        a: 'Mechanical hp is 745.7 W, metric hp (PS, CV, pk) is 735.5 W, and electrical hp is 746 W. "bhp" is mechanical hp measured at the crankshaft.',
      },
      {
        q: 'How do I convert an air conditioner BTU rating to kW?',
        a: 'Divide BTU/h by 3,412. A 12,000 BTU/h unit is 3.52 kW of cooling, or one ton of refrigeration.',
      },
      {
        q: 'What is the difference between power and energy?',
        a: 'Power is a rate, and energy is an amount. A 2 kW heater that runs for three hours uses 6 kWh of energy.',
      },
    ],
    related: ['energy-converter', 'pressure-converter', 'speed-converter', 'temperature-converter', 'fuel-economy-converter'],
    updated: '2026-11-01',
  },
  {
    slug: 'cooking-converter',
    title: 'Cooking Converter',
    h1: 'Cooking measurement converter',
    description:
      'Cooking converter for cups to grams, tablespoons to milliliters and ounces to cups. It uses the density of each ingredient, such as flour or butter.',
    keywords: [
      'cups to grams',
      'grams to cups',
      'tablespoons to ml',
      'cups to ml',
      'oz to cups',
      'flour cup to grams',
      'butter sticks to grams',
      'baking conversion chart',
    ],
    category: 'units',
    icon: 'CookingPot',
    faqs: [
      {
        q: 'Why does a cup of flour weigh less than a cup of sugar?',
        a: 'They have different densities. A US cup holds 125 g of spooned flour, 200 g of granulated sugar or 340 g of honey.',
      },
      {
        q: 'How many grams is one cup of flour?',
        a: '125 g for all-purpose flour spooned into the cup and leveled off. Scooped from the bag, it can be 145 g.',
      },
      {
        q: 'Are US and metric cups the same?',
        a: 'No. A US cup is 236.6 mL, and the metric cup used in the UK, Australia and New Zealand is 250 mL. Both are in the list.',
      },
      {
        q: 'How much is a stick of butter?',
        a: 'A quarter pound: 113 g, half a cup, or 8 tablespoons. It is in the list as a unit.',
      },
      {
        q: 'Can I type fractions like ¾?',
        a: 'Yes. You can type 3/4, 1 1/2, ½ and ¼.',
      },
    ],
    related: ['volume-converter', 'weight-converter', 'temperature-converter', 'ratio-calculator'],
    updated: '2026-11-01',
  },
  {
    slug: 'fuel-economy-converter',
    title: 'Fuel Economy Converter',
    h1: 'Fuel economy converter',
    description:
      'Fuel economy converter for mpg to L/100km, US mpg to UK mpg and km/L. L/100km is the reciprocal of mpg, so the tool divides: 235.21 ÷ US mpg.',
    keywords: [
      'mpg to l/100km',
      'l/100km to mpg',
      'us mpg to uk mpg',
      'km/l to mpg',
      'fuel consumption converter',
      'imperial mpg',
      'miles per gallon converter',
    ],
    category: 'units',
    icon: 'Fuel',
    faqs: [
      {
        q: 'How do I convert mpg to L/100km?',
        a: 'Divide 235.21 by the US mpg. The two units run in opposite directions: mpg is distance per fuel, and L/100km is fuel per distance.',
      },
      {
        q: 'Why is UK mpg higher than US mpg for the same car?',
        a: 'The imperial gallon is 4.546 L and the US gallon is 3.785 L, so UK figures are about 20% higher.',
      },
      {
        q: 'What counts as good fuel economy?',
        a: 'Under 5 L/100km (47 US mpg) is very good, 6–8 L/100km is typical for a modern gasoline car, and over 12 L/100km (under 20 mpg) is high.',
      },
      {
        q: 'Does the kWh/100 km option work for electric cars?',
        a: 'It uses the EPA equivalence of about 8.9 kWh per liter of gasoline, so it compares energy use. For running costs, compare the prices of electricity and fuel.',
      },
    ],
    related: ['speed-converter', 'volume-converter', 'length-converter', 'fuel-cost-calculator'],
    updated: '2026-11-01',
  },
  {
    slug: 'angle-converter',
    title: 'Angle Converter',
    h1: 'Angle converter',
    description:
      'Angle converter for degrees to radians, gradians, arcminutes, arcseconds, turns, milliradians and NATO mils, with exact π-based factors.',
    keywords: [
      'degrees to radians',
      'radians to degrees',
      'gradians',
      'arcminutes to degrees',
      'arcseconds',
      'mrad to degrees',
      'angle conversion',
      'turns to degrees',
    ],
    category: 'units',
    icon: 'Triangle',
    faqs: [
      {
        q: 'How do I convert degrees to radians?',
        a: 'Multiply by π/180, or divide by 57.29577951. 360° is 2π radians, and a right angle is π/2.',
      },
      {
        q: 'What is a gradian?',
        a: 'A hundredth of a right angle, so 400 gon make a full turn. Surveyors in parts of Europe use it.',
      },
      {
        q: 'How small is an arcsecond?',
        a: 'One 3,600th of a degree. That is the angle of a €1 coin seen from about 5 km away.',
      },
      {
        q: 'What is the difference between a milliradian and a NATO mil?',
        a: 'A milliradian is 1/1000 of a radian (0.0573°). A NATO mil is 1/6,400 of a circle (0.05625°).',
      },
    ],
    related: ['length-converter', 'area-converter', 'triangle-calculator', 'time-converter'],
    updated: '2026-11-01',
  },
]
