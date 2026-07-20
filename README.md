# 死神 VS 火影 Phaser MVP

当前按 `docs/MVP分阶段实施计划.md` 分阶段实现。

`MVP-1` 已完成，当前进入
[`阶段 6A：防御规则与资源取证`](docs/防御阶段实施计划.md)。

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
