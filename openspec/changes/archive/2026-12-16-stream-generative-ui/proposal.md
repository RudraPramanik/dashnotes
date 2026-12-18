## Why

Chat and Agent answers render as one growing markdown string (`AssistantMessage` re-parses `token` text). Tool and citation events already arrive on the stream (`docs/backendGuide.md` §5.2 and §5.4) but stay outside the answer. We want the live answer itself to show generative pieces — cards, lists, graphs, charts, comparison cards — in both modes, without rewriting saved threads.

This is ahead of `PROGRESS.md` (still P1). The user asked for it explicitly; that file is not the gate for this change.

## What Changes

- On the **live** assistant turn in Chat and Agent, render an ordered part list: streaming text plus finished UI parts. Earlier parts stay mounted; only the open text part re-parses markdown.
- Allowlisted parts: `card`, `list`, `graph` (nodes and edges), `chart` (bar or line series), `comparison_card`. Unknown names degrade quietly and do not fail the stream.
- Keep using documented frames only for what they already mean: `token` text, citations only from `metadata`, agent tools from `tool_start` / `tool_end`, approval from `approval_required`. Do not scrape structure out of token text.
- Rich parts (`card`, `list`, `graph`, `chart`, `comparison_card`) need a complete SSE JSON part that **OpenAPI and `docs/backendGuide.md` do not list today**. This repo builds the renderer and records the desired contract as deferred. It does not invent request fields, and those components stay hidden until the sibling API documents and emits the part.
- Reloaded threads stay as they are: `GET /ai/threads/{id}/messages` (`role`, `content`, `citations`) renders stored text. No backfill, no part column.

**Non-goals**

- Rewriting, migrating, or reconstructing historical messages.
- Persisting generative parts on the server or in thread history.
- Replacing the SSE protocol with the Vercel AI SDK UI-message stream.
- New npm packages (chart and graph are local SVG).
- New HTTP routes, or sending `workspace_id` on `/ai/*`.
- Parsing citations or UI JSON out of `token` content.

## Capabilities

### New Capabilities

- `stream-generative-ui`: Live-turn part list and allowlisted generative components for Chat and Agent. History reload stays plain stored content.

### Modified Capabilities

- `ai-modes`: The live assistant message in both modes MUST be able to show generative parts beside streamed text. Citation, tool, and approval laws stay on their existing SSE types. Loading a saved thread MUST NOT require generative parts.

## Impact

- **UI:** `components/chat/AssistantMessage.tsx`, `MessageList.tsx`, agent message list; new allowlisted part components (local SVG for chart and graph).
- **Hooks:** `lib/hooks/ai/use-chat-stream.ts`, `lib/hooks/ai/use-agent-stream.ts` — in-memory parts for the active turn only.
- **Docs:** `docs/backend-frontend-contract.md` — deferred note for the sibling SSE part (not a live field until OpenAPI lists it).
- **API:** No new routes in this repo. `token`, `metadata`, `tool_start`, `tool_end`, `approval_required`, `error`, `[DONE]` stay as in `docs/backendGuide.md` §5.2 and §5.4. Chart, list, graph, comparison, and generic card data cannot appear until the sibling API emits a documented part frame.
- **Deps:** None.
