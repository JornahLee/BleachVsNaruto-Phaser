# AGENTS.md

本文件面向在本仓库中工作的开发者与编码 Agent，说明项目结构、文档职责和修改边界。开始任务前先阅读根目录 `README.md` 和 `docs/README.md`，再根据任务进入对应文档或源码目录。

## 项目概览

本项目使用 TypeScript、Vite 和 Phaser 3，将《死神 VS 火影 2.0》的最小战斗闭环重写为现代 Web 版本。当前实现以一护镜像、本地双人、固定 30 Hz 纯逻辑模拟为基础；具体范围和当前阶段以 `docs/` 中的设计、计划和进度文档为准。

## 根目录文件

| 路径 | 作用 |
| --- | --- |
| `README.md` | 项目入口，概述当前阶段、启动方法和验证命令。 |
| `package.json` | npm 元数据、Phaser 依赖以及开发、测试、类型检查和构建脚本。 |
| `package-lock.json` | 锁定 npm 依赖版本；依赖变化时与 `package.json` 一并更新。 |
| `index.html` | Vite 浏览器入口页面。 |
| `vite.config.ts` | Vite 与 Vitest 配置。 |
| `tsconfig.json` | TypeScript 工程引用入口。 |
| `tsconfig.app.json` | 浏览器应用源码的 TypeScript 配置。 |
| `tsconfig.node.json` | Vite 等 Node 侧配置文件的 TypeScript 配置。 |
| `.gitignore` | 排除原始游戏、便携工具、依赖、构建产物、日志和大批量原始取证文件。 |

## 目录职责

### `src/`：现代 Web 实现源码

- `main.ts`：创建 Phaser 游戏并装载战斗场景的应用入口。
- `style.css`：页面和游戏画布的全局样式。
- `game/`：与 Phaser 无关的纯 TypeScript 战斗模型、配置、类型和模拟。这里不得引入 Phaser、DOM 或渲染帧率依赖。
- `input/`：键盘输入和回放输入适配，将外部输入转换为模拟帧输入。
- `rendering/`：Phaser 场景、角色显示、动作表现映射和固定步长驱动；负责表现，不应复制战斗判定规则。
- `data/`：从原版资源与取证结论整理出的运行时角色动作数据及资源映射。
- `replay/`：回放录制、回放格式、战斗摘要和确定性差异检查。
- `debug/`：仅用于开发观察的判定框和战斗状态调试显示。
- `*.test.ts`：与相邻模块配套的 Vitest 自动化测试。

### `docs/`：设计、计划和项目记录

- `README.md`：文档总导航、推荐阅读顺序、文档优先级和 Agent 工作约束。
- `最小MVP设计文档.md`：产品范围、战斗规则、技术约束和最终验收基线。
- `MVP分阶段实施计划.md`：MVP 的实施顺序、阶段交付物和验收闸门。
- `实施进度.md`：已经完成的工作、实际验证结果和下一步允许开展的范围。
- `防御阶段实施计划.md`：MVP-1 之后防御机制的取证、内核、表现和验收安排。
- `复刻可行性评估.md`：原始 SWF、ActionScript、资源结构及复刻风险的背景分析，不代表当前范围承诺。
- `SWF战斗逻辑知识库计划.md`：长期整理原版战斗逻辑时采用的层级、证据标准和解析顺序。
- `swf-battle/README.md`：SWF 战斗逻辑知识库入口。
- `swf-battle/overview/`：短而稳定的原版机制概要。
- `swf-battle/details/`：调用链、字段、时间轴、证据位置和角色例外等详细记录。

涉及产品范围或规则时先更新设计文档；完成一个实施阶段时同步更新 `实施进度.md`。原版事实应进入知识库或 `analysis/`，不能仅凭取证结论自行扩大 MVP 范围。

### `analysis/`：原版取证材料

- `ichigo/evidence.md`：一护动作、参数、坐标、判定框与资源映射的人工整理结论。
- `ichigo/defense-evidence.md`：防御输入、命中行为和表现资源的阶段 6A 取证记录。
- `ichigo/raw/`：FFDec 导出的脚本、XML、图片和 SVG 等大体量原始证据；默认被 Git 忽略，只作为只读取证来源，不要手工整理成运行时代码。

新的可复核结论应写入 Markdown 证据文档，并标明来源；尚未确认的参数标为 `provisional`，同时记录替换条件。

### `public/`：浏览器静态资源

- `assets/ichigo/frames/`：由原版资源筛选并导出的浏览器运行时帧图片。

这里只保存应用实际加载的资源。原始批量导出物留在 `analysis/**/raw/`，不要直接将整批取证文件复制到 `public/`。

### 本地参考与生成目录

- `S死神VS火影2.0/`：原始 SWF、角色文件和音乐，仅供只读分析；被 Git 忽略，不应直接修改。
- `tools/`：FFDec、Java 运行时等便携分析工具；具体用法见 `tools/README.md`，目录被 Git 忽略。
- `dist/`：`npm run build` 生成的发布产物；不要手工编辑或提交。
- `node_modules/`：npm 安装的依赖；不要手工编辑或提交。
- `coverage/`：测试覆盖率产物（如生成）；不要手工编辑或提交。
- `logs/`：本地分析或调试日志。日志不是事实来源；重要结论应整理进文档，新增日志不要提交。
- `flashlib/`：当前预留的本地 Flash 相关目录；在有明确用途前不要向其中增加实现或依赖。
- `.agents/`：当前预留的 Agent 辅助配置目录；全仓库通用说明以本文件为准。

## 工作规则

1. 先从 `docs/实施进度.md` 确认当前阶段，再阅读相应计划的完整阶段要求。
2. 保持修改聚焦于当前任务，不顺带重构或提前实现后续阶段功能。
3. 战斗状态、碰撞和伤害等规则只放在 `src/game/`；渲染层只消费模拟快照。
4. 固定模拟帧和确定性是核心约束；不得让游戏结果依赖显示帧率或 Phaser 物理系统。
5. 修改行为时补充或更新相邻测试；修改资源映射时保留其取证来源。
6. 不编辑第三方工具、依赖、构建产物或原始 SWF，除非任务明确要求维护这些内容。

## 常用命令与完成标准

```powershell
npm install
npm run dev
npm run typecheck
npm test
npm run build
```

代码改动完成前至少运行与改动相关的测试和 `npm run typecheck`；影响打包、资源路径或入口时再运行 `npm run build`。若某项检查无法运行，应在交付说明中明确原因。
