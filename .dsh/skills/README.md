# DSH-ported skills

本目录是从 Claude Code 技能集（GitHub `mattpocock/skills`，全局安装于 `~/.claude/skills/`，2026-08-05）移植到 DeepSeek Harness 可加载位置的技能。

## 为什么有这个目录

- DSH 只扫描 `项目根/.dsh/skills`、`项目根/.agents/skills`、`~/.dsh/skills`、`~/.agents/skills`（优先级从高到低），**不扫描** `~/.claude/skills/`。
- 原技能 frontmatter 带 `disable-model-invocation: true`（作者故意锁死，只允许手动 `/技能名` 触发），DSH 会把这类技能从模型目录中排除。
- 移植 = 复制原文 + 去掉该锁 + 适配本仓库（issue tracker 配置在 `docs/agents/`），使模型可以**直接加载**这些技能。

## 已移植技能

| 技能 | 用途 | 原版位置（Claude Code 仍在用） |
|---|---|---|
| `grill-with-docs` | 拷问式设计澄清 + 顺手建 CONTEXT.md / ADR | `~/.claude/skills/grill-with-docs/` |
| `grilling` | 拷问核心：按"设计树+前沿"逐轮追问 | `~/.claude/skills/grilling/` |
| `domain-modeling` | 领域建模：维护术语表与 ADR（含 FORMAT 资源） | `~/.claude/skills/domain-modeling/` |
| `handoff` | 把当前会话压缩成交接文档（存 OS 临时目录） | `~/.claude/skills/handoff/` |
| `to-tickets` | 把计划/spec 拆成曳光弹任务清单（写入 `.scratch/<feature>/issues/`） | `~/.claude/skills/to-tickets/` |

## 与原版的差异

1. 删除 frontmatter 的 `disable-model-invocation: true` 和 Claude Code 专属的 `argument-hint` → 模型目录可见、`skill` 工具可加载；同时未设置 `user-invocable: false`，所以 Web 输入框里 `/技能名` 手动触发依然可用。
2. `grill-with-docs` 正文里的 `/grilling`、`/domain-modeling` 斜杠引用改为指向本目录下的移植版文件。
3. `to-tickets` 正文里的 `/setup-matt-pocock-skills` 引用改为指向本仓库已配置的 `docs/agents/issue-tracker.md` 与 `docs/agents/triage-labels.md`。
4. 其余正文保持原文不变。

## 更新方式

上游更新时，把 `~/.claude/skills/<name>/SKILL.md`（及 `agents/` 下资源）重新拷入对应目录，保留上述差异即可。或直接编辑本目录文件。
