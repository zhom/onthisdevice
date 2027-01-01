/** The MCP server on standard input and output: one MCP tool for each file tool. */
import { McpServer, fromJsonSchema, type CallToolResult, type JsonSchemaType } from '@modelcontextprotocol/server'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { TOOLS } from './catalog'
import type { Access } from './files'
import { SITE, optionText } from './help'
import { runTool } from './run'
import type { FileTool, Group, Option } from './tool'

/** A long text fills the context of the model. The rest is one call away, in a file. */
const MAX_TEXT = 60_000

function optionSchema(option: Option): JsonSchemaType {
  const description = optionText(option).replace(' You can give it more than once.', '')
  switch (option.type) {
    case 'flag':
      return { type: 'boolean', description }
    case 'list':
      return { type: 'array', items: { type: 'string' }, description }
    case 'choice':
      return { type: 'string', enum: [...option.values], description }
    case 'number':
      return { type: option.whole ? 'integer' : 'number', description, ...(option.min === undefined ? {} : { minimum: option.min }), ...(option.max === undefined ? {} : { maximum: option.max }) }
    case 'text':
      return { type: 'string', description }
  }
}

export function inputSchema(tool: FileTool): JsonSchemaType {
  const options = Object.entries(tool.options)
  return {
    type: 'object',
    properties: {
      ...(tool.max === 0 ? {} : { files: {
        type: 'array',
        items: { type: 'string' },
        minItems: tool.min ?? 1,
        ...(tool.max === undefined ? {} : { maxItems: tool.max }),
        description: `Absolute paths${tool.accepts.length ? `: ${tool.accepts.join(', ')}` : ''}`,
      } }),
      ...Object.fromEntries(options.map(([name, option]) => [name, optionSchema(option)])),
      output: { type: 'string', description: 'Absolute path of the new file or folder' },
      overwrite: { type: 'boolean' },
    },
    required: [tool.max === 0 ? 'output' : 'files', ...options.filter(([, o]) => 'required' in o && o.required && !('env' in o && o.env)).map(([name]) => name)],
    additionalProperties: false,
  }
}

type Arguments = { files?: string[]; output?: string; overwrite?: boolean } & Record<string, unknown>

async function call(tool: FileTool, { files = [], output, overwrite = false, ...options }: Arguments, access: Access): Promise<CallToolResult> {
  try {
    const done = await runTool({ tool, files, options, target: { output, overwrite }, access })
    const lines = done.flatMap((d) => {
      const text = d.text !== undefined && d.text.length > MAX_TEXT ? `${d.text.slice(0, MAX_TEXT)}\n\n[Cut after ${MAX_TEXT} of ${d.text.length} characters. Set "output" to get the whole text in a file.]` : d.text
      return [d.summary, ...d.notes, ...d.files.map((f) => `${f.path} (${f.bytes} bytes)`), ...(text === undefined ? [] : ['', text])]
    })
    return { content: [{ type: 'text', text: lines.join('\n') }] }
  } catch (error) {
    return { isError: true, content: [{ type: 'text', text: error instanceof Error ? error.message : String(error) }] }
  }
}

export function serveMcp(version: string, access: Access, groups: ReadonlySet<Group>): void {
  const tools = TOOLS.filter((t) => groups.size === 0 || groups.has(t.group))
  // One job at a time: a page render or a video uses the whole computer.
  let queue: Promise<unknown> = Promise.resolve()
  serveStdio(() => {
    const server = new McpServer(
      { name: 'onthisdevice', title: 'onthisdevice', version, websiteUrl: SITE },
      { instructions: 'File tools that run on this computer, for PDFs, images, documents, tables, audio and video. No file is uploaded. Give absolute paths. Without "output", new files go next to the first input, and a text comes back in the answer. A file that exists is replaced only when "overwrite" is true.' },
    )
    for (const tool of tools) {
      server.registerTool(
        tool.name.replaceAll('-', '_'),
        {
          description: tool.about,
          inputSchema: fromJsonSchema<Arguments>(inputSchema(tool)),
          annotations: { openWorldHint: false },
        },
        (args) => {
          const answer = queue.then(() => call(tool, args, access))
          queue = answer
          return answer
        },
      )
    }
    return server
  })
}
