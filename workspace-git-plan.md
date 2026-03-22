# Workspace Git Plan

Date: 2026-03-22

## Purpose
Create a curated private Git repo for `/data/.openclaw/workspace` that preserves the agent's durable identity, operating instructions, and core local automation without committing secrets, runtime state, dependencies, generated artifacts, or nested repositories.

## What this workspace currently is
This workspace is a mixed-use operational folder containing:
- Core agent identity and behavior files
- Local scripts for Legal Quants message capture and digests
- Installed/local skills
- Working documents and generated outputs
- Several nested standalone repositories
- Runtime state, dependencies, and temporary artifacts

This means the repo should be curated, not blanket-added.

## Recommended: include in the first commit

### Core identity / behavior
- `AGENTS.md`
- `SOUL.md`
- `USER.md`
- `TOOLS.md` *(after scrubbing sensitive values)*
- `IDENTITY.md`
- `MEMORY.md`
- `HEARTBEAT.md`
- `BOOT.md`
- `BOOTSTRAP.md` *(optional, but reasonable to keep)*

### Durable notes / planning
- `.learnings/ERRORS.md`
- `.learnings/FEATURE_REQUESTS.md`
- `.learnings/LEARNINGS.md`
- `plan.md`
- `workspace-git-plan.md`
- `AI_Associate_Style_Guide.md` *(if still relevant)*
- `LQEsq-config.md` *(if still relevant)*
- `legalquants-counsel-config.md` *(if still relevant)*
- `Side_Letter_Workflow_Guide.md` *(if intended as a maintained guide rather than one-off work product)*

### Local automation / scripts
- `scripts/backfill-messages.js`
- `scripts/digest-aggregated.js`
- `scripts/digest-cron-grep.js`
- `scripts/digest-from-jsonl.js`
- `scripts/digest-test-march11.js` *(optional test script)*
- `scripts/message-capture.js`
- `scripts/parse-whatsapp-ios.js`
- `package.json`
- `package-lock.json` *(optional; include if reproducible JS deps matter)*

### Skills
Commit only skills that are locally maintained/customized and should survive reinstall:
- `skills/actual-self-improvement/`
- `skills/daily-drop/`
- `skills/edit-docx/`
- any other `skills/*` folder you have materially customized

If a skill is just an installed copy from elsewhere and can be re-fetched, it does not need to be in the first commit.

## Recommended: exclude from the repo

### Secrets / sensitive material
- `client_secret.json`
- any `.env*`
- private keys / tokens / service-account material
- any file that embeds raw API keys or credentials

### Runtime state / local machine state
- `.openclaw/`
- `.clawhub/lock.json`
- `memory/*.json`

### Dependencies / build environment
- `node_modules/`
- `.venv/`

### Generated or disposable outputs
- `*.pdf`
- `*.docx`
- `*.html`
- `response.json`
- `message-capture-artifacts.tar.gz`
- `daily-drop/`
- `daily_drop_*.png`
- dated scratch files like `2026-03-10.md`

### Nested standalone repositories
These should remain independently versioned:
- `LQ-memory/`
- `legalquants-landing/`
- `lq-digests-site/`
- `openclawconfig/`

## Important warning: TOOLS.md needs scrubbing
Current `TOOLS.md` contains sensitive operational material, including:
- GitHub account details
- an explicit Encodian API key

Before committing `TOOLS.md`, either:
1. remove/redact secrets, or
2. split sensitive values into a non-committed local secrets file

Strong recommendation: redact the inline Encodian API key before any commit.

## Initial .gitignore
A conservative `.gitignore` has been added to support this plan.

## Suggested first commit sequence
1. Scrub `TOOLS.md`
2. Initialize git in `/data/.openclaw/workspace`
3. Stage only the curated file set
4. Review `git diff --cached --stat` and `git diff --cached`
5. Commit to a private repo only

## Suggested first commit message
`Initialize curated OpenClaw workspace repo`
