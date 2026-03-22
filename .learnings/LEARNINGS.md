# Learnings Log

Corrections, knowledge gaps, best practices, and durable project conventions.

**Categories**: correction | knowledge_gap | best_practice | insight
**Areas**: frontend | backend | infra | tests | docs | config
**Statuses**: pending | in_progress | resolved | wont_fix | promoted | promoted_to_skill

## When to log here

Use this file when a lesson should change future behaviour.

Examples:
- the user corrected a wrong assumption
- a project convention was discovered
- a workaround or prevention rule emerged from debugging
- a better workflow or tool usage pattern was identified

## Entry template

```markdown
## [LRN-YYYYMMDD-XXX] category

**Logged**: ISO-8601 timestamp
**Priority**: low | medium | high | critical
**Status**: pending
**Area**: frontend | backend | infra | tests | docs | config

### Summary
One-line summary of the learning

### Details
What happened, what was wrong or surprising, and what is now known to be true

### Suggested Action
Specific prevention rule, fix, or workflow change

### Metadata
- Source: conversation | error | user_feedback | docs | simplify-and-harden
- Related Files: path/to/file.ext
- Tags: tag1, tag2
- See Also: LRN-20260313-001
- Pattern-Key: stable.pattern.key
- Recurrence-Count: 1
- First-Seen: 2026-03-13
- Last-Seen: 2026-03-13

---
```

## Promotion fields

When the learning becomes durable project memory:

```markdown
**Status**: promoted
**Promoted**: CLAUDE.md
```

When it becomes a reusable skill:

```markdown
**Status**: promoted_to_skill
**Skill-Path**: skills/skill-name
```

## [LRN-20260316-001] correction

**Logged**: 2026-03-16T06:07:49Z
**Priority**: high
**Status**: pending
**Area**: infra

### Summary
Keyword search missed Onur Kafkas on local models query

### Details
Used memory_search for 'local models' - returned empty. Direct qmd search found Onur's detailed position on Kimi K2.5 and local model convergence.

### Suggested Action
For member + topic queries, use qmd search directly or try semantic search when keyword returns empty.

### Metadata
- Source: error
- Related Files: MEMORY.md
- Tags: search-routing, qmd, keyword-vs-semantic

---

## [LRN-20260317-001] best_practice

**Logged**: 2026-03-17T07:00:46Z
**Priority**: high
**Status**: pending
**Area**: backend

### Summary
OpenClaw QMD collection names get -main suffix appended

### Details
When configuring memory.qmd.paths with name: 'legalquants', OpenClaw searches for collection 'legalquants-main'. This causes 'Collection not found' errors because QMD CLI doesn't recognize the suffixed name. The fix is to let OpenClaw manage QMD entirely - don't manually create collections.

### Suggested Action
Let OpenClaw manage QMD collections. Don't manually edit QMD SQLite or use qmd collection add. Trust OpenClaw's 5-minute update cycle.

### Metadata
- Source: error
- Related Files: openclaw.json
- Tags: qmd, openclaw, collections, embedding

---

## [LRN-20260317-002] best_practice

**Logged**: 2026-03-17T07:00:54Z
**Priority**: medium
**Status**: pending
**Area**: backend

### Summary
QMD embeddings require GGUF model download and compilation on first run

### Details
Running 'qmd embed' on a fresh system triggers download of embedding models (300MB+) from HuggingFace and compilation of llama.cpp. This can take 15-30 minutes on CPU-only systems. The process fails if GPU libraries (Vulkan) are missing but falls back to CPU.

### Suggested Action
Be patient on first embed. Don't interrupt the process. For new setups, consider running 'qmd query test' first to warm up models before needing embeddings in production.

### Metadata
- Source: error
- Related Files: qmd
- Tags: qmd, embeddings, llama-cpp, gguf, cpu

---

## [LRN-20260320-001] knowledge_gap

**Logged**: 2026-03-20T01:43:16Z
**Priority**: high
**Status**: pending
**Area**: config

### Summary
WhatsApp message tool requires JID format for target, not E.164 phone number

### Details
When using the message tool to send files via WhatsApp, the target parameter must use the JID format (e.g., '85293654312:17@s.whatsapp.net') rather than just the E.164 phone number (e.g., '+85293654312'). The tool returns a misleading error 'Delivering to WhatsApp requires target <E.164|group JID>' but actually requires the full JID format.

### Suggested Action
Use 'openclaw doctor' to find the correct JID format, or check the Web Channel JID in the output. Use that JID format in the message tool target parameter.

### Metadata
- Source: error
- Related Files: /data/.openclaw/openclaw.json
- Tags: whatsapp, jid, target-format, message-tool

---

## [LRN-20260320-002] best_practice

**Logged**: 2026-03-20T01:43:30Z
**Priority**: medium
**Status**: pending
**Area**: config

### Summary
Add sender phone numbers to WhatsApp allowFrom list for file delivery

### Details
When sending files via WhatsApp to a number different from the linked account, the target number must be added to channels.whatsapp.allowFrom in the config. Without this, messages may be sent to the wrong recipient (the linked account instead of the intended recipient).

### Suggested Action
Always check the allowFrom list when file delivery fails. Use 'openclaw config set channels.whatsapp.allowFrom' to add the target number, then restart the gateway.

### Metadata
- Source: error
- Related Files: /data/.openclaw/openclaw.json
- Tags: whatsapp, allowFrom, config, file-delivery
- See Also: LRN-20260320-001

---
