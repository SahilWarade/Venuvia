# AI Conversation Histories (`prompts/`)

Per the Incubyte TDD Kata submission rules, every AI conversation used during this assessment must be stored in `prompts/` in its **original, unedited export format** (or linked via public share links) — never summarized, rewritten, or converted.

## Required Manual Step Before Creating Your Final Bundle / Pushing

Because the active **Google Antigravity** session continues until your final wrap-up, its complete raw transcript is written continuously by the IDE to:

```text
C:\Users\SW\.gemini\antigravity\brain\4204a611-afe3-4a59-b363-fe48034d2f0f\.system_generated\logs\transcript.jsonl
```

*(Full un-truncated version: `transcript_full.jsonl` in the same folder.)*

Before publishing your GitHub repository or creating `Sahil-Warade.bundle`:

1. **Copy the finished transcript** into `prompts/` once this session finishes:
   ```powershell
   Copy-Item "C:\Users\SW\.gemini\antigravity\brain\4204a611-afe3-4a59-b363-fe48034d2f0f\.system_generated\logs\transcript_full.jsonl" "C:\Users\SW\.gemini\antigravity\scratch\venuvia\prompts\antigravity-session.jsonl"
   ```
2. **Review & redact sensitive details only** (local absolute usernames/paths if desired, or any credentials — keeping the conversation messages and timestamps completely intact and un-summarized).
3. **Add any other AI sessions** (e.g., if you used ChatGPT or another assistant for initial prompt/architecture brainstorming, export its raw `.md`/`.json` file or paste its public share link below).
4. **Commit `prompts/`** before running `git bundle create Sahil-Warade.bundle --all`.

## Session Index

| AI Tool | File / Share Link | Scope | Status |
|---|---|---|---|
| Google Antigravity | `prompts/antigravity-session.jsonl` *(copy after session ends)* | End-to-end TDD design, implementation, testing, UI polish, and QA | Pending final post-session copy |
