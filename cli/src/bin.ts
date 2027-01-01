#!/usr/bin/env node
/** Keeps the compiled code between runs, which halves the time to start. It must be on before the program loads. */
import { enableCompileCache } from 'node:module'

enableCompileCache()
await import('./main')
