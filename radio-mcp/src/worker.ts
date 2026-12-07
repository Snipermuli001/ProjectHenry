import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod";
import { STATIONS } from "./stations";
import type { Station } from "./stations";
import widgetHtml from "../dist/mcp-app.html";

const RESOURCE_URI = "ui://project-henry-radio/player-v1.html";

function createServer() {
  const server = new McpServer({ name: "Project Henry Radio", version: "1.0.0" });
  registerAppTool(
    server,
    "open_radio_player",
    {
      title: "Open Project Henry Radio",
      description: "Opens the Project Henry Radio player inside ChatGPT. Use when the user wants to listen to Kenyan radio, browse the existing Project Henry station directory, search stations, or play a named station. The user must tap Listen to start audio.",
      inputSchema: { station: z.string().optional().describe("Optional station name or language to select, such as Musyi FM, KBC Mwatu FM, Radio Citizen, or KBC Radio Taifa.") },
      _meta: { ui: { resourceUri: RESOURCE_URI } },
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false }
    },
    async ({ station }) => {
      const query = (station || "").trim().toLowerCase();
      let selected: Station | undefined;
      if (query) {
        selected = STATIONS.find(s => s.name.toLowerCase() === query)
          || STATIONS.find(s => s.name.toLowerCase().includes(query))
          || STATIONS.find(s => query.includes(s.name.toLowerCase()));
      }
      return {
        content: [{ type: "text", text: selected
          ? "Project Henry Radio is ready. The selected station is " + selected.name + ". Tap Listen in the player to start its live stream."
          : "Project Henry Radio is ready with " + STATIONS.length + " existing Kenyan stations. Choose a station and tap Listen to start playback." }],
        structuredContent: { stations: STATIONS, selectedStationId: selected?.id || null }
      };
    }
  );
  registerAppResource(
    server,
    "Project Henry Radio Player",
    RESOURCE_URI,
    {
      mimeType: RESOURCE_MIME_TYPE,
      description: "Interactive AMOLED black and gold radio player for Project Henry.",
      _meta: {
        ui: {
          prefersBorder: true,
          csp: {
            resourceDomains: ["https://cdn.jsdelivr.net"],
            mediaDomains: [
              "https://classic105-atunwadigital.streamguys1.com",
              "https://atunwadigital.streamguys1.com",
              "https://kiss100-atunwadigital.streamguys1.com",
              "https://homeboyz-atunwadigital.streamguys1.com",
              "https://radiocitizen-atunwadigital.streamguys1.com",
              "https://radiojambo-atunwadigital.streamguys1.com",
              "https://radiomaisha-atunwadigital.streamguys1.com",
              "https://eastfm-atunwadigital.streamguys1.com",
              "https://musyifm-atunwadigital.streamguys1.com",
              "https://kamemefm-atunwadigital.streamguys1.com",
              "https://inoorofm-atunwadigital.streamguys1.com",
              "https://mulembefm-atunwadigital.streamguys1.com",
              "https://streamingv2.shoutcast.com",
              "https://201.netromedia.com",
              "https://pegasus.nucast.co.uk",
              "https://ramogifm-atunwadigital.streamguys1.com",
              "https://egesafm-atunwadigital.streamguys1.com",
              "https://hot96-atunwadigital.streamguys1.com",
              "https://chamgeifm-atunwadigital.streamguys1.com",
              "https://baharifm-atunwadigital.streamguys1.com",
              "https://sulwefm-atunwadigital.streamguys1.com",
              "https://wimwarofm-atunwadigital.streamguys1.com",
              "https://muugafm-atunwadigital.streamguys1.com",
              "https://stream.zeno.fm",
              "https://stream-153.zeno.fm",
              "https://stream-26.zeno.fm"
            ],
            connectDomains: [
              "https://classic105-atunwadigital.streamguys1.com",
              "https://atunwadigital.streamguys1.com",
              "https://kiss100-atunwadigital.streamguys1.com",
              "https://homeboyz-atunwadigital.streamguys1.com",
              "https://radiocitizen-atunwadigital.streamguys1.com",
              "https://radiojambo-atunwadigital.streamguys1.com",
              "https://radiomaisha-atunwadigital.streamguys1.com",
              "https://eastfm-atunwadigital.streamguys1.com",
              "https://musyifm-atunwadigital.streamguys1.com",
              "https://kamemefm-atunwadigital.streamguys1.com",
              "https://inoorofm-atunwadigital.streamguys1.com",
              "https://mulembefm-atunwadigital.streamguys1.com",
              "https://streamingv2.shoutcast.com",
              "https://201.netromedia.com",
              "https://pegasus.nucast.co.uk",
              "https://ramogifm-atunwadigital.streamguys1.com",
              "https://egesafm-atunwadigital.streamguys1.com",
              "https://hot96-atunwadigital.streamguys1.com",
              "https://chamgeifm-atunwadigital.streamguys1.com",
              "https://baharifm-atunwadigital.streamguys1.com",
              "https://sulwefm-atunwadigital.streamguys1.com",
              "https://wimwarofm-atunwadigital.streamguys1.com",
              "https://muugafm-atunwadigital.streamguys1.com",
              "https://stream.zeno.fm",
              "https://stream-153.zeno.fm",
              "https://stream-26.zeno.fm"
            ]
          }
        }
      }
    },
    async () => ({
      contents: [{ uri: RESOURCE_URI, mimeType: RESOURCE_MIME_TYPE, text: widgetHtml }]
    })
  );
  return server;
}

function withCors(response: Response, origin: string | null) {
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", origin || "*");
  headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID");
  headers.set("Access-Control-Expose-Headers", "Mcp-Session-Id, MCP-Protocol-Version");
  headers.set("Vary", "Origin");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    if (request.method === "OPTIONS") return withCors(new Response(null, { status: 204 }), origin);
    if (url.pathname === "/player") {
      return withCors(new Response(widgetHtml, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" } }), origin);
    }
    if (url.pathname === "/" || url.pathname === "/health") {
      return withCors(Response.json({ name: "Project Henry Radio", status: "ok", player: "/player", endpoint: "/mcp" }), origin);
    }
    if (url.pathname !== "/mcp") return withCors(new Response("Not found", { status: 404 }), origin);
    if (request.method !== "POST") {
      return withCors(new Response("Method not allowed", { status: 405 }), origin);
    }
    const server = createServer();
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    try {
      await server.connect(transport);
      const response = await transport.handleRequest(request);
      return withCors(response, origin);
    } catch (error) {
      console.error("Project Henry Radio MCP error", error);
      return withCors(Response.json({ jsonrpc: "2.0", error: { code: -32603, message: "Internal server error" }, id: null }, { status: 500 }), origin);
    } finally {
      // The stateless transport is request-scoped; no session state is retained.
      await transport.close().catch(() => {});
      await server.close().catch(() => {});
    }
  }
};