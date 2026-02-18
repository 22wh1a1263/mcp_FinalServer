#!/usr/bin/env node

import express from 'express';
import cors from 'cors';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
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

// Rate limiting store
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

function checkRateLimit(clientId: string): boolean {
  const now = Date.now();
  const limit = rateLimitStore.get(clientId);

  if (!limit || now > limit.resetTime) {
    rateLimitStore.set(clientId, {
      count: 1,
      resetTime: now + config.rateLimit.windowMs
    });
    return true;
  }

  if (limit.count >= config.rateLimit.maxRequests) {
    return false;
  }

  limit.count++;
  return true;
}

// Clean up old rate limit entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [clientId, limit] of rateLimitStore.entries()) {
    if (now > limit.resetTime) {
      rateLimitStore.delete(clientId);
    }
  }
}, 60000); // Clean up every minute

// Create Express app
const app = express();

app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    server: 'mcp-financial-server',
    version: '1.0.0',
    transport: 'sse'
  });
});

// SSE endpoint
app.get('/sse', async (req, res) => {
  const clientId = req.ip || 'unknown';

  // Check rate limit
  if (!checkRateLimit(clientId)) {
    res.status(429).json({
      error: 'Rate limit exceeded',
      message: `Maximum ${config.rateLimit.maxRequests} requests per hour`
    });
    return;
  }

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  // Create MCP server for this client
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

  // Register handlers
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    const toolList: Tool[] = Object.entries(tools).map(([name, tool]) => ({
      name,
      description: tool.description,
      inputSchema: tool.inputSchema
    }));

    return { tools: toolList };
  });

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

      const result = await tool.handler(args || {});
      return result;
    } catch (error) {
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

  // Create SSE transport
  const transport = new SSEServerTransport('/message', res);

  // Handle client disconnect
  req.on('close', () => {
    console.log(`Client ${clientId} disconnected`);
  });

  // Connect server to transport
  await server.connect(transport);

  console.log(`Client ${clientId} connected via SSE`);
});

// POST endpoint for messages (required by SSE transport)
app.post('/message', async (req, res) => {
  // This endpoint is handled by the SSE transport
  res.status(200).send();
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Express error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message
  });
});

// Start server
const PORT = config.port;

app.listen(PORT, () => {
  console.log(`MCP Financial Server (SSE) listening on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`SSE endpoint: http://localhost:${PORT}/sse`);
  console.log(`Rate limit: ${config.rateLimit.maxRequests} requests per ${config.rateLimit.windowMs / 1000 / 60} minutes`);
});
