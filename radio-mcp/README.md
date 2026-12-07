# Project Henry Radio — ChatGPT App + Cloudflare Worker

This folder adds a separate stateless MCP server and embedded radio player. It does not change the existing Project Henry website or its `radio.html`.

## What it includes

- Existing local Kenyan stations from the Project Henry Radio Hub, including KBC and Kamba stations.
- Embedded player UI with search, favourites, play/pause/stop, volume, and reconnect attempts.
- Audio streams are played directly from the broadcaster URLs. The Worker does not proxy or re-host audio.
- Streamable HTTP MCP endpoint at `/mcp`.

## Deploy

Requirements: Node.js 22+ and a Cloudflare account with Workers enabled.

```bash
cd radio-mcp
npm install
npm run dev
```

Open the local Worker URL shown by Wrangler. The health endpoint should return JSON at `/`. Use the MCP Inspector against `http://localhost:8787/mcp` (or the port Wrangler prints) to verify `open_radio_player`.

Deploy to the Cloudflare account:

```bash
npx wrangler login
npm run deploy
```

Wrangler prints the actual `workers.dev` URL. The ChatGPT MCP endpoint is that exact URL plus `/mcp`.

## Connect to ChatGPT

In ChatGPT, add a custom app/MCP server using the deployed HTTPS endpoint. The private plugin package must use the exact endpoint Wrangler prints; do not use a guessed hostname.

## Notes

- The player never starts audio automatically. The user must tap Listen; this is required for reliable browser audio playback.
- Some third-party stations may be offline or may change their stream URLs. A station can appear in the directory while its broadcaster stream is temporarily unavailable.
- HLS streams depend on the broadcaster's CORS policy and browser support.
- This Worker is stateless and does not store user listening history or favourites on the server. Favourites stay in the player iframe's local storage when the host allows it.
