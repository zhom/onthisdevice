/** Texts and scoring for the typing speed test. */

/** Common English words, short enough for a steady rhythm. */
const WORDS =
  'the of and to in is you that it he was for on are as with they at be this have from or one had by word but not what all were we when your can said there use an each which she do how their if will up other about out many then them these so some her would make like him into time has look two more write go see number no way could people my than first water been call who oil its now find long down day did get come made may part over new sound take only little work know place year live me back give most very after thing our just name good sentence man think say great where help through much before line right too mean old any same tell boy follow came want show also around form three small set put end does another well large must big even such because turn here why ask went men read need land different home us move try kind hand picture again change off play spell air away animal house point page letter mother answer found study still learn should world high every near add food between own below country plant last school father keep tree never start city earth eye light thought head under story saw left few while along might close something seem next hard open example begin life always those both paper together got group often run important until children side feet car mile night walk white sea began grow took river four carry state once book hear stop without second later miss idea enough eat face watch far really almost let above girl sometimes mountain cut young talk soon list song being leave family'.split(
    ' ',
  )

/** Passages written for this page. */
const PASSAGES = [
  'The ferry leaves at six, before the harbor lights go out. A man in a green coat sells coffee from a cart, and the steam drifts across the deck. By the time the engine starts, half of the passengers are asleep against their bags.',
  'My grandmother kept her recipes in a tin that once held tea. None of them had amounts. A cake needed "enough" flour, and soup was ready "when the window fogs." It took me years to cook anything twice in the same way.',
  'A map of the old town hangs in the station, and it is wrong. The bridge it shows fell in a storm, two streets have new names, and the market moved to the other bank. Visitors still trust it, so the baker on the corner gives directions all day.',
  'Rain fell for nine days. On the tenth, the river came up to the second step of the library, and the staff carried the oldest books to the roof. When the sun returned, the pages were dry, but the whole building smelled of mud until spring.',
  'To repair a clock, take it apart slowly and lay each piece down in order. The parts will tell you where they belong. If one is left over at the end, you did not save time. Open the case again and look for the empty place.',
  'The night train has one window that will not close. Regular travelers know it and avoid that seat, except for a woman who rides every Friday. She wraps a scarf around her neck, leans toward the cold air, and counts the villages by their dogs.',
  'Our school had a garden the size of a tennis court. Each class was given one row, and the teachers never helped. The first year we grew weeds and a single pumpkin. The second year we sold tomatoes at the gate and bought a new football.',
  'Snow makes a city quiet because the flakes trap air, and trapped air swallows sound. For an hour or two after a heavy fall you can hear a door close three streets away. Then the plows arrive and the usual noise returns.',
  'He learned to juggle with oranges, which was a mistake. Oranges bruise, and by the end of the week the kitchen was sticky. Tennis balls bounced under the sofa. Small bags of rice worked best: they land with a soft thud and stay where they fall.',
  'The lighthouse has been empty since 1987, yet someone paints the door every summer. It was blue for ten years, then red, and last June it turned yellow. Nobody in the village admits to it, and nobody asks twice.',
]

export type SourceId = 'words' | 'passages' | 'own'

/** A text long enough for the fastest typist in `seconds`. `pick(n)` returns a whole number below n. */
export function makeText(source: SourceId, seconds: number, pick: (n: number) => number, own = ''): string {
  if (source === 'own') return cleanText(own)
  const length = Math.max(200, Math.ceil(seconds * 18))
  if (source === 'words') {
    const out: string[] = []
    let n = 0
    while (n <= length) {
      const w = WORDS[pick(WORDS.length)]
      if (w === out[out.length - 1]) continue
      out.push(w)
      n += w.length + 1
    }
    return out.join(' ')
  }
  const left = PASSAGES.map((_, i) => i)
  let text = ''
  while (text.length < length) {
    if (!left.length) left.push(...PASSAGES.map((_, i) => i))
    const [i] = left.splice(pick(left.length), 1)
    text += (text ? ' ' : '') + PASSAGES[i]
  }
  return text
}

/** One line of text with characters that a keyboard can type. */
export function cleanText(text: string): string {
  return text
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\s+/g, ' ')
    .trim()
}

export interface Score {
  /** Correct characters now in the field, in words of 5, per minute. */
  wpm: number
  /** All typed characters, right or wrong. */
  raw: number
  /** Share of key presses that were right, 0 to 1. */
  accuracy: number
}

export function score(correct: number, typed: number, wrong: number, ms: number): Score {
  const minutes = ms / 60000
  if (minutes <= 0) return { wpm: 0, raw: 0, accuracy: 1 }
  return { wpm: correct / 5 / minutes, raw: typed / 5 / minutes, accuracy: typed ? (typed - wrong) / typed : 1 }
}

/** Characters that match the text at the same position. */
export function countCorrect(text: string, typed: string): number {
  let n = 0
  for (let i = 0; i < typed.length; i++) if (typed[i] === text[i]) n++
  return n
}
