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

  // Create a tool with parameters
  server.registerTool(
    "ping-server-params",
    {
      description: "Tool to revert params name",
      inputSchema: z.object({ word: z.string() }),
    },
    async ({ word }) => {
      const revertWord = word.split("").reverse().join("");
      return {
        content: [
          {
            type: "text",
            text: `The reversed word ${word} is ${revertWord}`,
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
