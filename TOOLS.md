---
summary: "Workspace template for TOOLS.md"
read_when:
  - Bootstrapping a workspace manually
---

# TOOLS.md - Local Notes

Skills define _how_ tools work. This file is for _your_ specifics — the stuff that's unique to your setup.

## What Goes Here

Things like:

- Camera names and locations
- SSH hosts and aliases
- Preferred voices for TTS
- Speaker/room names
- Device nicknames
- Anything environment-specific

## Examples

```markdown
### Cameras

- living-room → Main area, 180° wide angle
- front-door → Entrance, motion-triggered

### SSH

- home-server → 192.168.1.100, user: admin

### TTS

- Preferred voice: "Nova" (warm, slightly British)
- Default speaker: Kitchen HomePod
```

## Why Separate?

Skills are shared. Your setup is yours. Keeping them apart means you can update skills without losing your notes, and share skills without leaking your infrastructure.

---

### GitHub

**Account:** lq-jamie  
**Email:** j.tso@legalquants.com  
**Auth:** GitHub CLI (`gh`) with stored credentials in `~/.config/gh/hosts.yml`

**Important:** The `GH_TOKEN` environment variable interferes with `gh` commands. Always prefix with `env -u GH_TOKEN`:
```bash
env -u GH_TOKEN gh auth status
env -u GH_TOKEN gh repo view owner/repo
env -u GH_TOKEN git push origin main
```

**Active Repositories:**
- `lq-jamie/LQ-memory` — Legal Quants knowledge base (GitHub Pages site)

**Token Scopes:** Full access (repo, admin:org, copilot, codespace, workflow, etc.)

---

### DOCX Editing (edit-docx)

**Location:** `/data/.openclaw/workspace/skills/edit-docx/`

Apply tracked changes to Word documents using lq-redlines:

```bash
# Extract document structure
lq-redlines extract --input file.docx --output file-ir.json

# Apply edits with track changes
lq-redlines apply \
  --input file.docx \
  --edits edits.md \
  --output file-redline.docx \
  --clean-output file-clean.docx \
  --author-name "LQClaw"

# Recompress (mandatory before PDF conversion)
lq-redlines recompress --input file-redline.docx
```

**PDF Conversion (Encodian):**
```bash
FILE_CONTENT=$(base64 -i file-redline.docx)
curl -s -o response.json \
  -X POST "https://api.apps-encodian.com/api/v1/Conversion/ConvertWord" \
  -H "X-ApiKey: $ENCODIAN_API_KEY" \
  -H "Content-Type: application/json" \
  -d "{
    \"outputFilename\": \"redline\",
    \"outputFormat\": \"PDF\",
    \"fileName\": \"redline.docx\",
    \"fileContent\": \"$FILE_CONTENT\",
    \"removeDocumentMarkup\": false,
    \"showRevisionsInBalloons\": \"None\",
    \"trackedChangesTextColorInserted\": \"ClassicBlue\",
    \"trackedChangesTextColorDeleted\": \"ClassicRed\",
    \"pdfaCompliance\": true
  }"
# Extract PDF: node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('response.json','utf8'));fs.writeFileSync('redline.pdf',Buffer.from(j.FileContent,'base64'));"
```

**API Key:** `7f53e0ff-26db-4f85-b55c-3d5d34d9bd47`

**Expected Output:** When editing a DOCX file, always produce and send back:
1. **Clean revised DOCX** — for signing/use
2. **PDF redline** — showing changes (red deletions, blue insertions)

Never send workspace file paths or URLs — recipients can't access them. Always send the actual files via the message tool.

See `skills/edit-docx/SKILL.md` for full documentation.

---

Add whatever helps you do your job. This is your cheat sheet.