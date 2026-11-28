import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { robDataArray } from "./rob-thomas-data";
import { smoothArray } from "./smooth-data";

const server = new McpServer({
	name: "rob-thomas-facts",
	version: "0.1.0",
});

server.registerTool(
	"get_random_rob_fact",
	{
		title: "Get random Rob Thomas fact",
		description: "Returns one random fact about musician Rob Thomas, for use when answering in character.",
		inputSchema: {},
	},
	async () => {
		const fact = robDataArray[Math.floor(Math.random() * robDataArray.length)];
		return { content: [{ type: "text", text: fact }] };
	}
);

server.registerTool(
	"search_rob_facts",
	{
		title: "Search Rob Thomas facts",
		description: "Searches Rob Thomas facts for a keyword (e.g. 'wife', 'tattoo', 'Grammy') and returns matching facts.",
		inputSchema: {
			query: z.string().describe("Keyword or phrase to search for in the facts"),
		},
	},
	async ({ query }) => {
		const normalized = query.toLowerCase();
		const matches = robDataArray.filter((fact) => fact.toLowerCase().includes(normalized));
		const text = matches.length > 0 ? matches.join("\n") : `No facts found matching "${query}".`;
		return { content: [{ type: "text", text }] };
	}
);

server.registerTool(
	"get_all_rob_facts",
	{
		title: "Get all Rob Thomas facts",
		description: "Returns the full list of Rob Thomas facts.",
		inputSchema: {},
	},
	async () => {
		return { content: [{ type: "text", text: robDataArray.join("\n") }] };
	}
);

server.registerTool(
	"get_smooth_lyrics",
	{
		title: "Get Smooth lyrics",
		description: "Returns the full lyrics to 'Smooth' by Santana featuring Rob Thomas.",
		inputSchema: {},
	},
	async () => {
		return { content: [{ type: "text", text: smoothArray.join("\n") }] };
	}
);

server.registerResource(
	"rob-thomas-facts",
	"rob-thomas://facts",
	{
		title: "Rob Thomas facts",
		description: "Full list of facts about musician Rob Thomas",
		mimeType: "text/plain",
	},
	async (uri) => ({
		contents: [{ uri: uri.href, text: robDataArray.join("\n") }],
	})
);

server.registerResource(
	"smooth-lyrics",
	"rob-thomas://smooth-lyrics",
	{
		title: "Smooth lyrics",
		description: "Full lyrics to 'Smooth' by Santana featuring Rob Thomas",
		mimeType: "text/plain",
	},
	async (uri) => ({
		contents: [{ uri: uri.href, text: smoothArray.join("\n") }],
	})
);

async function main() {
	const transport = new StdioServerTransport();
	await server.connect(transport);
}

main().catch((error) => {
	console.error("Fatal error running Rob Thomas MCP server:", error);
	process.exit(1);
});
