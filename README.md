# 死神 VS 火影 Phaser MVP

当前按 `docs/MVP分阶段实施计划.md` 分阶段实现。

`MVP-1`、防御扩展阶段 6A–6C 和三段普通连击取证阶段 7A 均已完成。
阶段 7B 的纯 TypeScript 连击内核已完成。当前下一实施阶段为阶段 7C：
输入、表现、回放与人工验收。

同时已建立独立的
[`SWF 战斗逻辑知识库`](docs/swf-battle/README.md)，用于由浅入深归纳原版
战斗规则和详细证据，供后续 agent 检索；该章节不改变当前 MVP 范围。

## 本地运行

```powershell
npm install
npm run dev
```

开发页面使用固定的 `600 × 400` 逻辑画布。

## 验证命令

```powershell
npm run typecheck
npm test
npm run build
```

`src/game` 保存纯 TypeScript 战斗逻辑，不得依赖 Phaser。Phaser 生命周期和显示代码位于 `src/rendering`。
