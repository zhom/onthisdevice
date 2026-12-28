import { formatNumber } from '@/lib/utils'

/**
 * A number with the right form of its noun: "1 page", "2,310 pages". Use it for every count in
 * a tool's interface; other languages have more forms than two, and get them from here.
 */
export function countOf(n: number, one: string, other: string): string {
  return `${formatNumber(n, 0)} ${n === 1 ? one : other}`
}
