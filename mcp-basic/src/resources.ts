import { readFile } from "node:fs/promises";
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";

const packageJsonPath = new URL("../package.json", import.meta.url);

// Create MCP server factory
function createServer() {
  // Create MCP server
  const server = new McpServer(
    {
      name: "Basic MCP Server",
      version: "1.0.0",
    },
    // Adding Feature ressources
    {
      capabilities: { resources: {} },
    },
  );

  server.registerResource(
    "package-json",
    "file:///package.json",
    {
      title: "Package manifest",
      description: "The project's package.json file",
      mimeType: "application/json",
    },
    async (uri) => {
      const text = await readFile(packageJsonPath, "utf8");
      return {
        contents: [{ uri: uri.toString(), mimeType: "application/json", text }],
      };
    },
  );

  return server;
}

serveStdio(createServer, {
  onerror: (error) => console.error("Basic MCP Server error:", error),
});
