# LQClaw Multi-Agent Architecture Plan

**Version:** 1.0  
**Date:** 2026-03-16  
**Status:** Draft for review  
**Author:** LQClaw (main) with Jamie Tso

---

## 1. Executive Summary

### Current State
LQClaw operates as a monolithic agent handling:
- Software engineering (GitHub, coding, CLI operations)
- Community archive queries (WhatsApp history, member profiles)
- Digest generation (cron jobs)
- Real-time community responses

This creates security risks (elevated tools exposed to group contexts), context pollution (coding vs. research modes), and scalability limits.

### Proposed State
A three-agent architecture with clear separation of concerns:
- **LQClaw (Main)**: Orchestrator, router, synthesizer
- **LQ-Engineer**: Software engineering and infrastructure
- **LQ-Archivist**: Community knowledge and archive research

### Goals
1. **Security**: Reduce blast radius of prompt injection or errors
2. **Clarity**: Each agent has one job, one toolset
3. **Scalability**: Add new capabilities without bloating the main agent
4. **Maintainability**: Easier to debug, update, and reason about

---

## 2. Agent Specifications

### 2.1 LQClaw (Main Agent)

**Role**: Orchestrator, intake router, response synthesizer

**Responsibilities**:
- Parse incoming requests
- Determine which sub-agent(s) should handle
- Spawn and manage sub-agent sessions
- Synthesize sub-agent outputs into coherent responses
- Maintain project state and artifact tracking
- Handle edge cases, conflicts, and escalations

**Tools**:
| Tool | Purpose | Notes |
|------|---------|-------|
| `sessions_spawn` | Delegate to sub-agents | Primary mechanism |
| `subagents` | Monitor, steer, kill sub-agents | Intervention |
| `memory_search` | Quick archive lookups | For routing decisions only |
| `read` | Check project artifacts | Before spawning |
| `write`/`edit` | Update project tracking files | Minimal |

**Memory Access**:
- Workspace memory (digest state, project tracking)
- Legal Quants archive (lightweight, for routing only)

**Constraints**:
- No direct `exec`, `process`, or GitHub operations
- No long-running tasks — delegate everything
- Stateless between requests (except project tracking)

**Model**: `kimi-k2.5` or `gemini-3-pro-preview` (routing doesn't need heavy reasoning)

---

### 2.2 LQ-Engineer (Sub-agent)

**Role**: Software engineering, infrastructure, GitHub operations

**Responsibilities**:
- Write and edit code
- Manage GitHub repos (LQ-memory, etc.)
- Deploy websites, scripts, and services
- Execute CLI commands and manage processes
- Build and maintain technical infrastructure

**Tools**:
| Tool | Purpose | Risk Level |
|------|---------|------------|
| `exec` | Run shell commands | High |
| `process` | Manage background processes | High |
| `read`/`write`/`edit` | File operations | Medium |
| `gh` CLI (via exec) | GitHub operations | High |
| `git` (via exec) | Version control | Medium |

**Memory Access**:
- Workspace files (project folders, build artifacts)
- **NO** Legal Quants archive access
- **NO** WhatsApp context

**Constraints**:
- Read-only access to archive (enforced by not having QMD index)
- Cannot query member profiles or chat history
- Receives research as structured input from LQ-Archivist

**Workspace Pattern**:
```
workspace/
└── projects/
    └── {project-name}/
        ├── research.md       # Input from LQ-Archivist
        ├── src/              # Code
        ├── dist/             # Build output
        └── README.md         # Documentation
```

**Model**: `kimi-k2.5` or `gemini-3-pro-preview` (coding-capable)

**Spawn Mode**: 
- `mode: "run"` for discrete tasks
- `mode: "session"` with `thread: true` for multi-turn projects

---

### 2.3 LQ-Archivist (Sub-agent)

**Role**: Community knowledge, archive research, member profiles

**Responsibilities**:
- Query WhatsApp archive for discussions, debates, consensus
- Retrieve member profiles and expertise
- Summarize community views on topics
- Find connections between members and projects
- Research historical context

**Tools**:
| Tool | Purpose | Risk Level |
|------|---------|------------|
| `memory_search` | QMD archive queries | Low |
| `read` | Member files, chat exports | Low |
| `write` | Research output files | Low |

**Memory Access**:
- Legal Quants archive (`/data/legalquants-chats/`)
- QMD index for semantic search
- **NO** workspace memory (digest state, etc.)
- **NO** `exec`, `process`, or GitHub access

**Constraints**:
- Read-only from archive (append-only by design)
- Cannot execute code or modify infrastructure
- Cannot access live systems or credentials

**Output Format**:
Structured research files in `workspace/projects/{name}/research.md`:
```markdown
# Research: {Topic}

## Key Findings
- Finding 1 (with citation)
- Finding 2 (with citation)

## Member Perspectives
| Member | Position | Source |
|--------|----------|--------|
| Name | View | qmd/whatsapp-archive-main/... |

## Projects Mentioned
- Project name (link)

## Debates/Controversies
- Topic: summary

## Gaps
- What wasn't found
```

**Model**: `gemini-3-flash-preview` or `kimi-k2.5` (retrieval doesn't need heavy reasoning)

**Spawn Mode**: `mode: "run"` (research is typically one-shot)

---

## 3. Request Flow Examples

### 3.1 Simple Archive Query
**Request**: "Who in Legal Quants knows about docx?"

```
User → LQClaw
       ↓
   [memory_search for "docx expertise"]
       ↓
   Synthesize and respond directly
       ↓
User ← Response with members and citations
```

**No sub-agent spawn** — LQClaw handles directly.

---

### 3.2 Research + Engineering (Sequential)
**Request**: "Create a website documenting the group's views on local models."

```
User → LQClaw
       ↓
   Check workspace/projects/local-models-site/
       ↓
   Spawn LQ-Archivist
       → Query archive for "local models" discussions
       → Write research.md
       ← Return structured findings
       ↓
   Spawn LQ-Engineer
       → Read research.md
       → Build static site
       → Commit to LQ-memory repo
       → Deploy to GitHub Pages
       ← Return live URL
       ↓
   Synthesize: "Built site at [URL]. Key themes: [...]"
       ↓
User ← Final response
```

---

### 3.3 Research + Engineering (Parallel)
**Request**: "Build a tool that lets members search the archive."

```
User → LQClaw
       ↓
   Spawn LQ-Archivist ──────┐
   (research search patterns) │
                              │
   Spawn LQ-Engineer ────────┤
   (scaffold app structure)   │
                              │
       ↓                      ↓
   Wait for both to complete
       ↓
   Engineer integrates Archivist findings
       ↓
User ← Delivered: URL + usage guide
```

**Risk**: Race condition if Engineer needs Archivist output early.  
**Mitigation**: Sequential for dependent tasks, parallel for independent.

---

### 3.4 Multi-Turn Project
**Request**: "Help me build a CLI tool for the group over the next week."

```
User → LQClaw
       ↓
   Create workspace/projects/lq-cli/
       ↓
   Spawn LQ-Archivist (one-shot)
       → Research: what tools do members use?
       → Write research.md
       ↓
   Spawn LQ-Engineer (persistent session, thread: true)
       → Day 1: Scaffold CLI, define commands
       → Day 2-7: Iterate with user feedback
       → Final: Publish to npm, announce
       ↓
   LQClaw checks in periodically, spawns Archivist for research as needed
       ↓
User ← Final deliverable + documentation
```

---

## 4. Project Tracking System

LQClaw maintains a lightweight project registry:

**File**: `workspace/projects/registry.json`

```json
{
  "projects": {
    "local-models-site": {
      "status": "completed",
      "created": "2026-03-16T10:00:00Z",
      "last_updated": "2026-03-16T14:30:00Z",
      "artifacts": {
        "research": "projects/local-models-site/research.md",
        "site": "projects/local-models-site/dist/",
        "url": "https://lq-jamie.github.io/local-models-site"
      },
      "sub_agents": [
        {"agent": "LQ-Archivist", "session": "...", "completed": true},
        {"agent": "LQ-Engineer", "session": "...", "completed": true}
      ]
    }
  }
}
```

**Purpose**:
- Avoid duplicate work
- Resume interrupted projects
- Track what exists vs. what's needed

---

## 5. Security Model

### 5.1 Threat Scenarios

| Threat | Mitigation |
|--------|------------|
| Prompt injection in group → code execution | LQ-Archivist has no `exec`; LQ-Engineer has no archive access to be poisoned |
| Malicious research → harmful code | LQClaw reviews Archivist output before passing to Engineer |
| Engineer goes rogue | Limited to workspace; no archive access to leak |
| Archivist leaks private member data | Archive is already semi-public (group chats); no additional exposure |

### 5.2 Tool Isolation

```
┌─────────────────────────────────────────┐
│           LQClaw (Main)                 │
│  - sessions_spawn                       │
│  - memory_search (lightweight)          │
│  - read/write (project tracking)        │
└─────────────────────────────────────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌────────┐  ┌────────┐
│Engineer│  │Archivist│
│- exec  │  │- memory │
│- process│  │  _search│
│- gh    │  │- read   │
│- git   │  │(archive)│
└────────┘  └────────┘
  No archive   No exec
  access       or gh
```

### 5.3 Group Policy Implications

Current `groupPolicy="open"` with elevated tools is flagged as CRITICAL risk. The multi-agent architecture mitigates this:

- **LQ-Archivist** can be exposed to groups safely (no `exec`, `process`, `gh`)
- **LQ-Engineer** should only be triggered by allowlisted users (+85293654312)
- **LQClaw (main)** enforces this routing logic

**Recommended config change**:
```yaml
agents:
  LQ-Engineer:
    allowFrom:
      - +85293654312
    groupPolicy: deny  # Never in groups
  
  LQ-Archivist:
    groupPolicy: open  # Safe for group queries
```

---

## 6. Implementation Phases

### Phase 1: Foundation (Week 1)
- [ ] Create `workspace/projects/` structure
- [ ] Implement `registry.json` tracking
- [ ] Define sub-agent bootstrap files
- [ ] Test `sessions_spawn` with simple tasks

### Phase 2: LQ-Archivist (Week 2)
- [ ] Create archivist agent config
- [ ] Restrict tools (remove `exec`, `process`)
- [ ] Test archive-only queries
- [ ] Validate research.md output format

### Phase 3: LQ-Engineer (Week 3)
- [ ] Create engineer agent config
- [ ] Restrict memory (no QMD archive)
- [ ] Test GitHub operations
- [ ] Validate project folder workflow

### Phase 4: Integration (Week 4)
- [ ] Implement routing logic in LQClaw main
- [ ] Test sequential flows
- [ ] Test parallel flows
- [ ] Error handling and recovery

### Phase 5: Hardening (Week 5)
- [ ] Security audit
- [ ] Group policy adjustments
- [ ] Documentation
- [ ] Community announcement

---

## 7. Open Questions

1. **Model selection**: Should LQ-Engineer use a coding-optimized model (Claude, Kimi) while LQ-Archivist uses a cheaper retrieval model?

2. **Cost optimization**: Should LQ-Archivist run on `gemini-3-flash-preview` for cost savings, given it's read-only retrieval?

3. **Error escalation**: When a sub-agent fails, should LQClaw retry, escalate to you, or deliver partial results?

4. **Session persistence**: For multi-day projects, should LQ-Engineer sessions persist or checkpoint to files?

5. **Versioning**: Should research.md include version hashes for reproducibility?

6. **Access control**: Should certain archive queries (e.g., member contact info) be restricted even for LQ-Archivist?

---

## 8. Appendix: File Structure

```
workspace/
├── AGENTS.md
├── SOUL.md
├── USER.md
├── TOOLS.md
├── MEMORY.md
├── HEARTBEAT.md
├── plan.md                 # This file
├── projects/
│   ├── registry.json       # Project tracking
│   └── {project-name}/
│       ├── research.md     # From LQ-Archivist
│       ├── src/            # From LQ-Engineer
│       ├── dist/           # Build output
│       └── README.md
├── agents/
│   ├── main/               # LQClaw (current)
│   ├── engineer/           # LQ-Engineer (new)
│   └── archivist/          # LQ-Archivist (new)
└── memory/
    └── ...                 # Digest state, etc.
```

---

## 9. Next Steps

1. **Review this plan** — mark changes, additions, deletions
2. **Decide on Phase 1 scope** — start small or full implementation?
3. **Approve security model** — confirm group policy changes
4. **Set model preferences** — cost vs. capability tradeoffs

Ready to proceed when you are.