# SWF 战斗逻辑知识库

本目录用于归纳原始 SWF 中的战斗逻辑，服务于后续分析、设计和实现 agent。
它描述原版事实及证据，不直接定义当前版本的产品范围。

## 阅读顺序

1. [知识库计划](../SWF战斗逻辑知识库计划.md)
2. `overview/` 中与任务相关的概要文档
3. `details/` 中对应系统、角色或时间轴的详细证据
4. 证据仍不足时，再读取 `analysis/` 下的原始取证材料

## 文档分层

- `overview/`：短而稳定的系统说明、规则关系和实现影响；
- `details/`：调用链、字段单位、帧区间、来源定位和角色例外；
- `analysis/`：反编译脚本、XML、导出帧等原始或半原始证据。

概要层不得替代证据，详细层不得把单角色行为误写为全局规则。

## 当前状态

| 主题 | 概要 | 详细证据 | 状态 |
| --- | --- | --- | --- |
| 一护基础动作与普通攻击 | 待整理 | [`analysis/ichigo/evidence.md`](../../analysis/ichigo/evidence.md) | 部分完成 |
| 防御 | 待整理 | [`analysis/ichigo/defense-evidence.md`](../../analysis/ichigo/defense-evidence.md) | 一护取证完成 |
| 空中普通攻击 | 待整理 | [`analysis/ichigo/air-attack-evidence.md`](../../analysis/ichigo/air-attack-evidence.md) | 一护取证进行中 |
| 主程序战斗管线 | 待建立 | 《复刻可行性评估》中的初步分析 | 未开始系统归纳 |
| 其他角色 | 待建立 | 尚无统一详细页 | 未开始 |
| 援助与召唤物 | 待建立 | 尚无统一详细页 | 未开始 |

## 更新规则

- 新事实先进入详细证据页；
- 经过复核的稳定结论再同步到概要页；
- 所有未确认内容明确标记 `likely`、`provisional` 或 `unknown`；
- 规则变更时同时更新来源、最后复核日期和受影响概要页；
- 当前实现范围仍以 `docs/` 下的设计与阶段计划为准。
