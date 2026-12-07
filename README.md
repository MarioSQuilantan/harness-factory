# Harness Factory

A harness for the repository you code in. Every install ships the essential skills. A skill you place at `skills/<id>/SKILL.md` wins over the shipped skill with the same id. Skills from the [autoskills](https://autoskills.sh/) registry install only after you accept them. Autoskills is **CC-BY-NC-4.0**.

Requires **Node.js >= 22.6**. From your project root:

```bash
HF="npx --yes git+https://github.com/MarioSQuilantan/harness-factory.git"
```

`--target` is the app (Cursor, Claude Code, Codex…), not the chat model. You can select several: `--target cursor,claude`.

## Install prompt

Paste this into the chat of the agent that has a terminal:

```
Install https://github.com/MarioSQuilantan/harness-factory in this project.
Do not run the install interview in chat (no bullet lists of choices).
Open a project terminal and run interactive onboard so I can pick with arrow keys.
```

## Install interview

When that prompt is used, **do not interview in chat**. Chat cannot reliably show clickable selectors here. Do **not** paste language/tool/scope choices as markdown bullets, numbered lists, or plain text options.

**Do this instead:**

1. Tell the person, in one short line, that the menus are in the terminal (↑↓ + Enter).
2. From the project root, print these commands for them to run in **their** terminal (a real TTY — not the agent's non-interactive shell):

```bash
HF="npx --yes git+https://github.com/MarioSQuilantan/harness-factory.git"
$HF catalog refresh
$HF onboard
```

3. Wait until `onboard` finishes and they accept the plan (interactive `onboard` asks language, tone, kind, scope, workflow, goal, emoji, and tools with arrow-key menus; recommended options are marked).
4. Then continue from the project root:

```bash
$HF catalog suggest
# Ask which skills to install and wait for the answer before the next command.
# Accepted ids: $HF catalog add <id> --install
# None: $HF catalog add --skip
$HF install && $HF sync && $HF doctor
```

**Only if** they already answered every onboard field in chat *and* you will pass them as flags (no re-asking as fake lists), you may run non-interactive onboard:

```bash
$HF onboard --technical-level <…> --project-kind <…> --goal "<same sentence>" --emoji <on|off> --target <id,id> [--software-scope <…> --workflow <…>]
# copy "Plan id:", then repeat with --accept-plan <id>
```

Optional: if the **`AskQuestion`** tool is actually available in this chat, you may use it for fixed choices (one question per turn, mark **Recommended**). Never invent a bullet list as a substitute.

Install a catalog skill only after the person accepts it. Do not install a flagged skill. Say that autoskills is CC-BY-NC. Do not run `install` before that answer. `install` opens the status page once, after the skills are in place. `healthy` with `Onboarding readiness: pending` means the install is done. Do not say "done" if health is unhealthy or readiness is incomplete.

If a failure is unclear, rerun the command with `--verbose` (or `HF_VERBOSE=1`).

## Status

From the project root:

```bash
$HF status
$HF status --open
$HF status --json
```

Writes `.rsc/status.html`: health, skills, flagged catalog ids, context size, memory sessions, and the model shared by each tool's subagents. The page stays on this machine. It opens by itself at the end of the first `install`, after the skill question has been answered.

## Add another tool

The harness does not notice that you switched apps. What is already installed stays. To add one:

```bash
$HF install --target claude
$HF sync --target claude
```

These commands write the harness into that app: skills, hooks, and subagents. Editor plugins stay on their own install. The Flutter plugin is [Flutter Clean Architecture](https://github.com/MarioSQuilantan/agent-plugins); follow its Installation section, then reload the app.

Several at once: `--target claude,codex`. Reload that app afterward.

| Id | Tool | Where it writes | Subagents |
|----|------|-----------------|-----------|
| `cursor` | Cursor | `.cursor/` | yes |
| `claude` | Claude Code | `.claude/` | yes |
| `codex` | Codex CLI | `.codex/` and `AGENTS.md` | yes |
| `copilot` | GitHub Copilot | `.github/` | yes |
| `gemini` | Gemini CLI | `GEMINI.md` | yes |
| `opencode` | OpenCode | `.opencode/` | yes |
| `junie` | JetBrains Junie | `.junie/` | yes |
| `kiro` | Kiro | `.kiro/` | yes |
| `windsurf` | Windsurf | `.windsurf/` | no |
| `cline` | Cline | `.clinerules/` | no |
| `roo` | Roo Code | `.roo/` | no |
| `continue` | Continue | `.continue/` | no |
| `antigravity` | Antigravity | `.antigravity/` | no |
| `zed` | Zed | `AGENTS.md` | no |
| `amp` | Amp | `AGENTS.md` | no |
| `deepseek` | DeepSeek Harness | `.dsh/` | no |
| `pi` | Pi | `.pi/` | no |
| `jules` | Jules | `AGENTS.md` | no |
| `aider` | Aider | `CONVENTIONS.md` | no |

Subagents (`developer`, `finding-verifier`, `refuter-correctness`, `refuter-security`, `refuter-tests`) are created only when the accepted plan selects them and the tool is marked yes. On that tool they share one model. Check or change it with `$HF agent-model cursor status` and `$HF agent-model cursor <model|inherit>`.

## Skills

```bash
$HF catalog suggest
$HF consult "what this project needs"
$HF catalog add <id> --install
$HF add <id>
```

Every install includes the essential skills. A local skill in `skills/<id>/SKILL.md` wins over the shipped skill and over the registry skill with the same id. A flagged skill is not installed until you accept it.

## Uninstall

In a real terminal, `$HF remove` (alias `desinstalar`) asks what to remove: skills, one assistant, the catalog opt-in, or the whole harness. Without a terminal:

```bash
$HF uninstall <id>
$HF uninstall <id> --dry-run
$HF purge --dry-run
$HF purge
$HF purge --with-docs
```

`purge` keeps `02-DOCS/` unless you pass `--with-docs`. Do not commit the deletions if you only wanted the harness gone on this machine.

## License

Harness Factory is **MIT** (includes the rsc-harness copyright notice). Autoskills content is **CC-BY-NC-4.0**. Based on Eric Risco’s rsc-harness. The skill registry is midudev/autoskills.
