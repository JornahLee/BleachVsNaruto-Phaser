# 死神 VS 火影 Phaser MVP

当前按 `docs/MVP分阶段实施计划.md` 分阶段实现。

`MVP-1`、防御扩展阶段 6A–6C 和三段普通连击阶段 7A–7C 均已完成。
三段普通连击的输入、表现、回放、自动验证和浏览器人工验收均已通过。
一护空中普通攻击阶段 8A–8C 已完成，输入、表现、回放、自动验证和浏览器
人工验收均已通过。

普通水平瞬步阶段 9A–9B 已完成，规则、资源与纯 TypeScript 内核验收通过；
下一步为阶段 9C 的键盘、真实表现、回放和人工验收接入。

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
