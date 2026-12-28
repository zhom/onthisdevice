/**
 * What translated interface code calls. The build step (i18n/ast.mjs) writes these calls: tool
 * code holds plain English and imports none of this, except `countOf` (./count.ts).
 */
import { Fragment, createElement } from 'react'
import type { ReactNode } from 'react'
import { parseMessage } from './messages'
import type { Token } from './messages'
import { d, find } from './text'

export { d, h, l, t } from './text'

type Wrap = (children: (args?: readonly unknown[], indexes?: readonly number[]) => ReactNode) => ReactNode

function render(tokens: Token[], args: ReadonlyMap<number, unknown>): ReactNode {
  return createElement(
    Fragment,
    null,
    ...tokens.map((token): ReactNode => {
      if (typeof token === 'string') return token
      const arg = args.get(token.index)
      if (!token.inner) return d(arg as ReactNode)
      const inner = token.inner
      return (arg as Wrap)((values = [], indexes = []) => render(inner, new Map(indexes.map((i, k) => [i, values[k]]))))
    }),
  )
}

/** A sentence with elements in it. */
export function x(message: string, args: readonly unknown[], indexes: readonly number[]): ReactNode {
  return render(parseMessage(find(message) ?? message), new Map(indexes.map((i, k) => [i, args[k]])))
}
