import * as React from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'

import { direction } from '@/lib/i18n/text'
import { cn } from '@/lib/utils'

function Tabs({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root dir={direction()} data-slot="tabs" className={cn('flex flex-col gap-2', className)} {...props} />
}

/**
 * The row of tabs. The surface behind the active tab slides to the next one: one layer as large
 * as the row, clipped to the active tab, so only `clip-path` moves. Until it is measured (and
 * without JavaScript) the active tab draws its own surface.
 */
function TabsList({ className, children, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  const list = React.useRef<HTMLDivElement>(null)
  const surface = React.useRef<HTMLSpanElement>(null)

  React.useLayoutEffect(() => {
    const row = list.current
    const layer = surface.current
    if (!row || !layer) return
    let placed = false
    const place = () => {
      const tab = row.querySelector<HTMLElement>(':scope > [data-state="active"]')
      if (!tab || !tab.offsetWidth) {
        row.removeAttribute('data-measured')
        placed = false
        return
      }
      const top = tab.offsetTop - layer.offsetTop
      const left = tab.offsetLeft - layer.offsetLeft
      // The first place, and a new size of the row, are set without movement.
      layer.style.transitionDuration = placed ? '' : '0s'
      layer.style.clipPath = `inset(${top}px ${layer.offsetWidth - left - tab.offsetWidth}px ${layer.offsetHeight - top - tab.offsetHeight}px ${left}px round 6px)`
      row.setAttribute('data-measured', '')
      if (!placed) requestAnimationFrame(() => (layer.style.transitionDuration = ''))
      placed = true
    }
    place()
    const active = new MutationObserver(place)
    active.observe(row, { attributes: true, attributeFilter: ['data-state'], subtree: true, childList: true })
    const size = new ResizeObserver(() => {
      placed = false
      place()
    })
    size.observe(row)
    return () => {
      active.disconnect()
      size.disconnect()
    }
  }, [])

  return (
    <TabsPrimitive.List
      ref={list}
      data-slot="tabs-list"
      className={cn(
        'group/tabs relative isolate bg-muted text-muted-foreground inline-flex min-h-10 w-fit max-w-full items-center justify-center rounded-lg p-1',
        className,
      )}
      {...props}
    >
      <span
        ref={surface}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-background opacity-0 transition-[clip-path] duration-250 ease-(--ease-out) group-data-measured/tabs:opacity-100 motion-reduce:transition-none"
      />
      {children}
    </TabsPrimitive.List>
  )
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "inline-flex min-h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 self-stretch rounded-md px-3 py-1 text-center text-sm leading-tight font-[600] text-muted-foreground sm:whitespace-nowrap transition-[color] duration-150 outline-none hover:text-foreground data-[state=active]:bg-background data-[state=active]:text-foreground group-data-measured/tabs:data-[state=active]:bg-transparent focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content data-slot="tabs-content" className={cn('flex-1 outline-none', className)} {...props} />
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
