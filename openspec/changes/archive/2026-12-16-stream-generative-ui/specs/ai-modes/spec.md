## ADDED Requirements

### Requirement: Live assistant message can host generative parts
Chat and Agent MUST remain separate modes and MUST keep their current stream endpoints and JSON `type` handling (`token`, `metadata`, `error`, and for Agent `tool_start`, `tool_end`, `done`, `approval_required`). In addition, the in-progress assistant message in each mode MUST render the ordered parts defined by `stream-generative-ui` when those parts are present. Token text and metadata citations MUST still follow the existing chat streaming requirement. Tool and approval visibility MUST still follow the existing agent tool timeline requirement.

#### Scenario: Chat tokens and citations are unchanged
- **WHEN** a chat stream sends `type: "token"` and later `type: "metadata"`
- **THEN** the client MUST append token `content` and MUST render citations only from that metadata payload
- **AND** a generative part, when present, MUST NOT replace that citation source

#### Scenario: Agent tools stay visible
- **WHEN** an agent stream emits `tool_start` then `tool_end`
- **THEN** the UI MUST show that a tool ran
- **AND** an inline generative tool part MUST use those same frames

### Requirement: Reloaded threads do not require generative parts
Thread list, load, soft-delete, and continue-via-`thread_id` behavior MUST stay as specified. Messages loaded from `GET /ai/threads/{id}/messages` MUST render from stored content. The client MUST NOT fail a thread load because generative parts are absent.

#### Scenario: Open an older thread
- **WHEN** the user selects an existing thread
- **THEN** the client MUST load its messages from the threads API
- **AND** MUST render them without generative parts
- **AND** the next send MUST include that `thread_id` on the chat or agent request for the mode the user is in
