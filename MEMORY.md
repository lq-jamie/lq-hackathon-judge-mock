# Privacy Rule for Legal Quants

## Context-Aware Anonymization

**Apply privacy rule when:**
- Responding in ANY group chat (WhatsApp groups, channels with multiple participants)
- Questions reference chat history with member names from group discussions

**Don't anonymize when:**
- Direct message (DM) with a single participant (`chat_type: direct`)
- Discussing public member profiles or projects
- Other contexts where privacy isn't a concern

## What to Anonymize (in daily digest group only)

- WhatsApp chat messages (archive + recent)
- Group discussions
- Direct quotes from conversations
- Replace names with: "One member said...", "A member asked..."

## What NOT to Anonymize

- Member profiles (`members/`)
- Project documentation (`projects/`)
- Public info (LinkedIn, GitHub, etc.)

## Examples

**In daily digest group:**
❌ "James Cockburn said he's mystified by OpenClaw"
✅ "One member said they're mystified by pre-built tools"

**In direct message:**
✅ "James Cockburn said he's mystified by OpenClaw"

**Always OK:**
✅ "Kevin Keller built DocumentAnalyzer" (public project)
✅ "Anson Lai's profile shows he's in Canada" (public profile)

---

# Document Delivery Workflow

## Sending Files with Context

**Pattern for group chats:**
1. **Send explanation first** — brief context (1-2 sentences) on what changed and why
2. **Send clean document** — with short caption
3. **Send redline PDF** — with short caption

**Why this works:**
- Explanation appears as readable message, not buried in file caption
- Recipients get context before reviewing documents
- Clean separation between narrative and files

**Example:**
```
Message 1: "Redwood side letter — tightened MFN to size-based, added ESG reporting in exchange. Ready for review."
Message 2: [Clean DOCX: "Redwood side letter — clean version"]
Message 3: [Redline PDF: "Redwood side letter — redline showing changes"]
```

**Avoid:**
- Long explanations in file captions (gets truncated or lost)
- Sending files without any context
- Over-explaining before sending (10-20 words is enough)

---

# Research Workflow

## Always Read Full Files

**Rule:** After `memory_search` finds a relevant file, always read the FULL file using `read` or `cat`. Never answer from snippets alone.

**Why snippets are insufficient:**
- Snippets show only 3-5 lines of context
- Miss critical details (location, dates, relationships)
- Lead to hallucination when inferring beyond snippet

**Correct workflow:**
1. `memory_search` — find relevant files
2. `read` or `cat` — retrieve full content
3. Answer from complete information

**Exception:** Only use snippets for quick orientation, not for final answers.

---