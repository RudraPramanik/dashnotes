# stream-generative-ui Specification

## Purpose
Render the live Chat and Agent answer as streamed text plus finished generative parts (card, list, graph, chart, comparison card), without rewriting saved thread history.
## Requirements
### Requirement: Live answer is an ordered part list
For the in-progress assistant reply in both Chat (`POST /ai/chat/stream`) and Agent (`POST /ai/agent/stream`), the client MUST render an ordered list of parts. Text parts MUST grow only by appending non-empty `content` from SSE JSON `type: "token"`. A generative part MUST be inserted only when its payload is complete. The client MUST NOT build generative parts by parsing token text. Parts that already rendered MUST stay in place when later tokens arrive.

#### Scenario: Text continues after a generative part
- **WHEN** the live stream has already rendered a generative part and then sends further `type: "token"` frames
- **THEN** the generative part MUST remain where it was
- **AND** the new text MUST appear after it
- **AND** the client MUST still call the same stream endpoint for that mode

### Requirement: Allowlisted generative components
When a complete generative payload names one of `card`, `list`, `graph`, `chart`, or `comparison_card` and includes the props that component needs, the client MUST render that component in the live answer. `graph` MUST show nodes and edges. `chart` MUST show a bar or line series. `comparison_card` MUST show two or more labeled sides. `list` MUST show its items. `card` MUST show a title and body. Field names inside the payload MUST follow OpenAPI once that schema exists. Until OpenAPI lists the payload, the client MUST keep a text-only stream valid and MUST NOT synthesize these parts from `token` content.

#### Scenario: Chart arrives as a finished part
- **WHEN** the live stream delivers a complete `chart` payload with a bar or line series
- **THEN** the answer MUST show that chart in part order
- **AND** the chart MUST NOT appear as a partial render of an unfinished payload

#### Scenario: OpenAPI does not list the payload yet
- **WHEN** a chat or agent stream sends only the frames documented in `docs/backendGuide.md` §5.2 or §5.4
- **THEN** the answer MUST still stream token text
- **AND** the client MUST NOT invent card, list, graph, chart, or comparison parts from that text

### Requirement: Unknown or malformed parts do not fail the stream
If a generative payload uses a name outside the allowlist, or the payload is incomplete or invalid, the client MUST skip or quietly fall back that part, MUST continue reading the stream, and MUST still surface a later `type: "error"` to the user.

#### Scenario: Unknown component name
- **WHEN** a generative payload names a component other than the allowlist
- **THEN** the stream MUST continue
- **AND** the conversation MUST NOT crash

#### Scenario: Invalid chart payload
- **WHEN** a `chart` payload has no series
- **THEN** the client MUST NOT render a broken chart
- **AND** subsequent token text MUST still append

### Requirement: Citations and tools stay on their documented frames
Citation parts MUST be built only from the `type: "metadata"` citations array (OpenAPI fields such as `note_id`, `chunk_id`, `title`, `relevance_score`). Agent tool parts MUST be built only from `tool_start` and `tool_end`. Approval parts MUST be built only from `approval_required`. The client MUST NOT scrape citations, tool arguments, or approval state out of token text.

#### Scenario: Citations render from metadata
- **WHEN** a chat stream completes a turn with `type: "metadata"` and a citations array
- **THEN** any citation card in the live answer MUST use that array
- **AND** MUST NOT require citation fields parsed from token text

#### Scenario: Tool card follows tool frames
- **WHEN** an agent stream emits `tool_start` and then `tool_end` for the same tool
- **THEN** the live answer MUST show that the tool started and then finished
- **AND** a `tool_end` whose result is an error MUST NOT be shown as a successful note change

### Requirement: Saved threads stay stored text
Loading a thread with `GET /ai/threads/{id}/messages` MUST render each message from stored `role` and `content` (and `citations` when that message payload includes them). The client MUST NOT require generative parts in history, MUST NOT backfill them, and MUST NOT send part payloads back to the API as a history rewrite.

#### Scenario: Reload after a live chart
- **WHEN** the user reloads a thread whose live turn had shown a chart, list, graph, card, or comparison card
- **THEN** the assistant message MUST render from stored content
- **AND** the missing generative part MUST NOT be treated as an error

#### Scenario: Continue the thread
- **WHEN** the user sends a new message on that reloaded thread
- **THEN** the client MUST pass the stored `thread_id`
- **AND** only the new live turn MUST use the part list
