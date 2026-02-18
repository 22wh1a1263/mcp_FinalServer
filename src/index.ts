#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool
} from '@modelcontextprotocol/sdk/types.js';
import { config, validateConfig } from './config.js';
import { tools } from './tools/index.js';
import { McpError } from './utils.js';

// Validate configuration on startup
try {
  validateConfig();
} catch (error) {
  console.error('Configuration error:', error);
  process.exit(1);
}

// Create MCP server instance
const server = new Server(
  {
    name: 'mcp-financial-server',
    version: '1.0.0'
  },
  {
    capabilities: {
      tools: {}
    }
  }
);

// Register tool list handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  const toolList: Tool[] = Object.entries(tools).map(([name, tool]) => ({
    name,
    description: tool.description,
    inputSchema: tool.inputSchema
  }));

  return { tools: toolList };
});

// Register tool call handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    const tool = tools[name as keyof typeof tools];

    if (!tool) {
      throw new McpError(
        `Unknown tool: ${name}. Available tools: ${Object.keys(tools).join(', ')}`,
        'UNKNOWN_TOOL'
      );
    }

    // Execute tool handler
    const result = await tool.handler(args || {});

    return result;
  } catch (error) {
    // Handle errors gracefully
    if (error instanceof McpError) {
      return {
        content: [
          {
            type: 'text',
            text: `Error: ${error.message}`
          }
        ],
        isError: true
      };
    }

    // Log unexpected errors
    console.error('Unexpected error:', error);

    return {
      content: [
        {
          type: 'text',
          text: `Internal server error: ${error instanceof Error ? error.message : 'Unknown error'}`
        }
      ],
      isError: true
    };
  }
});

// Start server based on transport mode
async function main() {
  const transportMode = process.env.TRANSPORT_MODE || 'stdio';

  if (transportMode === 'stdio') {
    // stdio transport for local/desktop clients
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('MCP Financial Server running on stdio transport');
  } else if (transportMode === 'sse') {
    // SSE transport will be started via separate HTTP server
    console.error('SSE transport mode requires running the HTTP server (see server-sse.ts)');
    process.exit(1);
  } else {
    console.error(`Unknown transport mode: ${transportMode}`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('Fatal error starting server:', error);
  process.exit(1);
});
