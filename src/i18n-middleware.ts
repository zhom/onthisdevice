import { defineMiddleware } from 'astro:middleware'

type Handle = Parameters<typeof defineMiddleware>[0]

/** Pages in other languages. The work is in i18n/integration.mjs, which runs in the same process. */
export const onRequest = defineMiddleware((context, next) => (globalThis as typeof globalThis & { __otdI18n: { handle: Handle } }).__otdI18n.handle(context, next))
