import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Cue, Cues } from './kit'
import { CUE_AHEAD, useTicker } from './kit'
import type { ChainState, Phase } from './time'
import { advance, boundaries, chainStart, planElapsed } from './time'

/** Runs a chain of phases against the clock, with a cue at the end of each one. */
export function usePlan(plan: Phase[], cues: Cues, opts: { auto: boolean; countIn: boolean; onPhaseEnd?: (ended: Phase) => void }) {
  const [state, setState] = useState<ChainState>(() => chainStart(plan))
  const [, setTick] = useState(0)
  const ref = useRef(state)
  const planRef = useRef(plan)
  const optRef = useRef(opts)
  optRef.current = opts

  const sync = useCallback(() => {
    const now = Date.now()
    const { auto, countIn } = optRef.current
    // Boundaries that just passed stay in the list, so their sound can finish.
    const list: Cue[] = []
    for (const { at, next } of boundaries(ref.current, planRef.current, now + CUE_AHEAD, auto)) {
      if (countIn) {
        for (const s of [3, 2, 1]) if (at - s * 1000 > now - 500) list.push({ id: 'count', at: at - s * 1000, chime: 'tick' })
        list.push({ id: 'phase', at, chime: next ? 'go' : cues.chime })
      } else list.push({ id: 'phase', at, chime: cues.chime })
    }
    cues.sync(list)
  }, [cues])

  const put = useCallback(
    (next: ChainState) => {
      ref.current = next
      setState(next)
      sync()
    },
    [sync],
  )

  const tick = () => {
    const before = ref.current
    const next = advance(before, planRef.current, Date.now(), optRef.current.auto)
    if (next !== before) {
      for (let i = before.index; i < next.index; i++) if (planRef.current[i]) optRef.current.onPhaseEnd?.(planRef.current[i])
      put(next)
    } else sync()
    setTick((n) => n + 1)
  }
  const running = state.endAt !== null
  useTicker(running, tick, 100)

  // New settings start the plan again.
  const key = useMemo(() => JSON.stringify(plan), [plan])
  useEffect(() => {
    planRef.current = plan
    put(chainStart(plan))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const go = (index: number, run: boolean) => {
    const i = Math.min(Math.max(0, index), planRef.current.length)
    const ms = planRef.current[i]?.ms ?? 0
    put({ index: i, left: ms, endAt: run && ms ? Date.now() + ms : null })
  }

  return {
    state,
    running,
    done: state.index >= plan.length,
    phase: plan[state.index] as Phase | undefined,
    /** For drawing code: always the current value, with no render. */
    left: () => (ref.current.endAt === null ? ref.current.left : Math.max(0, ref.current.endAt - Date.now())),
    elapsed: () => planElapsed(ref.current, planRef.current, Date.now()),
    toggle: () => {
      // Opening the sound output can take 0.2 s, so read the clock first.
      const pressed = Date.now()
      cues.unlock()
      const s = ref.current
      if (s.index >= planRef.current.length) return go(0, true)
      put(s.endAt === null ? { ...s, endAt: pressed + s.left } : { ...s, left: Math.max(0, s.endAt - pressed), endAt: null })
    },
    skip: () => go(ref.current.index + 1, ref.current.endAt !== null),
    back: () => {
      const p = planRef.current[ref.current.index]
      const into = p ? p.ms - (ref.current.endAt === null ? ref.current.left : ref.current.endAt - Date.now()) : 0
      // Like a music player: back goes to the start of this phase first.
      go(into > 2000 ? ref.current.index : ref.current.index - 1, ref.current.endAt !== null)
    },
    reset: () => go(0, false),
  }
}
