import type { Tool } from './types'

/**
 * Round-2 batch `units-life`: exact-ratio pair converters, kitchen measures,
 * sizing charts and cycle dates.
 *
 * Every entry here is one URL. Sibling pages share a component but never share
 * copy — description, FAQs and on-page explainer are written per slug.
 */

const UPDATED = '2026-11-01'

export const tools: Tool[] = [
  /* ================= length: metric ↔ inch ================= */
  {
    slug: 'cm-to-inches',
    title: 'CM to Inches',
    h1: 'Convert centimeters to inches',
    description:
      'Convert cm to inches with the exact factor of 2.54. Shows decimal inches, fractions to 1/16, feet and inches, and converts a pasted column.',
    keywords: ['centimeters to inches', 'cm to in', 'cm in inches', 'convert cm to inches'],
    category: 'units',
    icon: 'Ruler',
    popular: true,
    faqs: [
      {
        q: 'How many inches is 1 cm?',
        a: 'One centimeter is 0.3937007874 inches. Ten centimeters is 3.937 in, and 100 cm is 39.37 in.',
      },
      {
        q: 'Why does the answer show a fraction as well as a decimal?',
        a: 'Tape measures show fractions. The answer is rounded to the nearest sixteenth, the smallest mark on most imperial tapes.',
      },
      {
        q: 'Is 2.54 an approximation?',
        a: 'No. Since 1959 the inch is exactly 25.4 mm by international agreement.',
      },
      {
        q: 'Can I convert a whole spreadsheet column?',
        a: 'Yes. Paste the column into the Batch tab. Blank lines and values that the tool cannot read stay blank, so the result pastes back into the same rows.',
      },
    ],
    related: ['inches-to-cm', 'mm-to-inches', 'meters-to-feet', 'feet-to-meters', 'length-converter'],
    updated: UPDATED,
  },
  {
    slug: 'inches-to-cm',
    title: 'Inches to CM',
    h1: 'Convert inches to centimeters',
    description:
      'Convert inches to cm with the exact factor of 2.54. Accepts 5 1/2, 5½ and 5\'6", shows mm and meters too, and converts a pasted column.',
    keywords: ['in to cm', 'inches to centimeters', 'convert inches to cm', 'inch cm'],
    category: 'units',
    icon: 'Ruler',
    faqs: [
      {
        q: 'How do I enter a fractional inch?',
        a: 'Type 5 1/2, 5½, 11/16 or 0.6875. Feet and inches also work, such as 5\'6" or 5 ft 6 in.',
      },
      {
        q: 'What is 1 inch in cm?',
        a: 'Exactly 2.54 cm, by definition. 12 inches are exactly 30.48 cm.',
      },
      {
        q: 'Should I use cm or mm for a workshop drawing?',
        a: 'Usually millimeters, because engineering drawings avoid decimal points. The tool shows both.',
      },
      {
        q: 'How precise is the result?',
        a: 'The ratio is exact, and you can show up to eight decimal places.',
      },
    ],
    related: ['cm-to-inches', 'inches-to-mm', 'feet-to-meters', 'yards-to-meters', 'length-converter'],
    updated: UPDATED,
  },
  {
    slug: 'mm-to-inches',
    title: 'MM to Inches',
    h1: 'Convert millimeters to inches',
    description:
      'Convert mm to inches as a decimal and as the nearest 1/64, 1/32 and 1/16 fraction, with a printable millimeter-to-fraction chart.',
    keywords: ['millimeters to inches', 'mm to in', 'mm to fraction', 'mm inch chart'],
    category: 'units',
    icon: 'Ruler',
    faqs: [
      {
        q: 'What is 1 mm in inches?',
        a: '0.0393700787 inches, which is about 2.5 sixty-fourths (1/64 in is 0.396875 mm).',
      },
      {
        q: 'Why show three different fractions?',
        a: "A machinist works to 1/64 in, sheet goods and joinery need about 1/32 in, and a builder's tape shows 1/16 in. Use the one your tools can measure.",
      },
      {
        q: 'Which metric drill size matches a 1/4 inch bit?',
        a: '1/4 in is exactly 6.35 mm. A 6.5 mm bit is the usual substitute, and a 6 mm bit is slightly too small.',
      },
      {
        q: 'Is a millimeter the same as a "mil"?',
        a: 'No. A mil is one thousandth of an inch (0.0254 mm). A millimeter is about 39.4 mils.',
      },
    ],
    related: ['inches-to-mm', 'cm-to-inches', 'inches-to-cm', 'meters-to-feet', 'length-converter'],
    updated: UPDATED,
  },
  {
    slug: 'inches-to-mm',
    title: 'Inches to MM',
    h1: 'Convert inches to millimeters',
    description:
      'Convert inches to mm exactly from fractions or decimals such as 3/8, 1 1/4 and 0.375, with a sixteenths-to-mm reference table.',
    keywords: ['in to mm', 'inch to millimeter', 'fraction to mm', 'convert inches to mm'],
    category: 'units',
    icon: 'Ruler',
    faqs: [
      {
        q: 'What is 1 inch in mm?',
        a: 'Exactly 25.4 mm. Multiply inches by 25.4.',
      },
      {
        q: 'Can I type 3/8 or 1 1/4?',
        a: 'Yes. The tool reads fractions, mixed numbers and characters such as ¼, and also decimals such as 0.375.',
      },
      {
        q: 'Is a 1/2 inch pipe 12.7 mm wide?',
        a: 'No. Nominal pipe sizes are names, not dimensions. Convert the outside diameter that you measure.',
      },
      {
        q: 'Why are my two converted numbers 0.1 mm apart?',
        a: 'Usually one of them was rounded earlier. Show more decimal places here to find where the difference started.',
      },
    ],
    related: ['mm-to-inches', 'inches-to-cm', 'cm-to-inches', 'feet-to-meters', 'length-converter'],
    updated: UPDATED,
  },

  /* ================= length: metre ↔ foot ================= */
  {
    slug: 'meters-to-feet',
    title: 'Meters to Feet',
    h1: 'Convert meters to feet and inches',
    description:
      'Convert meters to feet with a feet-and-inches answer: 1.75 m is 5 ft 8.9 in. Also shows decimal feet and a height reference table.',
    keywords: ['m to ft', 'metres to feet', 'meters to feet and inches', 'height in feet'],
    category: 'units',
    icon: 'Ruler',
    faqs: [
      {
        q: 'What is 1.75 m in feet and inches?',
        a: '5 ft 8.9 in. In decimal feet it is 5.7415 ft.',
      },
      {
        q: 'How many feet is a meter?',
        a: '3.280839895 feet, because a foot is exactly 0.3048 m. Three meters is 9.84 ft.',
      },
      {
        q: 'Why is my height 5 ft 9 in on one site and 5 ft 8.9 in here?',
        a: '1.75 m is 68.898 inches, and some sites round to the nearest whole inch. Set the precision to whole inches to get the same answer.',
      },
      {
        q: 'Is a US survey foot different?',
        a: 'Yes, by about 2 parts per million: it is 1200/3937 m. The US retired it at the end of 2022, but old land records still use it.',
      },
    ],
    related: ['feet-to-meters', 'yards-to-meters', 'cm-to-inches', 'inches-to-cm', 'length-converter'],
    updated: UPDATED,
  },
  {
    slug: 'feet-to-meters',
    title: 'Feet to Meters',
    h1: 'Convert feet to meters',
    description:
      'Convert feet to meters from entries such as 5\'10", 5 ft 10 in or 5.833, and get the result in meters, centimeters and millimeters.',
    keywords: ['ft to m', 'feet to metres', 'feet and inches to meters', 'convert feet to m'],
    category: 'units',
    icon: 'Ruler',
    faqs: [
      {
        q: 'How many meters is 6 feet?',
        a: '1.8288 m exactly, because a foot is exactly 0.3048 m. Six foot two is 1.8796 m.',
      },
      {
        q: 'Can I type feet and inches together?',
        a: 'Yes. The tool reads 5\'10", 5 ft 10 in and 5ft10, and shows how it read your entry.',
      },
      {
        q: 'Which figure do visa and passport forms want?',
        a: 'Usually whole centimeters, which the tool shows next to the meters. Round only the final result.',
      },
      {
        q: 'What about square feet to square meters?',
        a: 'Divide square feet by 10.7639 to get square meters. This page converts lengths only.',
      },
    ],
    related: ['meters-to-feet', 'yards-to-meters', 'inches-to-cm', 'cm-to-inches', 'length-converter'],
    updated: UPDATED,
  },
  {
    slug: 'yards-to-meters',
    title: 'Yards to Meters',
    h1: 'Convert yards to meters',
    description:
      'Convert yards to meters for fabric, turf and sports fields with the exact 0.9144 factor. Also shows feet, inches and centimeters.',
    keywords: ['yd to m', 'yards to metres', 'fabric yards to meters', 'convert yards'],
    category: 'units',
    icon: 'Ruler',
    faqs: [
      {
        q: 'How many meters are in a yard?',
        a: 'Exactly 0.9144 m, by definition since 1959.',
      },
      {
        q: 'Is a yard nearly a meter?',
        a: 'A meter is about 3.4 inches longer than a yard, so 5 meters of fabric is 43 cm more than 5 yards.',
      },
      {
        q: 'How long is a 100 yard football field in meters?',
        a: '91.44 m between the goal lines. With both end zones it is 109.73 m.',
      },
      {
        q: 'How many cubic meters are in a cubic yard?',
        a: '0.764555 m³. This page converts lengths only.',
      },
    ],
    related: ['meters-to-feet', 'feet-to-meters', 'miles-to-km', 'cm-to-inches', 'length-converter'],
    updated: UPDATED,
  },

  /* ================= length: road distance ================= */
  {
    slug: 'miles-to-km',
    title: 'Miles to KM',
    h1: 'Convert miles to kilometers',
    description:
      'Convert miles to km with the exact factor of 1.609344. Includes a table of race distances and shows meters, yards and feet for each result.',
    keywords: ['mi to km', 'miles to kilometers', 'convert miles', 'marathon in km'],
    category: 'units',
    icon: 'Route',
    faqs: [
      {
        q: 'How many kilometers is a mile?',
        a: 'Exactly 1.609344 km. A mile is 5,280 feet, and a foot is exactly 0.3048 m.',
      },
      {
        q: 'How long is a marathon in kilometers?',
        a: '42.195 km, the official distance since 1921. The common figure of 26.2 miles is rounded.',
      },
      {
        q: 'Does this work for mph to km/h?',
        a: 'Yes, the factor is the same: 60 mph is 96.56 km/h and 70 mph is 112.65 km/h.',
      },
      {
        q: 'Are nautical miles different?',
        a: 'Yes. A nautical mile is exactly 1.852 km, about 15% longer. This page uses the land (statute) mile.',
      },
    ],
    related: ['km-to-miles', 'meters-to-feet', 'yards-to-meters', 'feet-to-meters', 'length-converter'],
    updated: UPDATED,
  },
  {
    slug: 'km-to-miles',
    title: 'KM to Miles',
    h1: 'Convert kilometers to miles',
    description:
      'Convert km to miles with the exact factor. Includes a table of race distances from 5 km to the marathon, and shows meters, feet and yards.',
    keywords: ['km to mi', 'kilometers to miles', 'convert km', '5k in miles'],
    category: 'units',
    icon: 'Route',
    faqs: [
      {
        q: 'How many miles is 5 km?',
        a: '3.10686 miles, usually written as 3.1. A 10K is 6.21 miles and a half marathon (21.0975 km) is 13.109 miles.',
      },
      {
        q: 'Can I multiply km by 0.6?',
        a: 'For a rough figure, yes. The result is about 3.4% low, which is almost a mile over a marathon.',
      },
      {
        q: 'How do I convert a pace?',
        a: 'Multiply minutes per kilometer by 1.609344 to get minutes per mile. A 5:00/km pace is 8:03/mile.',
      },
      {
        q: 'Why does my car show a higher speed?',
        a: 'Speedometers may show too much but not too little, so the reading is typically 1–3% above the true speed. The conversion here is exact.',
      },
    ],
    related: ['miles-to-km', 'meters-to-feet', 'yards-to-meters', 'cm-to-inches', 'length-converter'],
    updated: UPDATED,
  },

  /* ================= mass ================= */
  {
    slug: 'kg-to-lbs',
    title: 'KG to LBS',
    h1: 'Convert kilograms to pounds',
    description:
      'Convert kg to lbs with the exact definition of the pound. Also shows stone and pounds, pounds and ounces, and converts a pasted column.',
    keywords: ['kilograms to pounds', 'kg to lb', 'kg in pounds', 'convert kg'],
    category: 'units',
    icon: 'Scale',
    popular: true,
    faqs: [
      {
        q: 'How many pounds is 1 kg?',
        a: '2.20462262 lb. One pound is exactly 0.45359237 kg.',
      },
      {
        q: 'Why does the page also show stone?',
        a: 'People in the UK and Ireland give body weight in stone and pounds. 70 kg is 154.32 lb, which is 11 st 0.3 lb.',
      },
      {
        q: 'Is a pound of mass the same as a pound of force?',
        a: 'No. This converter is for mass. Pound-force is the weight of one pound in standard gravity, 4.448 newtons.',
      },
      {
        q: 'Can I convert a list of weights at once?',
        a: 'Yes. Paste a column into the Batch tab. Blank lines stay blank, so the result pastes back into a spreadsheet.',
      },
    ],
    related: ['lbs-to-kg', 'kg-to-stone', 'stone-to-pounds', 'kg-to-pounds-and-ounces', 'weight-converter'],
    updated: UPDATED,
  },
  {
    slug: 'lbs-to-kg',
    title: 'LBS to KG',
    h1: 'Convert pounds to kilograms',
    description:
      'Convert lbs to kg with the exact factor of 0.45359237. Accepts stone and pounds such as 11 st 4 lb, and converts a pasted column.',
    keywords: ['pounds to kilograms', 'lb to kg', 'lbs in kg', 'convert pounds'],
    category: 'units',
    icon: 'Scale',
    faqs: [
      {
        q: 'How many kg is 1 lb?',
        a: 'Exactly 0.45359237 kg, by an international agreement of 1959.',
      },
      {
        q: 'Can I enter stone and pounds?',
        a: 'Yes. The tool reads 11 st 4 lb as 158 lb and shows how it read your entry.',
      },
      {
        q: 'What are gym plates in kg?',
        a: '45 lb is 20.41 kg, and 25 lb is 11.34 kg. Metric plates are close but not equal, so do not mix them on one bar.',
      },
      {
        q: 'Is a 23 kg bag limit the same as 50 lb?',
        a: 'Not quite. 23 kg is 50.7 lb, so the metric limit is slightly higher.',
      },
    ],
    related: ['kg-to-lbs', 'kg-to-stone', 'grams-to-ounces', 'ounces-to-grams', 'weight-converter'],
    updated: UPDATED,
  },
  {
    slug: 'kg-to-stone',
    title: 'KG to Stone',
    h1: 'Convert kilograms to stone and pounds',
    description:
      'Convert kg to stone with a stone-and-pounds answer: 75 kg is 11 st 11.3 lb. Also shows decimal stone and the total in pounds for forms.',
    keywords: ['kg to st', 'kilos to stone', 'kg in stone and pounds', 'weight in stone'],
    category: 'units',
    icon: 'Scale',
    faqs: [
      {
        q: 'How many kg are in a stone?',
        a: '6.35029318 kg. A stone is 14 pounds, and a pound is exactly 0.45359237 kg.',
      },
      {
        q: 'Why is 11.8 stone not "11 stone 8"?',
        a: 'The decimal is a fraction of a stone. 0.8 of 14 pounds is 11.2 pounds, so 11.8 st is 11 st 11.2 lb.',
      },
      {
        q: 'Which countries still use stone?',
        a: 'The UK and Ireland, for body weight. Medical records there use kilograms.',
      },
    ],
    related: ['stone-to-pounds', 'kg-to-lbs', 'lbs-to-kg', 'kg-to-pounds-and-ounces', 'weight-converter'],
    updated: UPDATED,
  },
  {
    slug: 'stone-to-pounds',
    title: 'Stone to Pounds',
    h1: 'Convert stone to pounds',
    description:
      'Convert stone to pounds and kilograms. Type 11 st 4 lb, 11.5 or 11 and the tool reads each form. A stone is exactly 14 pounds.',
    keywords: ['st to lb', 'stone to lbs', 'stone in pounds', 'stone to kg'],
    category: 'units',
    icon: 'Scale',
    faqs: [
      {
        q: 'How many pounds are in a stone?',
        a: 'Exactly 14.',
      },
      {
        q: 'How do I write 11 stone 4 pounds as a decimal?',
        a: '11 st 4 lb is 158 lb, which is 11.2857 st. It is not 11.4, because the decimal is a fraction of fourteen pounds.',
      },
      {
        q: 'What is 11 stone in kilograms?',
        a: '69.85 kg. 11 st 4 lb is 71.67 kg.',
      },
      {
        q: 'Is stone used in the US?',
        a: 'No. For a US form, convert the weight to pounds.',
      },
    ],
    related: ['kg-to-stone', 'lbs-to-kg', 'kg-to-lbs', 'grams-to-ounces', 'weight-converter'],
    updated: UPDATED,
  },
  {
    slug: 'grams-to-ounces',
    title: 'Grams to Ounces',
    h1: 'Convert grams to ounces',
    description:
      'Convert grams to ounces (avoirdupois), with a pounds-and-ounces result for postage and a reference table of common kitchen weights.',
    keywords: ['g to oz', 'grams to ounces', 'grams in oz', 'convert grams'],
    category: 'units',
    icon: 'Scale',
    faqs: [
      {
        q: 'How many grams are in an ounce?',
        a: '28.349523125 g exactly, for the ounce used for food and mail. The troy ounce for precious metals is 31.1034768 g.',
      },
      {
        q: 'Is a fluid ounce the same as an ounce?',
        a: 'No. A fluid ounce is a volume, 29.57 mL in the US. This page converts weight only.',
      },
      {
        q: 'What is 100 g in ounces?',
        a: '3.5274 oz. 500 g is 17.64 oz, and 1 kg is 35.27 oz or 2 lb 3.3 oz.',
      },
      {
        q: 'Why does a postage calculator show a different weight?',
        a: 'Many postal tables round to whole ounces first. Weigh in grams and convert once, because a rounded ounce can be up to 28 g away.',
      },
    ],
    related: ['ounces-to-grams', 'kg-to-lbs', 'lbs-to-kg', 'grams-to-cups', 'weight-converter'],
    updated: UPDATED,
  },
  {
    slug: 'ounces-to-grams',
    title: 'Ounces to Grams',
    h1: 'Convert ounces to grams',
    description:
      'Convert ounces to grams from fractions such as 1/2, 3/4 and 1 1/2. Also shows kilograms, pounds, and your entry in pounds and ounces.',
    keywords: ['oz to g', 'ounces to grams', 'oz in grams', 'convert ounces'],
    category: 'units',
    icon: 'Scale',
    faqs: [
      {
        q: 'How many grams is 1 oz?',
        a: '28.349523125 g. 28.35 g is accurate enough for cooking. 28 g is 1.2% low.',
      },
      {
        q: 'What is 8 oz in grams?',
        a: '226.8 g, which is half a pound. 16 oz is 453.59 g.',
      },
      {
        q: 'How do I convert ounces of liquid?',
        a: 'A US fluid ounce is a volume of 29.5735 mL, so its weight depends on the liquid. The ounces to cups converter shows both readings.',
      },
      {
        q: 'Which ounce do gold prices use?',
        a: 'The troy ounce of 31.1034768 g, about 10% heavier than the ounce on this page.',
      },
    ],
    related: ['grams-to-ounces', 'oz-to-cups', 'lbs-to-kg', 'grams-to-cups', 'weight-converter'],
    updated: UPDATED,
  },
  {
    slug: 'kg-to-pounds-and-ounces',
    title: 'KG to Pounds and Ounces',
    h1: 'Convert kilograms to pounds and ounces',
    description:
      'Convert kg to pounds and ounces, the format for birth weights and parcels: 3.4 kg is 7 lb 7.9 oz. Also shows the total in ounces and grams.',
    keywords: ['kg to lb oz', 'baby weight converter', 'kg to pounds ounces', 'birth weight kg'],
    category: 'units',
    icon: 'Baby',
    faqs: [
      {
        q: 'What is 3.4 kg in pounds and ounces?',
        a: '7 lb 7.9 oz. In decimal pounds it is 7.4957 lb, and 0.4957 of a pound is 7.9 ounces.',
      },
      {
        q: 'What is the average birth weight in pounds and ounces?',
        a: 'About 3.3 to 3.5 kg in most high-income countries, or 7 lb 4.4 oz to 7 lb 11.5 oz.',
      },
      {
        q: 'What counts as a low birth weight?',
        a: 'The WHO threshold is 2.5 kg, which is 5 lb 8.2 oz. This tool is a unit converter and does not give medical advice. Ask a midwife or pediatrician about any concern with a baby\'s weight.',
      },
      {
        q: 'Can I convert pounds back to kilograms?',
        a: 'Yes. Type into the right-hand box, or press the swap button.',
      },
    ],
    related: ['kg-to-lbs', 'lbs-to-kg', 'grams-to-ounces', 'kg-to-stone', 'weight-converter'],
    updated: UPDATED,
  },

  /* ================= temperature ================= */
  {
    slug: 'celsius-to-fahrenheit',
    title: 'Celsius to Fahrenheit',
    h1: 'Convert Celsius to Fahrenheit',
    description:
      'Convert Celsius to Fahrenheit and see the formula with your number. Includes a slider, a Kelvin column and a table of common temperatures.',
    keywords: ['c to f', 'celsius fahrenheit', '°C to °F', 'convert celsius'],
    category: 'units',
    icon: 'Thermometer',
    popular: true,
    faqs: [
      {
        q: 'What is the Celsius to Fahrenheit formula?',
        a: '°F = (°C × 9/5) + 32. Multiply first, then add.',
      },
      {
        q: 'At what temperature do the two scales meet?',
        a: 'At −40. Minus 40 °C is minus 40 °F.',
      },
      {
        q: 'What is 20 °C in Fahrenheit?',
        a: '68 °F. 25 °C is 77 °F, 30 °C is 86 °F, and 37 °C, normal body temperature, is 98.6 °F.',
      },
      {
        q: 'How do I convert Celsius to Fahrenheit in my head?',
        a: 'Double it and add 30. That gives 70 for 20 °C (exact 68). It is close enough for weather and too rough for an oven.',
      },
    ],
    related: ['fahrenheit-to-celsius', 'celsius-to-kelvin', 'oven-temperature-converter', 'fever-temperature-converter', 'temperature-converter'],
    updated: UPDATED,
  },
  {
    slug: 'fahrenheit-to-celsius',
    title: 'Fahrenheit to Celsius',
    h1: 'Convert Fahrenheit to Celsius',
    description:
      'Convert Fahrenheit to Celsius and see each step of the formula. Includes a slider from weather to oven temperatures and the Kelvin value.',
    keywords: ['f to c', 'fahrenheit celsius', '°F to °C', 'convert fahrenheit'],
    category: 'units',
    icon: 'Thermometer',
    faqs: [
      {
        q: 'What is the Fahrenheit to Celsius formula?',
        a: '°C = (°F − 32) × 5/9. Subtract first, then multiply. The other order gives an answer about 14 degrees too low.',
      },
      {
        q: 'What is 98.6 °F in Celsius?',
        a: 'Exactly 37 °C.',
      },
      {
        q: 'What is a comfortable thermostat setting in Celsius?',
        a: '68 °F is 20 °C and 72 °F is 22.2 °C. 19–21 °C, common for living rooms in Europe, is 66–70 °F.',
      },
      {
        q: 'How cold is 0 °F?',
        a: '−17.8 °C.',
      },
    ],
    related: ['celsius-to-fahrenheit', 'celsius-to-kelvin', 'oven-temperature-converter', 'fever-temperature-converter', 'temperature-converter'],
    updated: UPDATED,
  },
  {
    slug: 'celsius-to-kelvin',
    title: 'Celsius to Kelvin',
    h1: 'Convert Celsius to Kelvin',
    description:
      'Convert Celsius to Kelvin with the exact offset of 273.15. Shows Fahrenheit too, with a slider from absolute zero to 1000 °C.',
    keywords: ['c to k', 'celsius kelvin', 'absolute temperature', 'convert to kelvin'],
    category: 'units',
    icon: 'ThermometerSnowflake',
    faqs: [
      {
        q: 'What is the Celsius to Kelvin formula?',
        a: 'K = °C + 273.15. A kelvin and a degree Celsius are the same size, so there is no multiplication.',
      },
      {
        q: 'Can I use 273 instead of 273.15?',
        a: 'In many school problems, yes. In thermodynamics keep the 0.15. The Celsius scale has its zero at exactly 273.15 K.',
      },
      {
        q: 'Do you write "degrees Kelvin"?',
        a: 'No. Write 300 K, with no degree sign, and say "three hundred kelvin".',
      },
      {
        q: 'What is absolute zero?',
        a: '0 K, which is −273.15 °C or −459.67 °F. It is the lowest possible temperature. Matter can come close to it but not reach it.',
      },
    ],
    related: ['celsius-to-fahrenheit', 'fahrenheit-to-celsius', 'temperature-converter', 'oven-temperature-converter'],
    updated: UPDATED,
  },
  {
    slug: 'fever-temperature-converter',
    title: 'Fever Temperature Converter',
    h1: 'Fever temperature converter (°C ↔ °F)',
    description:
      'Fever temperature converter for Celsius and Fahrenheit. Shows the band of a reading, from hypothermia to high fever, with the thresholds.',
    keywords: ['fever in celsius', 'fever chart', '38 c in f', 'temperature fever converter'],
    category: 'units',
    icon: 'ThermometerSun',
    faqs: [
      {
        q: 'What temperature counts as a fever?',
        a: '38.0 °C, which is 100.4 °F, is the threshold nearly every health service uses. 37.5 to 38 °C is usually called a raised or low-grade temperature.',
      },
      {
        q: 'Is 37 °C the normal temperature?',
        a: 'It is an average from 1868, and modern studies find a lower one. A healthy adult ranges roughly from 36.1 to 37.5 °C across the day, lowest in the early morning and highest in the late afternoon.',
      },
      {
        q: 'Does it matter where I measure?',
        a: 'Yes. Rectal and ear readings are about 0.3–0.6 °C higher than oral, and armpit readings about 0.3–0.6 °C lower. Thresholds are usually for oral or tympanic measurement.',
      },
      {
        q: 'Should I use this to decide about medical care?',
        a: 'No. This is a unit converter with the common thresholds marked, and it does not diagnose. Any fever in an infant under three months, or any high fever with confusion, stiff neck, rash or breathing difficulty, needs urgent medical attention, whatever the number.',
      },
    ],
    related: ['celsius-to-fahrenheit', 'fahrenheit-to-celsius', 'celsius-to-kelvin', 'temperature-converter', 'bmi-calculator'],
    updated: UPDATED,
  },

  /* ================= kitchen ================= */
  {
    slug: 'grams-to-cups',
    title: 'Grams to Cups',
    h1: 'Convert grams to cups',
    description:
      'Convert grams to cups for over 100 ingredients, such as flour, sugar, butter, rice and cocoa. Choose the cup size and read the density notes.',
    keywords: ['g to cups', 'grams to cups flour', 'grams in a cup', 'baking conversion'],
    category: 'units',
    icon: 'CookingPot',
    faqs: [
      {
        q: 'How many grams are in a cup?',
        a: 'It depends on the ingredient. A US cup (236.6 mL) holds 237 g of water, 125 g of spooned flour, 200 g of granulated sugar or 85 g of cocoa powder.',
      },
      {
        q: 'Why do sites give different weights for a cup of flour?',
        a: 'It depends on how you fill the cup. Flour spooned in and leveled is about 125 g, and a cup dipped into the bag holds nearly 145 g. The ingredient list has both.',
      },
      {
        q: 'Which cup should I choose?',
        a: 'US customary (236.6 mL) for American recipes, metric (250 mL) for Australian and New Zealand ones, and imperial (284 mL) for old British books.',
      },
      {
        q: 'Is a kitchen scale better?',
        a: 'Yes, for solids. The weight of a cup depends on how you fill it.',
      },
    ],
    related: ['cups-to-grams', 'ml-to-cups', 'oz-to-cups', 'tablespoons-to-cups', 'recipe-scaler'],
    updated: UPDATED,
  },
  {
    slug: 'cups-to-grams',
    title: 'Cups to Grams',
    h1: 'Convert cups to grams',
    description:
      'Convert cups to grams by ingredient. Type fractions such as 1 1/2 or 3/4, choose from five cup sizes, and see ounces and a chart.',
    keywords: ['cups to g', 'cup to grams flour', 'cups of sugar in grams', 'us cup grams'],
    category: 'units',
    icon: 'CookingPot',
    faqs: [
      {
        q: 'How many grams is 1 cup of flour?',
        a: '125 g of all-purpose flour if you spoon it in and level it off. Scooped from the bag it is nearer 145 g. Bread flour is 130 g.',
      },
      {
        q: 'How many grams is 1 cup of sugar?',
        a: '200 g of granulated sugar, 213 g of packed brown sugar, 145 g of loose brown sugar, or 120 g of unsifted powdered sugar.',
      },
      {
        q: 'Can I type fractions?',
        a: 'Yes: 1 1/2, 3/4, 1½ and 0.75 all work.',
      },
      {
        q: 'Why does the answer change when I switch cup standard?',
        a: 'A cup has no international definition. The US cup is 236.6 mL, the US legal cup 240 mL, the Australian metric cup 250 mL and the old British cup 284 mL.',
      },
      {
        q: 'What if my ingredient is not listed?',
        a: 'Pick the ingredient with the most similar texture, or weigh one cup of yours and use that number.',
      },
    ],
    related: ['grams-to-cups', 'tablespoons-to-cups', 'ml-to-cups', 'sticks-of-butter-converter', 'recipe-scaler'],
    updated: UPDATED,
  },
  {
    slug: 'ml-to-cups',
    title: 'ML to Cups',
    h1: 'Convert milliliters to cups',
    description:
      'Convert ml to cups for US, US legal, metric and imperial cups at the same time, with fluid ounces, tablespoons and teaspoons.',
    keywords: ['ml to cups', 'milliliters to cups', '250 ml in cups', 'ml cup conversion'],
    category: 'units',
    icon: 'CupSoda',
    faqs: [
      {
        q: 'How many mL are in a cup?',
        a: '236.588 mL in a US cup, 240 mL in a US legal cup (nutrition labels), 250 mL in Australia and New Zealand, and 284.131 mL in an old British cup.',
      },
      {
        q: 'Is 250 mL a cup?',
        a: 'It is one metric cup, or about 1.06 US cups. A metric cup in a US recipe adds about 6%.',
      },
      {
        q: 'How many mL are in a US fluid ounce?',
        a: '29.5735 mL. The imperial fluid ounce is 28.4131 mL.',
      },
      {
        q: 'Do I need to pick an ingredient?',
        a: 'Only if you want the weight of that volume.',
      },
    ],
    related: ['cups-to-grams', 'grams-to-cups', 'oz-to-cups', 'tablespoons-to-cups', 'cooking-converter'],
    updated: UPDATED,
  },
  {
    slug: 'oz-to-cups',
    title: 'OZ to Cups',
    h1: 'Convert ounces to cups',
    description:
      'Convert oz to cups two ways: fluid ounces as a volume, and ounces as a weight for each ingredient. Recipes use "ounce" for both.',
    keywords: ['oz to cups', 'ounces to cups', 'fluid ounces to cups', '8 oz in cups'],
    category: 'units',
    icon: 'Beaker',
    faqs: [
      {
        q: 'How many ounces are in a cup?',
        a: '8 US fluid ounces. By weight it depends on the ingredient: a cup of flour is 4.4 oz, a cup of sugar 7.1 oz and a cup of water 8.3 oz.',
      },
      {
        q: 'How do I know whether my recipe means fluid or weight ounces?',
        a: 'In US recipes, liquids are usually in fluid ounces: "8 oz milk" means a cup. Solids are in weight ounces: "8 oz flour" means 227 g, which is nearly two cups.',
      },
      {
        q: 'Is 8 oz always a cup?',
        a: 'Only for US fluid ounces and a US cup. Eight imperial fluid ounces are 227 mL, which is 0.96 of a US cup.',
      },
      {
        q: 'How big is a cup on a coffee maker?',
        a: 'Often 5 fl oz. A twelve-cup carafe then holds 60 fl oz, or seven and a half 8 oz cups.',
      },
    ],
    related: ['ml-to-cups', 'cups-to-grams', 'grams-to-cups', 'ounces-to-grams', 'tablespoons-to-cups'],
    updated: UPDATED,
  },
  {
    slug: 'tablespoons-to-cups',
    title: 'Tablespoons to Cups',
    h1: 'Convert tablespoons to cups',
    description:
      'Convert tablespoons to cups for the US, the metric and the 20 mL Australian tablespoon, with teaspoons, milliliters and grams.',
    keywords: ['tbsp to cups', 'tablespoons in a cup', 'tbsp cup conversion', 'how many tbsp in a cup'],
    category: 'units',
    icon: 'Utensils',
    faqs: [
      {
        q: 'How many tablespoons are in a cup?',
        a: '16 US tablespoons make a US cup. For the same cup you need 15.8 metric tablespoons (15 mL) or 11.8 Australian ones (20 mL).',
      },
      {
        q: 'Is a tablespoon 15 mL or 14.79 mL?',
        a: 'The US tablespoon is 14.7868 mL, half a fluid ounce. The metric tablespoon used in Europe is 15 mL.',
      },
      {
        q: 'How many teaspoons are in a tablespoon?',
        a: 'Three. In Australia it is four, because the tablespoon there is 20 mL.',
      },
      {
        q: 'How do I measure 3/4 cup with spoons?',
        a: '12 US tablespoons. Half a cup is 8, a third is 5 tablespoons plus 1 teaspoon, and a quarter is 4.',
      },
    ],
    related: ['cups-to-grams', 'ml-to-cups', 'grams-to-cups', 'sticks-of-butter-converter', 'cooking-converter'],
    updated: UPDATED,
  },
  {
    slug: 'sticks-of-butter-converter',
    title: 'Sticks of Butter Converter',
    h1: 'Sticks of butter to grams, cups and tablespoons',
    description:
      'Convert sticks of butter to grams, ounces, cups and tablespoons. One US stick is a quarter pound: 113.4 g, half a cup or 8 tablespoons.',
    keywords: ['stick of butter in grams', 'butter conversion', 'half stick butter', 'butter cups grams'],
    category: 'units',
    icon: 'Croissant',
    faqs: [
      {
        q: 'How many grams is a stick of butter?',
        a: '113.4 g, a quarter of a pound. A pack of four sticks is one pound, or 453.6 g.',
      },
      {
        q: 'How many tablespoons are in a stick of butter?',
        a: 'Eight, and the wrapper has a mark for each. A stick is also half a US cup.',
      },
      {
        q: 'What do I use outside the US?',
        a: 'Convert the sticks to grams, then weigh the butter or cut a 200 g, 250 g or 500 g block with a ruler.',
      },
      {
        q: 'Are Elgin and Western sticks different?',
        a: 'Only in shape. "Elgin" sticks in the eastern US are long and thin, and "Western" sticks are short and wide. Both weigh 4 oz.',
      },
    ],
    related: ['cups-to-grams', 'grams-to-cups', 'tablespoons-to-cups', 'ounces-to-grams', 'recipe-scaler'],
    updated: UPDATED,
  },
  {
    slug: 'oven-temperature-converter',
    title: 'Oven Temperature Converter',
    h1: 'Oven temperature converter',
    description:
      'Convert oven temperatures between Celsius, Fahrenheit, gas mark and fan (convection), with a full chart and the terms in old cookbooks.',
    keywords: ['gas mark to celsius', 'fan oven conversion', '350f in celsius', 'oven temp chart'],
    category: 'units',
    icon: 'Flame',
    faqs: [
      {
        q: 'What is 350 °F in Celsius for a fan oven?',
        a: '160 °C. 350 °F is 177 °C, which recipes round to 180 °C, and a fan oven needs 20 °C less.',
      },
      {
        q: 'What is gas mark 4?',
        a: '180 °C conventional, 160 °C fan, or 350 °F. British recipes use it for most cakes and cookies.',
      },
      {
        q: 'Why do fan ovens need a lower temperature?',
        a: 'The moving air heats the food faster at the same temperature. The usual reduction is 20 °C.',
      },
      {
        q: 'Is there a formula for gas marks?',
        a: 'From mark 1 up, °F = 25 × (mark + 10). Mark 4 is 25 × 14 = 350 °F. Mark 1/2 is 250 °F and mark 1/4 is 225 °F.',
      },
      {
        q: 'Is my oven at the temperature it shows?',
        a: 'Often not. Home ovens can be 10–20 °C off their dial. Check yours with an oven thermometer.',
      },
    ],
    related: ['celsius-to-fahrenheit', 'fahrenheit-to-celsius', 'recipe-scaler', 'cups-to-grams', 'temperature-converter'],
    updated: UPDATED,
  },
  {
    slug: 'recipe-scaler',
    title: 'Recipe Scaler',
    h1: 'Recipe scaler: resize a whole ingredient list',
    description:
      'Recipe scaler: paste an ingredient list and scale every quantity to a new number of servings. Results are kitchen fractions, with optional grams.',
    keywords: ['recipe converter', 'halve a recipe', 'double a recipe', 'scale recipe servings'],
    category: 'units',
    icon: 'ChefHat',
    faqs: [
      {
        q: 'Does it handle fractions and ranges?',
        a: 'Yes. It reads 1 1/2, 1½, 3/4 and "2-3 tbsp", and writes the results as fractions that match measuring spoons.',
      },
      {
        q: 'What happens to lines with no quantity?',
        a: 'They do not change. Headings, notes and "salt to taste" stay as you typed them.',
      },
      {
        q: 'Should I scale everything linearly?',
        a: 'No. Use slightly less salt, baking powder, strong spice and alcohol than the scaled amount. Baking time depends on the depth of the food in the pan.',
      },
      {
        q: 'Can it convert cups to grams?',
        a: 'Yes. Turn on the metric option to add grams to each cup or spoon measure of a known ingredient, and milliliters to the others.',
      },
    ],
    related: ['cups-to-grams', 'grams-to-cups', 'oven-temperature-converter', 'tablespoons-to-cups', 'cooking-converter'],
    updated: UPDATED,
  },

  /* ================= sizes ================= */
  {
    slug: 'shoe-size-converter',
    title: 'Shoe Size Converter',
    h1: 'Shoe size converter (US, UK, EU, JP)',
    description:
      'Convert shoe sizes between US, UK, EU and Japanese systems for men, women and kids. Every size comes from the foot length in centimeters.',
    keywords: ['shoe size chart', 'us to uk shoe size', 'eu shoe size', 'foot length shoe size'],
    category: 'units',
    icon: 'Footprints',
    faqs: [
      {
        q: 'How do I measure my foot?',
        a: 'Stand on paper with your heel against a wall, at the end of the day. Mark the tip of your longest toe and measure from the wall to the mark. Do both feet and use the longer one.',
      },
      {
        q: 'Why do converters disagree with each other?',
        a: 'There is no international standard. US and UK sizes count in thirds of an inch from different starting points, and EU sizes count in 2/3 cm along the shoe form, not the foot.',
      },
      {
        q: 'What is Mondopoint?',
        a: 'An ISO system that uses the foot length in millimeters, for ski boots and military footwear. It matches a Japanese size in centimeters.',
      },
      {
        q: 'What do the width letters mean?',
        a: 'The width at the ball of the foot. D is standard for men and wide for women, and B is standard for women. The table on this page goes from 2A to 6E.',
      },
      {
        q: 'Will one size fit across brands?',
        a: 'No. Two brands can be a full size apart at the same label. Compare your foot length with the chart of the brand.',
      },
    ],
    related: ['clothing-size-converter', 'ring-size-converter', 'cm-to-inches', 'inches-to-cm', 'length-converter'],
    updated: UPDATED,
  },
  {
    slug: 'clothing-size-converter',
    title: 'Clothing Size Converter',
    h1: 'Clothing size converter (US, UK, EU, IT, FR, JP)',
    description:
      "Convert women's and men's clothing sizes and jeans waists between US, UK, EU, French, Italian and Japanese labels, from body measurements.",
    keywords: ['us to uk clothing size', 'eu size chart', 'women size conversion', 'jeans waist size'],
    category: 'units',
    icon: 'Shirt',
    faqs: [
      {
        q: 'How do I measure for a size chart?',
        a: 'Measure over light clothing with the tape level and not tight. Measure the bust or chest at the fullest point, the waist at the narrowest and the hips at the widest.',
      },
      {
        q: 'Why is a US 4 a UK 8?',
        a: 'UK numbers for women are four higher than US numbers. This is a convention, not a standard, so the converter starts from a body measurement.',
      },
      {
        q: 'How do Italian and French sizes relate?',
        a: "For women's clothing, Italian sizes are about six above the German number and French sizes about two. A German 38 is about a French 40 and an Italian 44.",
      },
      {
        q: 'Why do jeans in my "size" not fit?',
        a: 'The waist label is often smaller than the real waistband, and it varies by several centimeters between brands. Measure a pair that fits you.',
      },
      {
        q: 'Are these charts brand-specific?',
        a: 'No. They are industry averages. If a brand has its own chart, use that one.',
      },
    ],
    related: ['shoe-size-converter', 'ring-size-converter', 'cm-to-inches', 'inches-to-cm', 'kg-to-lbs'],
    updated: UPDATED,
  },
  {
    slug: 'ring-size-converter',
    title: 'Ring Size Converter',
    h1: 'Ring size converter and on-screen sizer',
    description:
      'Convert ring sizes between US, UK, EU/ISO and Japanese systems. Includes an on-screen sizer that you set with a bank card, and a printable one.',
    keywords: ['ring size chart', 'uk to us ring size', 'ring size mm', 'measure ring size'],
    category: 'units',
    icon: 'Gem',
    faqs: [
      {
        q: 'How do I measure a ring size at home?',
        a: 'Put a ring that fits over the on-screen circle, after you set the screen scale with a bank card. You can also print the sizer at 100% scale. String around the finger is much less reliable.',
      },
      {
        q: 'How does the screen calibration work?',
        a: 'A bank card is 85.60 mm wide. When the box on the screen matches your card, the page knows how many pixels make a millimeter and can draw the circle at true size.',
      },
      {
        q: 'What is the EU ring size?',
        a: 'The inside circumference of the band in millimeters (ISO 8653). A US 7 is 54.4 mm, so it is a European 54.',
      },
      {
        q: 'How do UK letters map to US numbers?',
        a: 'About two letters per US size: UK L 1/2 is US 6, UK N is close to US 6.75, and UK T 1/2 is US 10. The full table is on this page.',
      },
      {
        q: 'When should I size up?',
        a: 'When you are between sizes, or for a band over 6 mm wide, which fits tighter. Fingers swell in heat and late in the day, so do not measure when they are cold.',
      },
    ],
    related: ['shoe-size-converter', 'clothing-size-converter', 'mm-to-inches', 'cm-to-inches', 'length-converter'],
    updated: UPDATED,
  },

  /* ================= cycle dates ================= */
  {
    slug: 'ovulation-calculator',
    title: 'Ovulation Calculator',
    h1: 'Ovulation calculator and fertile window',
    description:
      'Ovulation calculator: find your ovulation date and six-day fertile window from the first day of your last period and your cycle length.',
    keywords: ['fertile window calculator', 'ovulation date', 'when do i ovulate', 'fertility calendar'],
    category: 'health',
    icon: 'CalendarHeart',
    popular: true,
    faqs: [
      {
        q: 'When do I ovulate?',
        a: 'About 14 days before your next period starts, which is not always 14 days after the last one began. The second half of the cycle varies less than the first, so the calculator counts back from the next period and asks for the length of your luteal phase.',
      },
      {
        q: 'How long is the fertile window?',
        a: 'Six days: the five days before ovulation and the day itself. Sperm can survive up to five days, and an egg about 24 hours. The chance of conception is highest in the two days before ovulation.',
      },
      {
        q: 'How accurate is a calendar prediction?',
        a: 'It is an estimate from an average, and cycle length varies from month to month for most people. LH test kits, basal body temperature and cervical mucus show what happens in your body. Use one of them with this calculator.',
      },
      {
        q: 'Can I use this to avoid pregnancy?',
        a: 'No. Calendar-only methods are among the least reliable forms of contraception, with typical-use failure rates around 12–24% per year.',
      },
      {
        q: 'Are my dates saved?',
        a: 'Only if you turn saving on. The dates then stay in this browser, and the delete button removes them.',
      },
    ],
    related: ['period-calculator', 'conception-date-calculator', 'pregnancy-due-date-calculator', 'bmi-calculator', 'water-intake-calculator'],
    updated: UPDATED,
  },
  {
    slug: 'period-calculator',
    title: 'Period Calculator',
    h1: 'Period calculator: your next six cycles',
    description:
      'Period calculator: predict your next six periods and premenstrual weeks from one date and your cycle length, with a printable calendar.',
    keywords: ['menstrual cycle calculator', 'next period date', 'pms calendar', 'period tracker offline'],
    category: 'health',
    icon: 'CalendarDays',
    faqs: [
      {
        q: 'How is the next period date worked out?',
        a: 'It adds your average cycle length to the first day of your last period, then repeats. A cycle runs from the first day of one period to the day before the next.',
      },
      {
        q: 'What counts as a normal cycle length?',
        a: '21 to 35 days in adults, and up to 45 days in the first few years after the first period. A change of a few days is normal. Tell a clinician about a sudden change that stays.',
      },
      {
        q: 'When does PMS usually start?',
        a: 'Most often in the week before bleeding starts, which the calendar marks. Symptoms usually ease within a day or two after the period begins.',
      },
      {
        q: 'Why does this show a fertile window on a period calculator?',
        a: 'The same two inputs give the fertile window. If you are trying to conceive, use the ovulation calculator.',
      },
      {
        q: 'Are my dates saved?',
        a: 'Only if you turn saving on, and only in this browser. The delete button removes them.',
      },
    ],
    related: ['ovulation-calculator', 'conception-date-calculator', 'pregnancy-due-date-calculator', 'bmi-calculator', 'water-intake-calculator'],
    updated: UPDATED,
  },
  {
    slug: 'conception-date-calculator',
    title: 'Conception Date Calculator',
    h1: 'Conception date calculator',
    description:
      'Conception date calculator: count back 266 days from a due date to the estimated conception date and six-day window, or forward from your last period.',
    keywords: ['when did i conceive', 'conception date from due date', 'date of conception', 'estimated conception'],
    category: 'health',
    icon: 'Baby',
    faqs: [
      {
        q: 'How is the conception date calculated from a due date?',
        a: 'It subtracts 266 days. The due date is 280 days after the first day of the last period, and conception happens at ovulation, about 14 days after that day.',
      },
      {
        q: 'Is the conception date the same as the day of intercourse?',
        a: 'Not always. Sperm survive up to five days, so conception can be days after intercourse. This is why the tool gives a six-day window.',
      },
      {
        q: 'How accurate is a due date from a dating scan?',
        a: 'An ultrasound in the first trimester is accurate to about ±5 days and is the standard way to set a due date. A date from a scan is more reliable than one from a remembered period.',
      },
      {
        q: 'Can this establish paternity or an exact date?',
        a: 'No. The window is six days wide, ovulation varies, and due dates are estimates. The result is not evidence.',
      },
      {
        q: 'Are my dates saved?',
        a: 'Only if you turn saving on, and only in this browser. One click deletes them.',
      },
    ],
    related: ['ovulation-calculator', 'period-calculator', 'pregnancy-due-date-calculator', 'bmi-calculator'],
    updated: UPDATED,
  },
]
