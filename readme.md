## CLAUDE.md vs Claude Agents: Key Differences

These serve fundamentally different purposes in Claude Code:

| Aspect | CLAUDE.md (Memory) | Agents (Subagents) |
|--------|-------------------|-------------------|
| **Purpose** | Persistent instructions & context loaded every session | Specialized AI assistants for specific task types |
| **Location** | Root directory (`./CLAUDE.md`) or `~/.claude/CLAUDE.md` | `.claude/agents/` (project) or `~/.claude/agents/` (user) |
| **When Loaded** | Automatically at session start | On-demand when task matches expertise |
| **Context** | Shares main conversation context | Has its own isolated context window |
| **Use Case** | Project conventions, commands, guidelines | Task-specific workflows (testing, code review, debugging) |
| **Scope** | Global project knowledge | Focused task execution |
| **Persistence** | Always present in every conversation | Invoked only when needed |
| **Token Usage** | Consumes tokens every session | Consumes tokens only when invoked |

### When to Use What

| Scenario | Use CLAUDE.md | Use Agent |
|----------|---------------|-----------|
| Define coding standards | ✅ | ❌ |
| Store common commands | ✅ | ❌ |
| Implement features | ❌ | ✅ code-developer |
| Review code changes | ❌ | ✅ code-reviewer |
| Document project structure | ✅ | ❌ |
| Run specialized workflows | ❌ | ✅ |
| Share team conventions | ✅ | ❌ |
| Isolated task with fresh context | ❌ | ✅ |

### How They Work Together
```
CLAUDE.md (Always Loaded)
    │
    ├── Provides: Project context, conventions, commands
    │
    └── Informs ──► Agents (Loaded On-Demand)
                        │
                        ├── code-developer: Implements features
                        │
                        └── code-reviewer: Reviews code
```