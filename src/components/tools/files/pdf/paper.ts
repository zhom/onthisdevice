/** Paper sizes for the tools that make new pages, in points. */
export const PAPERS = [
  { value: 'a4', label: 'A4 (210 × 297 mm)', w: 595.28, h: 841.89 },
  { value: 'letter', label: 'US Letter (8.5 × 11 in)', w: 612, h: 792 },
  { value: 'a5', label: 'A5 (148 × 210 mm)', w: 419.53, h: 595.28 },
  { value: 'a6', label: 'A6 (105 × 148 mm)', w: 297.64, h: 419.53 },
  { value: 'trade', label: 'Paperback (6 × 9 in)', w: 432, h: 648 },
  { value: 'legal', label: 'US Legal (8.5 × 14 in)', w: 612, h: 1008 },
  { value: 'a3', label: 'A3 (297 × 420 mm)', w: 841.89, h: 1190.55 },
  { value: 'tabloid', label: 'Tabloid (11 × 17 in)', w: 792, h: 1224 },
] as const
export type PaperId = (typeof PAPERS)[number]['value']

export const paperOf = (id: PaperId) => PAPERS.find((p) => p.value === id) ?? PAPERS[0]
export const mm = (value: number): number => (value * 72) / 25.4
/** The paper that people in the visitor's country have at home. */
export const homePaper = (): PaperId => (typeof navigator !== 'undefined' && /-(?:US|CA|MX|PH|CO|CL|VE)\b/i.test(navigator.language) ? 'letter' : 'a4')
