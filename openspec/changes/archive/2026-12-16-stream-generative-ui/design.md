## Context

See proposal.md for why. Today `use-chat-stream` concatenates `token` content into one string and `AssistantMessage` runs `react-markdown` on that whole string. Citations sit on hook state from `metadata`. `use-agent-stream` already reads `tool_start`, `tool_end`, and `approval_required`, but `AgentMessageList` still renders the token string only.

`docs/backendGuide.md` §5.2 and §5.4 are the live SSE laws. They do not list a generative part frame. OpenAPI remains the authority for any new JSON fields. This repo's edit root is DashNotes only, so the sibling API is not changed here.

No conflict with AGENTS.md: citations stay on `metadata`, the discriminator stays JSON `type` inside `data:` lines, and token text is not scraped. Parts are not stored in the shell Zustand store.

## Goals / Non-Goals

**Goals:**

- One part-list render path for the live assistant turn in both modes.
- Fold frames the guide already documents into that list (text, citation cards, tool cards, approval cards).
- Ship allowlisted components (`card`, `list`, `graph`, `chart`, `comparison_card`) that render a finished payload and do nothing on a text-only stream.
- Record the sibling frame as deferred until OpenAPI lists it.

**Non-Goals:**

- Persisting parts, or changing `GET /ai/threads/{id}/messages`.
- A new chart library, or the Vercel AI SDK stream protocol.
- Editing the FastAPI repo in this change.

## Decisions

### 1. Part list on the in-memory assistant message

The active assistant message keeps an ordered part array beside the string used for history:

- `token` appends to the last text part, or opens a new text part if the previous part is not text.
- `metadata.citations` appends citation cards once, from that array only. The Chat Sources slot still receives the same citations.
- `tool_start` appends a tool card in a running state; the matching `tool_end` updates that card in place. The Agent Tools slot still receives the same tool trace. Error results stay a failed state (existing mutation rule).
- `approval_required` appends an approval card. Approve and resume stay on the current agent path.

History hydration sets parts to a single text part copied from stored `content`. It does not invent UI parts.

Alternative considered: keep one string and detect fenced JSON while tokens arrive. Rejected — unfinished fences flicker, and it scrapes structure out of token text.

### 2. Rich components wait on a deferred sibling frame

`card`, `list`, `graph`, `chart`, and `comparison_card` render only from a complete payload, validated locally, then inserted as one part. Until `docs/backend-frontend-contract.md` marks that payload live (OpenAPI lists it), a production stream that never sends it stays text plus the documented cards above. The client MUST ignore JSON types it does not understand, including a premature frame, rather than half-render.

Proposed shape for the sibling (not an OpenAPI field today):

```json
{ "type": "ui", "id": "c1", "name": "chart", "props": { "variant": "bar", "series": [{ "label": "Mar", "value": 3 }] } }
```

| name | props the renderer needs |
|------|--------------------------|
| `card` | `title`, `body` |
| `list` | `items` (strings) |
| `graph` | `nodes` (`id`, `label`), `edges` (`from`, `to`) |
| `chart` | `variant` of `bar` or `line`, `series` (`label`, `value`) |
| `comparison_card` | `items` of at least two `{ label, body }` |

If OpenAPI later uses different field names, the client follows OpenAPI and this table is only the request to the sibling.

Alternative considered: a new `render_ui` tool inferred from `tool_end.result`. Rejected — `result` is truncated tool output, not a documented UI schema.

### 3. Smooth rendering without new dependencies

Markdown runs on text parts only, so a chart is not reparsed as markdown. Flush token updates once per animation frame so a burst of tokens does not re-render every chunk. Tool cards reserve a stable block on `tool_start` so later text does not jump. Chart and graph are inline SVG from the props above. No new packages.

### 4. Registry and fallback

A map from allowlisted `name` to a named component. Any other name, or props that fail the check (for example a chart with no series), renders nothing in that slot and the stream continues. Empty, loading, and error states on the turn stay: streaming cursor on the open text part, existing error copy on `type: "error"` or 503, and parts already shown remain visible when the stream errors.

## Risks / Trade-offs

- [Rich components never appear in production until the sibling emits the frame] → Text, citation, tool, and approval behavior still ship. The deferred contract tells the API what to add next.
- [Citation or tool UI shows twice, inline and in the context slot] → Same payload, two views. Do not remove the slot; mobile still reaches Sources and Tools there.
- [Long answers still cost markdown work] → Limited to the open text part, batched per frame.
- [A sibling ships different JSON than the table] → Treat OpenAPI as the override; until then ignore unknown types.

## Migration Plan

No stored data changes. Deploy the client alone: old streams keep working. Rollback is reverting the part renderer; history never depended on parts.

After this change, a separate API change can emit the proposed `ui` frame and move the contract note from deferred to live. That is outside this edit root.

## Open Questions

None that change the specs or the task split. Bar vs line is selected by `variant` on the payload; both are in scope.
