import type { Tool } from './types'

export const tools: Tool[] = [
  {
    slug: 'bmi-calculator',
    title: 'BMI Calculator',
    h1: 'BMI calculator: body mass index in metric or imperial',
    description:
      'BMI calculator: work out your body mass index in kg/cm or lb/ft, and see your category and the healthy weight range for your height.',
    keywords: [
      'body mass index',
      'bmi chart',
      'healthy weight range',
      'bmi metric',
      'bmi imperial',
      'am i overweight',
    ],
    category: 'health',
    icon: 'Scale',
    popular: true,
    faqs: [
      {
        q: 'What is a healthy BMI?',
        a: 'For adults, the WHO range is 18.5 to 24.9. Below 18.5 is underweight, 25 to 29.9 is overweight and 30 or above is obese. The cut-offs are the same for men and women.',
      },
      {
        q: 'Why does BMI say I am overweight when I am not?',
        a: 'BMI uses only height and weight, so it cannot tell muscle from fat. Muscular people often score 26 to 30 with low body fat. Use a waist measurement or the body fat calculator instead.',
      },
      {
        q: 'Does BMI work for children?',
        a: 'No. Children and teenagers need percentile charts by age and sex. This calculator is for adults aged 20 and over.',
      },
      {
        q: 'Should Asian populations use different cut-offs?',
        a: 'Health risk rises at a lower BMI in many Asian populations, and several countries use 23 for overweight and 27.5 for obesity. Compare your BMI with those values.',
      },
    ],
    related: ['body-fat-calculator', 'ideal-weight-calculator', 'bmr-calculator', 'calorie-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'bmr-calculator',
    title: 'BMR Calculator',
    h1: 'BMR calculator: Mifflin-St Jeor, Harris-Benedict and Katch-McArdle',
    description:
      'BMR calculator: estimate your basal metabolic rate with the Mifflin-St Jeor, Harris-Benedict and Katch-McArdle equations side by side.',
    keywords: [
      'basal metabolic rate',
      'mifflin st jeor',
      'harris benedict',
      'katch mcardle',
      'resting metabolic rate',
      'calories at rest',
    ],
    category: 'health',
    icon: 'Flame',
    faqs: [
      {
        q: 'What is the difference between BMR and RMR?',
        a: 'BMR is measured at full rest after an overnight fast. RMR has looser conditions and is usually about 5 to 10 percent higher. These equations predict BMR.',
      },
      {
        q: 'Which equation should I use?',
        a: 'Mifflin-St Jeor for most people. It is usually within about 10 percent of measured BMR. If you know your body fat percentage, Katch-McArdle is usually better, because it uses lean mass.',
      },
      {
        q: 'Why is Harris-Benedict higher than Mifflin-St Jeor?',
        a: 'Its data comes from 1919, from a leaner and more active group, so it reads roughly 5 percent high for today’s average adult. The 1984 coefficients used here make the gap smaller.',
      },
      {
        q: 'Can I eat only my BMR calories?',
        a: 'That is a large deficit for most people. BMR is what your body burns at complete rest, without digestion, walking or exercise. Use the TDEE calculator for a daily target.',
      },
    ],
    related: ['tdee-calculator', 'calorie-calculator', 'body-fat-calculator', 'macro-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'tdee-calculator',
    title: 'TDEE Calculator',
    h1: 'TDEE calculator: total daily energy expenditure',
    description:
      'TDEE calculator: find your maintenance calories from your BMR and an activity multiplier, with cut, maintain and bulk targets and the working shown.',
    keywords: [
      'total daily energy expenditure',
      'maintenance calories',
      'activity multiplier',
      'daily calorie needs',
      'how many calories do i burn',
    ],
    category: 'health',
    icon: 'Activity',
    popular: true,
    faqs: [
      {
        q: 'How accurate is a TDEE estimate?',
        a: 'Within about 10 to 15 percent. Most of the error comes from the activity level. Adjust the number after two weeks of weight data.',
      },
      {
        q: 'Which activity level should I pick?',
        a: 'Most people choose one that is too high. Three or four gym sessions a week and a desk job is "lightly active" to "moderately active". "Very active" is hard training six or seven days a week, or a physical job plus training.',
      },
      {
        q: 'Should I add my workout calories on top of TDEE?',
        a: 'No. The activity level already includes them, so you would count the same exercise twice.',
      },
      {
        q: 'How do I check my real TDEE?',
        a: 'Track what you eat for two to three weeks and weigh yourself every morning. If the weekly average stays flat, your intake is your TDEE.',
      },
    ],
    related: ['bmr-calculator', 'calorie-calculator', 'macro-calculator', 'bmi-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'calorie-calculator',
    title: 'Calorie Calculator',
    h1: 'Calorie calculator: daily calories to lose, keep or gain weight',
    description:
      'Set a goal weight and a weekly rate, and get your daily calorie target plus a week-by-week timeline showing when you would reach it.',
    keywords: [
      'daily calorie needs',
      'calorie deficit calculator',
      'weight loss calories',
      'how many calories to lose weight',
      'calorie surplus',
    ],
    category: 'health',
    icon: 'Utensils',
    popular: true,
    faqs: [
      {
        q: 'How big should a calorie deficit be?',
        a: 'One that loses about 0.5 to 1 percent of body weight a week. For an 80 kg adult that is about 0.4 to 0.8 kg (1 to 1.75 lb). Faster loss costs more lean mass.',
      },
      {
        q: 'Where does the 7,700 kcal per kilogram figure come from?',
        a: 'It is the approximate energy in a kilogram of body fat (3,500 kcal per pound). A lighter body burns fewer calories, so the timeline calculates your needs again each week.',
      },
      {
        q: 'Why did my weight loss stall?',
        a: 'You burn less as you get lighter, your portions have grown, or you hold water after hard training or salty food. Enter your current weight and compare weekly averages.',
      },
      {
        q: 'Is there a minimum I should not go below?',
        a: 'Below roughly 1,500 kcal for men and 1,200 kcal for women it is hard to get enough protein and micronutrients. The calculator warns you when your target is that low.',
      },
    ],
    related: ['tdee-calculator', 'macro-calculator', 'bmr-calculator', 'ideal-weight-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'macro-calculator',
    title: 'Macro Calculator',
    h1: 'Macro calculator: protein, carbs and fat in grams',
    description:
      'Macro calculator: split a calorie target into protein, carbs and fat with balanced, low-carb, high-protein or keto presets, in grams and percent.',
    keywords: [
      'macronutrient calculator',
      'iifym',
      'protein carbs fat split',
      'keto macros',
      'macros per meal',
      'flexible dieting',
    ],
    category: 'health',
    icon: 'ChartPie',
    faqs: [
      {
        q: 'How much protein do I need?',
        a: 'At least about 0.8 g per kg of body weight for general health. To build muscle, or keep it in a deficit, 1.6 to 2.2 g per kg.',
      },
      {
        q: 'How many calories are in a gram of each macro?',
        a: 'Protein and carbohydrate have about 4 kcal per gram, fat about 9 and alcohol about 7. These are the Atwater factors.',
      },
      {
        q: 'What macro split does keto use?',
        a: 'About 70 to 75 percent of calories from fat, 20 to 25 percent from protein and 5 percent or less from carbohydrate. That is usually under 50 g of carbs a day.',
      },
      {
        q: 'Do I need to hit my macros every day?',
        a: 'No. The weekly average matters more. Treat protein as a minimum and calories as a maximum, and let carbs and fat vary.',
      },
    ],
    related: ['calorie-calculator', 'tdee-calculator', 'bmr-calculator', 'body-fat-calculator', 'one-rep-max-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'body-fat-calculator',
    title: 'Body Fat Calculator',
    h1: 'Body fat calculator: US Navy method and BMI estimate',
    description:
      'Estimate body fat percentage from tape measurements with the US Navy formula, cross-check it against the BMI method, and see fat and lean mass.',
    keywords: [
      'body fat percentage',
      'us navy body fat',
      'tape measure body fat',
      'lean body mass',
      'body composition',
      'waist to height',
    ],
    category: 'health',
    icon: 'Percent',
    faqs: [
      {
        q: 'How accurate is the US Navy body fat formula?',
        a: 'Usually within 3 to 4 percentage points of a DEXA scan for people of average build, and less accurate at the extremes. If you measure the same way each time, it shows change well.',
      },
      {
        q: 'Where do I measure?',
        a: 'Neck: just below the larynx, with the tape sloping slightly down at the front. Waist: at the navel for men, at the narrowest point for women. Hips: at the widest point of the buttocks. Keep the tape snug, and measure in the morning.',
      },
      {
        q: 'What is a healthy body fat percentage?',
        a: 'The American Council on Exercise fitness range is 14 to 17 percent for men and 21 to 24 percent for women. Essential fat is 2 to 5 percent for men and 10 to 13 for women. Below about 5 percent for men and 12 for women is not sustainable.',
      },
      {
        q: 'Why do the two methods disagree?',
        a: 'The BMI method uses height, weight, age and sex, so it counts muscle as fat. The Navy method uses tape measurements. If you are muscular, use the Navy number.',
      },
    ],
    related: ['bmi-calculator', 'bmr-calculator', 'ideal-weight-calculator', 'macro-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'ideal-weight-calculator',
    title: 'Ideal Weight Calculator',
    h1: 'Ideal weight calculator: Devine, Robinson, Miller and Hamwi',
    description:
      'Compare four clinical ideal body weight formulas against the healthy BMI range for your height, in kilograms or pounds, with the math shown.',
    keywords: [
      'ideal body weight',
      'devine formula',
      'robinson formula',
      'hamwi formula',
      'healthy weight for height',
      'ibw calculator',
    ],
    category: 'health',
    icon: 'Target',
    faqs: [
      {
        q: 'Is there one ideal weight?',
        a: 'No. These formulas were written for drug dosing and ventilator settings. Treat their results and the healthy BMI range as a band.',
      },
      {
        q: 'Which formula is used in hospitals?',
        a: 'Devine (1974) is the most common for weight-based drug dosing. Hamwi (1964) is a quick rule used by dietitians.',
      },
      {
        q: 'Do the formulas work if I am under five feet tall?',
        a: 'Not well. All four start at 5 ft (152.4 cm) and subtract a fixed amount per inch below that, so the result is too low. Use the healthy BMI range.',
      },
      {
        q: 'How do I adjust for frame size?',
        a: 'The Hamwi rule allows plus or minus 10 percent for a large or small frame, shown here as a range. Put your thumb and middle finger around the other wrist. If they overlap, your frame is probably small. If they do not touch, it is probably large.',
      },
    ],
    related: ['bmi-calculator', 'body-fat-calculator', 'calorie-calculator', 'bmr-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'water-intake-calculator',
    title: 'Water Intake Calculator',
    h1: 'Water intake calculator: how much water should you drink a day?',
    description:
      'Water intake calculator: estimate how much water to drink a day from body weight, exercise time and climate, in liters, cups or fluid ounces.',
    keywords: [
      'how much water should i drink',
      'daily water intake',
      'hydration calculator',
      'water per kg body weight',
      'ounces of water per day',
    ],
    category: 'health',
    icon: 'Droplets',
    faqs: [
      {
        q: 'Is eight glasses a day right?',
        a: 'There is no strong evidence for it. Your need depends on body size, sweat and climate. This calculator starts from 30–40 ml per kg of body weight, by age, and adds for exercise and heat.',
      },
      {
        q: 'Does tea, coffee or food count?',
        a: 'Yes. Food usually supplies 20 to 30 percent of your water, and tea and coffee count in normal amounts. The total here includes food. The drink target does not.',
      },
      {
        q: 'How do I tell if I am drinking enough?',
        a: 'Pale straw-colored urine and no strong thirst are good signs. Dark yellow urine, or headaches or dizziness after exercise, mean you may need more.',
      },
      {
        q: 'Can you drink too much water?',
        a: 'Yes, though it is rare. Drinking liters an hour, far more than you sweat, can dilute blood sodium (hyponatremia), which is dangerous. On long efforts, drink to thirst and take electrolytes.',
      },
    ],
    related: ['calorie-calculator', 'tdee-calculator', 'pace-calculator', 'bmi-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'pregnancy-due-date-calculator',
    title: 'Due Date Calculator',
    h1: 'Pregnancy due date calculator',
    description:
      'Estimate your due date from your last period, conception date, IVF transfer or a dating scan, with gestational age, trimesters and milestones.',
    keywords: [
      'due date calculator',
      'pregnancy calculator',
      'naegele rule',
      'gestational age calculator',
      'ivf due date',
      'how many weeks pregnant',
    ],
    category: 'health',
    icon: 'Baby',
    faqs: [
      {
        q: 'How is a due date worked out?',
        a: 'Naegele’s rule adds 280 days (40 weeks) to the first day of your last period, for a 28-day cycle. The calculator adjusts it if your cycle is longer or shorter.',
      },
      {
        q: 'Why does my scan give a different date?',
        a: 'A first-trimester scan measures the embryo and is more accurate than a remembered period date. Clinics change the date when an early scan differs by more than about five to seven days.',
      },
      {
        q: 'How do IVF due dates work?',
        a: 'The embryo’s age is known, so the due date is 261 days after a day-5 transfer and 263 days after a day-3 transfer.',
      },
      {
        q: 'How likely is the baby to arrive on the due date?',
        a: 'About 4 percent of babies are born on their due date. Roughly 80 percent arrive within the two weeks around it, and a first pregnancy often runs a few days past 40 weeks.',
      },
    ],
    related: ['age-calculator', 'date-calculator', 'water-intake-calculator', 'bmi-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'one-rep-max-calculator',
    title: 'One Rep Max Calculator',
    h1: 'One rep max calculator: 1RM from reps and weight',
    description:
      'One rep max calculator: estimate your 1RM from any set with the Epley, Brzycki, Lombardi and O’Conner formulas, with training weights from 50 to 100%.',
    keywords: [
      '1rm calculator',
      'epley formula',
      'brzycki formula',
      'squat bench deadlift max',
      'percentage of 1rm chart',
      'strength training percentages',
    ],
    category: 'health',
    icon: 'Dumbbell',
    faqs: [
      {
        q: 'How many reps give the most accurate estimate?',
        a: 'Two to five reps, close to failure. Above about ten reps the estimate is too high, because endurance and technique matter more.',
      },
      {
        q: 'Which 1RM formula is best?',
        a: 'None is best for everyone. At ten reps or fewer the four are within about 7 percent of each other. Above 10 reps Brzycki reads higher and the gap grows quickly. The calculator shows the average.',
      },
      {
        q: 'Does the same formula work for every lift?',
        a: 'Not equally well. Squats and deadlifts usually match the estimate, and bench press often comes in a little under. It is unreliable for Olympic lifts, which depend on technique.',
      },
      {
        q: 'Should I test a true one rep max?',
        a: 'Rarely. It is tiring and carries more risk, most of all without a spotter. A hard set of three gives the number you need for most programs.',
      },
    ],
    related: ['pace-calculator', 'bmr-calculator', 'macro-calculator', 'body-fat-calculator'],
    updated: '2026-12-28',
  },
  {
    slug: 'pace-calculator',
    title: 'Pace Calculator',
    h1: 'Running pace calculator: pace, time and distance',
    description:
      'Convert running pace, speed, time and distance for 5K, 10K, half and full marathon, with a kilometer or mile split table you can copy.',
    keywords: [
      'running pace calculator',
      'marathon pace chart',
      '5k pace',
      'min per mile to min per km',
      'race time predictor',
      'split times',
    ],
    category: 'health',
    icon: 'Timer',
    faqs: [
      {
        q: 'How do I convert min/km to min/mile?',
        a: 'Multiply the pace in minutes per kilometer by 1.609344. 5:00/km is 8:03/mile and 6:00/km is 9:39/mile.',
      },
      {
        q: 'What pace do I need for a sub-4-hour marathon?',
        a: '5:41 per kilometer or 9:09 per mile for the full 42.195 km. A sub-3 marathon needs 4:16/km (6:52/mile), and a sub-2-hour half needs 5:41/km.',
      },
      {
        q: 'How does the race-time prediction work?',
        a: 'With Riegel’s formula, T2 = T1 x (D2 / D1) raised to the power 1.06. It works when the distances are within roughly a factor of four and you have trained for the longer one. Otherwise it is optimistic.',
      },
      {
        q: 'What is a negative split?',
        a: 'Running the second half of a race faster than the first. To plan one, aim a few seconds per kilometer slower than your target at the start.',
      },
    ],
    related: ['one-rep-max-calculator', 'water-intake-calculator', 'calorie-calculator', 'tdee-calculator'],
    updated: '2026-12-28',
  },
]
