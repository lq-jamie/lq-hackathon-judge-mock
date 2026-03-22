---
summary: "Legal Quants Knowledge System"
read_when:
  - Periodic heartbeat checks
---

# HEARTBEAT.md - Legal Quants Knowledge System

## Overview
Unified knowledge system for Legal Quants with semantic search.

## File Structure

```
/data/legalquants-all/
├── members/              ← 64 member profiles (named)
├── projects/             ← 96 project docs (named)
├── whatsapp-archive/     ← iOS exports (named, high quality)
│   ├── ai-research/
│   ├── claude-code/
│   ├── general/
│   ├── local-models/
│   └── microsoft/
└── whatsapp-recent/      ← API captures (JIDs, temporary)
    ├── ai-research/
    ├── claude-code/
    ├── copilot/
    ├── general/
    ├── industry-news/
    └── local-models/
```

## Components

### 1. Message Capture (scripts/message-capture.js)
- **Purpose:** Real-time capture from 6 WhatsApp groups
- **Output:** Markdown files in `whatsapp-recent/{group}/YYYY-MM-DD.md`
- **Format:** `**[HH:MM AM/PM] {group-id}:** message`
- **Status:** Running as background process

### 2. Semantic Search
- **Backend:** Embeddings with vector search
- **Collection:** `legalquants-main`
- **Update:** Every 5 minutes (auto)
- **Search:** `memory_search` tool

### 3. Daily Digest (Separate)
- Runs at 23:59 to Legal Quants General group
- Uses `digest-cron-grep.js`
- Unrelated to this knowledge system

## Search Usage

```javascript
// Semantic search via memory_search
memory_search("query", { maxResults: 5 })
```

Searches across:
- Member profiles
- Project documentation
- WhatsApp archive (iOS exports)
- WhatsApp recent (API captures)

## Flush Process (When Exporting iOS)

1. Export iOS WhatsApp → extract to `whatsapp-archive/`
2. Delete covered dates from `whatsapp-recent/`
3. Auto-reindexes within 5 minutes

Example:
```bash
# After adding March 2026 iOS export
rm /data/legalquants-all/whatsapp-recent/*/2026-03-*.md
```

## Files

| File | Purpose |
|------|---------|
| `scripts/message-capture.js` | Real-time message capture |
| `scripts/digest-cron-grep.js` | Daily digest (separate) |
| `memory/digest-state-*.json` | Digest tracking |

## Health Checks (Run on Heartbeat)

### Capture Validation
Check whether today's capture files exist in `/data/legalquants-all/whatsapp-recent/`.

Primary check:
```bash
ls /data/legalquants-all/whatsapp-recent/*/$(date +%Y-%m-%d).md 2>/dev/null | wc -l
```

Interpretation:
- **Before noon:** low count is not necessarily a problem
- **After noon:** if the count is clearly too low or zero, capture may be broken
- Prefer checking **recent file update times** over just file existence when possible

If capture looks broken, then verify whether `message-capture.js` is running and restart it if needed:
```bash
ps aux | grep message-capture | grep -v grep
# If no output → restart:
node /data/.openclaw/workspace/scripts/message-capture.js &
```

Only alert if capture still appears broken after that check/restart.

## Troubleshooting

### No new messages captured
1. Check today's capture files and their modification times
2. Check process: `ps aux | grep message-capture`
3. Restart if needed: `node /data/.openclaw/workspace/scripts/message-capture.js &`

### Prior "No active WhatsApp Web listener" errors
Treat these as historical unless capture is currently failing. If the gateway is connected and today's files are updating, no action is needed.

## Last Updated
2026-03-22 - Simplified heartbeat to outcome-based capture validation; removed routine cron-health alerting and made process restart conditional.