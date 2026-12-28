/** Physical keyboard layouts for the keyboard tester. Sizes are in key units (1u = one letter key). */

export type LayoutId = 'ansi' | 'iso' | 'mac' | 'mac-iso'
export type BlockId = 'main' | 'nav' | 'pad'

export interface KeyCap {
  /** KeyboardEvent.code */
  code: string
  /** The legend, until the browser reports another one. */
  label: string
  x: number
  y: number
  w: number
  h: number
  /** The L-shaped Enter key of ISO keyboards. */
  notch?: boolean
}

export interface Block {
  id: BlockId
  w: number
  h: number
  keys: KeyCap[]
}

type Cell = [code: string, label: string, w?: number] | number

function row(y: number, cells: Cell[], h = 1, from = 0): KeyCap[] {
  const out: KeyCap[] = []
  let x = from
  for (const c of cells) {
    if (typeof c === 'number') {
      x += c
      continue
    }
    const w = c[2] ?? 1
    out.push({ code: c[0], label: c[1], x, y, w, h })
    x += w
  }
  return out
}

const letters = (s: string): Cell[] => [...s].map((c) => [`Key${c}`, c])
const digits: Cell[] = [...'1234567890'].map((d) => [`Digit${d}`, d])
const fkeys = (a: number, b: number): Cell[] => Array.from({ length: b - a + 1 }, (_, i) => [`F${a + i}`, `F${a + i}`])

/** The function row sits a quarter unit above the rest. */
const Y = [0, 1.25, 2.25, 3.25, 4.25, 5.25]

function mainBlock(layout: LayoutId): KeyCap[] {
  const mac = layout === 'mac' || layout === 'mac-iso'
  const iso = layout === 'iso' || layout === 'mac-iso'
  const keys: KeyCap[] = []
  keys.push(
    ...row(Y[0], mac ? [['Escape', 'esc', 1.5], ...fkeys(1, 12)] : [['Escape', 'Esc'], 1, ...fkeys(1, 4), 0.5, ...fkeys(5, 8), 0.5, ...fkeys(9, 12)]),
    ...row(Y[1], [['Backquote', '`'], ...digits, ['Minus', '-'], ['Equal', '='], ['Backspace', mac ? 'delete' : 'Bksp', 2]]),
    ...row(Y[2], [['Tab', mac ? 'tab' : 'Tab', 1.5], ...letters('QWERTYUIOP'), ['BracketLeft', '['], ['BracketRight', ']'], ...(iso ? [] : ([['Backslash', '\\', 1.5]] as Cell[]))]),
    ...row(Y[3], [
      ['CapsLock', mac ? 'caps' : 'Caps', 1.75],
      ...letters('ASDFGHJKL'),
      ['Semicolon', ';'],
      ['Quote', "'"],
      ...(iso ? ([['Backslash', '\\']] as Cell[]) : ([['Enter', mac ? 'return' : 'Enter', 2.25]] as Cell[])),
    ]),
    ...row(Y[4], [
      ['ShiftLeft', mac ? 'shift' : 'Shift', iso ? 1.25 : 2.25],
      ...(iso ? ([['IntlBackslash', '<']] as Cell[]) : []),
      ...letters('ZXCVBNM'),
      ['Comma', ','],
      ['Period', '.'],
      ['Slash', '/'],
      ['ShiftRight', mac ? 'shift' : 'Shift', 2.75],
    ]),
  )
  if (iso) keys.push({ code: 'Enter', label: mac ? 'return' : 'Enter', x: 13.5, y: Y[2], w: 1.5, h: 2, notch: true })
  if (mac) {
    keys.push(...row(Y[5], [['Fn', 'fn'], ['ControlLeft', 'ctrl'], ['AltLeft', 'opt'], ['MetaLeft', 'cmd', 1.25], ['Space', 'space', 5.5], ['MetaRight', 'cmd', 1.25], ['AltRight', 'opt']]))
    keys.push(
      { code: 'ArrowLeft', label: '←', x: 12, y: Y[5], w: 1, h: 1 },
      { code: 'ArrowUp', label: '↑', x: 13, y: Y[5], w: 1, h: 0.5 },
      { code: 'ArrowDown', label: '↓', x: 13, y: Y[5] + 0.5, w: 1, h: 0.5 },
      { code: 'ArrowRight', label: '→', x: 14, y: Y[5], w: 1, h: 1 },
    )
  } else {
    keys.push(
      ...row(Y[5], [
        ['ControlLeft', 'Ctrl', 1.25],
        ['MetaLeft', 'Win', 1.25],
        ['AltLeft', 'Alt', 1.25],
        ['Space', 'Space', 6.25],
        ['AltRight', iso ? 'AltGr' : 'Alt', 1.25],
        ['MetaRight', 'Win', 1.25],
        ['ContextMenu', 'Menu', 1.25],
        ['ControlRight', 'Ctrl', 1.25],
      ]),
    )
  }
  return keys
}

function navBlock(mac: boolean): KeyCap[] {
  const top: Cell[] = mac
    ? [['F13', 'F13'], ['F14', 'F14'], ['F15', 'F15']]
    : [['PrintScreen', 'PrtSc'], ['ScrollLock', 'ScrLk'], ['Pause', 'Pause']]
  return [
    ...row(Y[0], top),
    ...row(Y[1], [['Insert', mac ? 'fn' : 'Ins'], ['Home', 'Home'], ['PageUp', 'PgUp']]),
    ...row(Y[2], [['Delete', 'Del'], ['End', 'End'], ['PageDown', 'PgDn']]),
    ...(mac ? [] : [...row(Y[4], [['ArrowUp', '↑']], 1, 1), ...row(Y[5], [['ArrowLeft', '←'], ['ArrowDown', '↓'], ['ArrowRight', '→']])]),
  ]
}

function padBlock(mac: boolean): KeyCap[] {
  return [
    ...row(Y[1], mac ? [['NumLock', 'clear'], ['NumpadEqual', '='], ['NumpadDivide', '/'], ['NumpadMultiply', '*']] : [['NumLock', 'Num'], ['NumpadDivide', '/'], ['NumpadMultiply', '*'], ['NumpadSubtract', '-']]),
    ...row(Y[2], [['Numpad7', '7'], ['Numpad8', '8'], ['Numpad9', '9'], ...(mac ? ([['NumpadSubtract', '-']] as Cell[]) : [])]),
    ...row(Y[3], [['Numpad4', '4'], ['Numpad5', '5'], ['Numpad6', '6'], ...(mac ? ([['NumpadAdd', '+']] as Cell[]) : [])]),
    ...row(Y[4], [['Numpad1', '1'], ['Numpad2', '2'], ['Numpad3', '3']]),
    ...row(Y[5], [['Numpad0', '0', 2], ['NumpadDecimal', '.']]),
    ...(mac ? [] : [{ code: 'NumpadAdd', label: '+', x: 3, y: Y[2], w: 1, h: 2 }]),
    { code: 'NumpadEnter', label: 'Enter', x: 3, y: Y[4], w: 1, h: 2 },
  ]
}

export function keyboardBlocks(layout: LayoutId, full: boolean): Block[] {
  const mac = layout === 'mac' || layout === 'mac-iso'
  const h = Y[5] + 1
  const blocks: Block[] = [{ id: 'main', w: 15, h, keys: mainBlock(layout) }]
  if (full) blocks.push({ id: 'nav', w: 3, h, keys: navBlock(mac) }, { id: 'pad', w: 4, h, keys: padBlock(mac) })
  return blocks
}

/** Keys that no web page can see on that keyboard. */
export const SILENT = new Set(['Fn'])

export function guessLayout(platform: string, language: string): LayoutId {
  const mac = /mac|iphone|ipad/i.test(platform)
  const us = /^(en-(US|CA|AU|NZ|PH|IN)|en$|zh|ko|th|vi|fil)/i.test(language)
  return mac ? (us ? 'mac' : 'mac-iso') : us ? 'ansi' : 'iso'
}

export interface Press {
  code: string
  label: string
  down: number
  up: number | null
  /** The key went down again so soon after the last release that one press probably counted twice. */
  chatter: boolean
}

/** A worn switch bounces: the same key comes down again within this many ms of its release. */
export const CHATTER_MS = 35

export function isChatter(lastUp: number | undefined, down: number): boolean {
  return lastUp !== undefined && down - lastUp >= 0 && down - lastUp < CHATTER_MS
}

/** Browser shortcuts that stay with the browser while the tester has the keyboard. */
export function keepsDefault(e: { key: string; ctrlKey: boolean; metaKey: boolean }): boolean {
  return (e.ctrlKey || e.metaKey) && /^(r|t|w|n|l|c|v|q|0|\+|-|=)$/i.test(e.key)
}
