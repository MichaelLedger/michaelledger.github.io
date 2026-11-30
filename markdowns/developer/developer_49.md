# Codex and Cursor configuration guide - Agent/Skill/MCP

For the local macOS setup in `~/Downloads/ai-tools-private`. Official documentation checked on November 27, 2026.

## Choose the right configuration

| What you want | Use | Example |
| --- | --- | --- |
| Default instructions for the main agent | `AGENTS.md` or Cursor Rules | Make the smallest edit, check it against the request, and show the turn’s diff. |
| A specialist that receives a delegated task | Subagent | Review the changed Swift code for retain cycles. |
| Steps the agent can reuse for a recurring workflow | Skill | Follow the PlanetArt translation and glossary workflow. |
| Access to tools or data from another service | MCP server | Look up supported languages or search developer documentation. |

## 1. Shared agent instructions

Edit **`~/Downloads/ai-tools-private/AGENTS.md`** when you want to change a personal instruction for both apps. The two links on this Mac point to that file.

```text
~/Downloads/ai-tools-private/AGENTS.md
  ← ~/.codex/AGENTS.md
  ← ~/.cursor/AGENTS.md
```

- **Codex** reads `~/.codex/AGENTS.md` for global guidance by default. It also looks for project instructions from the repository root down to the working directory. More specific instructions take precedence. A nonempty `AGENTS.override.md` takes precedence over `AGENTS.md` at the same level. [OpenAI’s AGENTS.md guide](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
- **Cursor** discovers `AGENTS.md` at the workspace level. On this Mac, **Customize → Rules → User Rules** contains a rule that asks Agent to read `~/.cursor/AGENTS.md` at the start of a chat. That rule points to the shared file and relies on local file access. For team or repository conventions, put `AGENTS.md` in the project or use `.cursor/rules/*.mdc` when you need activation by file pattern or relevance. [Cursor Rules](https://cursor.com/docs/rules)

Codex’s `.rules` files, such as `~/.codex/rules/default.rules`, control approval for shell commands outside the sandbox. Use the shared Markdown file for instructions about how the agent should edit and report its work. [Codex command rules](https://learn.chatgpt.com/docs/agent-configuration/rules)

To verify both links resolve to the same source, run:

```bash
ai_tools_repo="$HOME/Downloads/ai-tools-private"
ls -l "$HOME/.codex/AGENTS.md" "$HOME/.cursor/AGENTS.md"
test "$HOME/.codex/AGENTS.md" -ef "$ai_tools_repo/AGENTS.md" &&
  test "$HOME/.cursor/AGENTS.md" -ef "$ai_tools_repo/AGENTS.md" &&
  printf '%s\n' 'Both links resolve to the shared AGENTS.md.'
```

## 2. Subagents

Use a subagent when you want a separate agent to carry out a focused task and return findings. Keep instructions that apply to every chat in `AGENTS.md`.

| App | Personal definition | Project definition | Format |
| --- | --- | --- | --- |
| Codex | `~/.codex/agents/<name>.toml` | `.codex/agents/<name>.toml` | TOML with `name`, `description`, and `developer_instructions` |
| Cursor | `~/.cursor/agents/<name>.md` | `.cursor/agents/<name>.md` | Markdown with YAML frontmatter |

Codex subagents inherit the parent session’s permissions and MCP servers. Set those permissions in the parent session. Cursor supports `readonly: true` for a reviewer. Cursor’s CLI and hosted Cloud Agents use project subagents. The Cursor editor also discovers personal subagents from the home directory. [Codex Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents) · [Cursor Subagents](https://cursor.com/docs/subagents)

**Example Codex definition** (`~/.codex/agents/diff-auditor.toml`)

```toml
name = "diff-auditor"
description = "Checks a change against the user's request and reports regressions."
developer_instructions = """
Inspect the changes from the current turn. Report findings with file locations
and say which behavior still needs verification. Leave any edits to the parent agent.
"""
```

**Example Cursor definition** (`~/.cursor/agents/diff-auditor.md`)

```markdown
---
name: diff-auditor
description: Checks a change against the user's request and reports regressions.
readonly: true
---

Read the Coding and verification section in `~/.cursor/AGENTS.md`.
Review the changes from the current turn and return findings with file locations.
```

In this setup, edit the Cursor definitions in `~/Downloads/ai-tools-private/.cursor/agents/`. The five section subagents refer to the shared `AGENTS.md`. The directory also holds `swift-reviewer.md`. To check discovery in Cursor, open **Customize → Subagents**.

## 3. Skills

A skill is a directory with a `SKILL.md` file. Use a name that matches the folder and describe when to use it. Keep the workflow in the Markdown body and put longer references or scripts beside it. [OpenAI’s Skills guide](https://learn.chatgpt.com/docs/build-skills) · [Cursor Agent Skills](https://cursor.com/docs/skills)

```markdown
---
name: check-release-notes
description: Verify draft release notes against a supplied change list before publishing.
---

1. Match each claim in the draft to the supplied change list.
2. Flag unsupported wording or missing user-visible changes.
3. Return the findings and any suggested wording.
```

- **Shared project skills.** Both apps document `.agents/skills/<name>/SKILL.md`. For personal skills, both document `~/.agents/skills/`. Cursor also documents `.cursor/skills/` for project skills and `~/.cursor/skills/` for personal skills. [OpenAI’s Skills guide](https://learn.chatgpt.com/docs/build-skills) · [Cursor skill locations](https://cursor.com/docs/skills#skill-directories)
- **This Mac.** Keep one source directory per personal skill under `ai-tools-private/.codex/skills/` or `ai-tools-private/.cursor/skills/`. The installed skill folders under `~/.codex/skills/`, `~/.cursor/skills/`, and `~/.agents/skills/` point to that source where applicable. Edit the repo copy. Link the entire skill directory so supporting files remain available.
- **Discover or invoke.** In Codex, select the skill or mention it with `$`, for example `$mcp-translation`. In Cursor, check **Customize → Skills** or select the skill from the `/` menu. A relevant skill can also be selected automatically. [OpenAI’s Skills guide](https://learn.chatgpt.com/docs/build-skills) · [Cursor Agent Skills](https://cursor.com/docs/skills)

## 4. MCP servers

MCP connects the agent to tools such as a documentation index, a design service, or the PlanetArt translation service. Configure the server in the app that runs the task. A skill such as `mcp-translation` describes how to use the tools, and the MCP configuration makes those tools available.

| App | Personal config | Project config | Server entries |
| --- | --- | --- | --- |
| Codex | `~/.codex/config.toml` | `.codex/config.toml` in a trusted project | `[mcp_servers.<name>]` |
| Cursor | `~/.cursor/mcp.json` | `.cursor/mcp.json` | `mcpServers.<name>` in JSON |

A local **stdio** server is launched from a command and its arguments. A remote **HTTP** server connects to a URL. Use the provider’s connection and authentication instructions. A local config applies to its local client, so configure any remote worker or hosted agent separately as its platform requires. [OpenAI MCP configuration](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) · [Cursor MCP](https://cursor.com/docs/mcp)

**Example Codex connection.** To add the public OpenAI developer documentation server, run these commands. If the server already exists, use `codex mcp list` to check it.

```bash
codex mcp add openaiDeveloperDocs --url https://developers.openai.com/mcp
codex mcp list
```

**Example Cursor connection.** Add the `openaiDeveloperDocs` entry to the existing `mcpServers` object in `~/.cursor/mcp.json`. In Cursor, check the server in **Customize → MCPs**. [OpenAI Docs MCP setup](https://developers.openai.com/learn/docs-mcp) · [Cursor MCP](https://cursor.com/docs/mcp)

```json
{
  "mcpServers": {
    "openaiDeveloperDocs": {
      "url": "https://developers.openai.com/mcp"
    }
  }
}
```

Use OAuth when the provider supports it, or pass credentials through environment variables. For a remote bearer token, Codex supports `bearer_token_env_var`, and Cursor can interpolate `${env:NAME}` in headers. Keep real token values out of tracked config files. This checkout’s Epic Timetracker credentials live in the Git-ignored `.codex/epic-timetracker/tokens.json`. Its `tokens.example.json` is the blank setup template. [OpenAI MCP authentication](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) · [Cursor MCP configuration](https://cursor.com/docs/mcp#config-interpolation)

## If something does not appear

1. Check whether you are working in a local editor, a CLI session, or a hosted agent. Confirm that surface reads the location you configured.
2. For shared instructions, verify the symlinks and check the Cursor User Rule. In Codex, check for a nearer `AGENTS.md` or an `AGENTS.override.md`.
3. For a skill or subagent, verify the file name, required frontmatter or TOML fields, and the link target. Inspect the app’s discovery list before adding a second copy.
4. For MCP, check that the server is enabled and ready. If it appears but tool calls fail, check its authentication, endpoint or launch command, and whether the app can see the required environment variables.
