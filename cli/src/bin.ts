#!/usr/bin/env node
/** Keeps the compiled code between runs, so the program starts faster. It must be on before the program loads. */
import { enableCompileCache } from 'node:module'

enableCompileCache()
await import('./main')
