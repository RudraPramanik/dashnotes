## 1. Part list for the live answer

- [x] 1.1 Add a shared part type (text, citation, tool, approval, and allowlisted UI) used by both stream hooks. No `any`. Parts stay on the message in the hook, not in the shell Zustand store.
- [x] 1.2 Render that list from the assistant message in Chat and Agent: markdown only on text parts, streaming cursor only on the open text part. Edit `AssistantMessage` / `MessageList` rather than adding a second message bubble.
- [x] 1.3 Batch token `setState` to one flush per animation frame so a token burst does not re-parse markdown on every chunk.

## 2. Documented SSE frames become parts

- [x] 2.1 In `use-chat-stream`, append `token` content to the last text part (open a new text part when the previous part is not text). On `metadata`, append citation cards once from that citations array and still pass the same citations to the Chat Sources slot.
- [x] 2.2 In `use-agent-stream`, append a running tool card on `tool_start` and update that card on the matching `tool_end`. An error or blocked `tool_end` MUST stay a failed state and MUST NOT toast note-creation success. Append an approval card on `approval_required` without changing the approve/resume path. Keep the Agent Tools slot on the same tool trace.
- [x] 2.3 Leave `token`, `metadata`, `error`, `tool_start`, `tool_end`, `done`, `approval_required`, and `[DONE]` handling in place. Do not read citations, tools, or UI props out of token text.

## 3. Allowlisted components

- [x] 3.1 Add named components for `card` (`title`, `body`), `list` (string items), and `comparison_card` (at least two `{ label, body }` sides). Empty or invalid props render nothing for that part.
- [x] 3.2 Add `graph` (nodes and edges) and `chart` (`bar` or `line` series) as local SVG. No new packages. A chart with no series renders nothing.
- [x] 3.3 Registry: the five names render; any other name is a quiet skip and does not throw. The stream keeps reading.
- [x] 3.4 Parser accepts a finished UI payload only when `docs/backend-frontend-contract.md` marks that payload live. While it is deferred, ignore unrecognized JSON types (including a `ui` object) and keep the text stream valid.

## 4. History stays stored text

- [x] 4.1 When messages load from `GET /ai/threads/{id}/messages`, set each assistant message to a single text part copied from stored `content`. Do not invent cards, charts, or other parts. Do not add a request field or write parts to `localStorage`.
- [x] 4.2 The next send on that thread still passes the stored `thread_id` on the chat or agent body for the mode in use. Only the new live turn uses a fresh part list.

## 5. Deferred contract note

- [x] 5.1 In `docs/backend-frontend-contract.md`, add a deferred entry for the sibling SSE part: proposed `{ type, id, name, props }` and the prop table from `design.md`. State that it is not live until OpenAPI lists it. Do not edit `docs/backendGuide.md` to claim the frame already exists.

## 6. Check

- [x] 6.1 Chat: tokens append, citations still come from `metadata`, Sources slot still fills. Agent: tool start/end (and failed `tool_end`) visible in the answer and the Tools slot. Reload a thread: stored text only, no error because parts are missing.
- [x] 6.2 Fixture check (existing test runner only, no new packages): valid chart renders; chart without series renders nothing; unknown name does not throw. A text-only SSE fixture never produces card, list, graph, chart, or comparison parts.
