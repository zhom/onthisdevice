/** Reads the values of a tool's options from the command line or from an MCP call. */
import { InputError, type Option, type Options } from './tool'

function toNumber(name: string, option: Extract<Option, { type: 'number' }>, raw: unknown): number {
  const value = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN
  if (!Number.isFinite(value) || (option.whole && !Number.isInteger(value))) throw new InputError(`--${name} needs a ${option.whole ? 'whole ' : ''}number, not "${String(raw)}".`)
  if ((option.min !== undefined && value < option.min) || (option.max !== undefined && value > option.max)) {
    throw new InputError(`--${name} must be ${option.max === undefined ? `${option.min} or more` : option.min === undefined ? `${option.max} or less` : `from ${option.min} to ${option.max}`}.`)
  }
  return value
}

function read(name: string, option: Option, raw: unknown): unknown {
  switch (option.type) {
    case 'flag':
      return raw === undefined ? (option.default ?? false) : raw === true || raw === 'true'
    case 'list':
      return raw === undefined ? [] : (Array.isArray(raw) ? raw : [raw]).map(String)
    case 'number':
      if (raw !== undefined) return toNumber(name, option, raw)
      break
    case 'choice':
      if (raw !== undefined) {
        const value = String(raw).toLowerCase()
        if (!option.values.includes(value)) throw new InputError(`--${name} must be one of ${option.values.join(', ')}, not "${String(raw)}".`)
        return value
      }
      break
    case 'text': {
      const value = raw ?? (option.env ? process.env[option.env] || undefined : undefined)
      if (value !== undefined) return String(value)
      break
    }
  }
  if (option.default !== undefined) return option.default
  if (option.required) throw new InputError(`--${name} is missing: ${option.about}${option.type === 'text' && option.env ? ` You can also set ${option.env}.` : ''}`)
  return undefined
}

export function readOptions(options: Options, given: Readonly<Record<string, unknown>>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(options).map(([name, option]) => [name, read(name, option, given[name])]))
}
