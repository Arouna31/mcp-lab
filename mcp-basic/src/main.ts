import { McpServer } from "@modelcontextprotocol/server";
import {
  serveStdio,
  StdioServerTransport,
} from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import { version } from "zod/v4/core";

// Create MCP server factory

function createServer() {
  // Create MCP server

  const server = new McpServer({
    name: "Basic MCP Server",
    version: "1.0.0",
  });

  // Create a tool

  server.registerTool(
    "ping-server",
    {
      description: "Tool to ping the MCP server",
    },
    async () => {
      return {
        content: [
          {
            type: "text",
            text: "It works !",
          },
        ],
      };
    },
  );

  return server;
}

serveStdio(createServer, {
  onerror: (error) => console.error("Basic MCP Server error:", error),
});
