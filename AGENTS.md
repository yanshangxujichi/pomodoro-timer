# AGENTS.md

This file provides guidance to AI agents (Claude Code, DeepSeek Harness, Cursor, etc.) when working with code in this repository.

## Repository overview

独立个人工具仓库，按项目分子文件夹（无共享构建系统、无测试）。依赖集中在根目录 `node_modules`（Node 从子文件夹向上解析可找到）。

### 1. `pomodoro/` — 番茄钟 (`pomodoro.py`)

桌面番茄钟，Python `tkinter` 实现，无外部依赖（可选 `win10toast`）。

- **Run:** `py pomodoro/pomodoro.py`
- 纯 Python stdlib，跨平台，含按平台的声音/通知降级
- 圆形进度环画在 tkinter Canvas 上（`itemconfig` 更新，非重绘）
- 计时在 `threading.Thread` daemon，UI 更新走 `root.after()`
- 关键类：`PomodoroApp`（剩余时间、模式、会话数、运行/暂停标志都在实例上）
- `tomato.ico` 图标引用包在 `try/except` 里，缺失不影响运行

### 2. `graduate-school/` — 非全日制研究生院校排行 (`build_excel.js`)

生成 `graduate-school/非全日制研究生院校难度排行.xlsx`，多 sheet 对比警务硕士 / MPA / JM（适配邵阳民警）。

- **Run:** `node graduate-school/build_excel.js`
- 依赖 `xlsx`（根 `node_modules`，标准 require）
- 4 个 sheet：警务硕士, MPA集中授课, JM集中授课, 邵阳民警报考总览v3
- 第 4 个 sheet 用 tag 驱动样式（无硬编码行号）——helper 谓词（`isSectionTitle` 等）单趟驱动合并+样式

### 3. `chuanbei-trip/` — 川北五日游行程

海报式行程网页 + 配套产出，产出物与生成脚本同目录。

- 产出：`川北五日游.html`（海报网页）、`川北五日游.png`、`川北五日游行程表.xlsx`
- 生成脚本：
  - `build_trip_excel.js` → 生成 xlsx（`node chuanbei-trip/build_trip_excel.js`）
  - `render_trip_html.js` → Playwright 截图 HTML 生成 png（`node chuanbei-trip/render_trip_html.js`）
  - `render_trip.js` → node-canvas 直接绘制 png（备选；需要 `canvas` 依赖，当前未安装）
- `trip_philosophy.md`：网页视觉设计理念文档
- 所有脚本输出路径基于 `__dirname`，从仓库根目录调用即可

### 4. `xuanba-prep/` — 遴选备考计划

- `遴选备考计划.html`（海报网页，含打卡进度条，localStorage 持久化）+ `遴选备考计划.png`
- 纯静态 HTML，无生成脚本，浏览器直接打开

### 5. `law-qa/` — 法律问答知识库

法律问答记录(`.md`，每次问答一个文件，README 作索引）+ 衍生产出。

- 产出：讯问/询问笔录提纲 Word（`讯问询问笔录提纲-赌博界限.docx`）、赌博界限速查海报（`赌博界限速查.png` + `.html`）
- 生成脚本：
  - `render_law_poster.js` → Playwright 截图 HTML → png（`node law-qa/render_law_poster.js`）
  - `build_docx.js` → `docx` 包生成 docx，正文宋体三号（`node law-qa/build_docx.js`）
- `docx` 依赖集中在根 node_modules；输出路径基于 `__dirname`

### 6. `police-docs/` — 警用文书生成 (`build_letter.js`)

生成协查函 Word 文档（`关于商请调取邮政银行监控录像的协查函.docx`）。

- **Run:** `node police-docs/build_letter.js`
- 依赖 `docx`（根 node_modules），输出路径基于 `__dirname`

### 7. `car-qa/` — 汽车相关问答

问答记录(`.md`，每次问答一个文件，README 作索引）+ 购车需求匹配 Excel。

- 产出：`购车需求匹配.xlsx`（需求清单 + 车型匹配 + 保值率 + 排除参考原因）
- 生成脚本：`build_car_excel.js`（`node car-qa/build_car_excel.js`），固定文件名输出（不留日期累积），历史版本由 git 保留

## Common commands

```bash
py pomodoro/pomodoro.py              # 启动番茄钟
node graduate-school/build_excel.js     # 生成研究生院校排行 xlsx
node chuanbei-trip/build_trip_excel.js  # 生成川北五日游行程表 xlsx
node chuanbei-trip/render_trip_html.js  # 截图川北五日游网页 → png
node law-qa/build_docx.js               # 生成讯问/询问笔录提纲 docx
node police-docs/build_letter.js        # 生成协查函 docx
node car-qa/build_car_excel.js          # 生成购车需求匹配 xlsx
```

## Project conventions

- Python 入口用 `if __name__ == "__main__"` guard；用 `py` launcher 调用（非 `python`）
- Node 脚本为裸 `.js`，无 ES modules；依赖 require 从根 `node_modules` 向上解析
- **脚本内文件路径一律基于 `__dirname`**（脚本移入子文件夹后从仓库根调用仍可用），不要用 `process.cwd()` 或硬编码绝对路径
- `.gitignore` 排除 `__pycache__/`、`.claude/`、`*.pyc`、`node_modules/`、`logs/`

## Agent skills

### Issue tracker

Issues and specs live as markdown files under `.scratch/<feature>/` in this repo. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical roles, label strings equal to their names (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### DSH-ported skills

`grill-with-docs` / `grilling` / `domain-modeling` / `handoff` / `to-tickets` 从 `mattpocock/skills`（原版在全局 `~/.claude/skills/`）移植到 `.dsh/skills/`，去掉 `disable-model-invocation` 锁，DeepSeek Harness 可直接加载。详见 `.dsh/skills/README.md`。
