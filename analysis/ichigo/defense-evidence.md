# 阶段 6A：一护防御规则与资源取证

取证日期：2026-07-21
最后复核：2026-07-21

## 范围与来源

本阶段只分析普通形态一护的防御输入、防御保持、防御命中和相关表现，
不修改运行时代码，也不扩大到连击、技能或其他角色。

- 角色 SWF：`S死神VS火影2.0/fighter/ichigo.swf`
- 主程序 SWF：`S死神VS火影2.0/bleachvsnaruto.swf`
- 工具：JPEXS FFDec 26.2.1
- 角色时间轴：`DefineSprite 274`，30 fps，共 907 帧
- 命中检测：`DefineSprite 275/frame_1/DoAction.as`
- 输入与动作控制：`DefineSprite 12/frame_1/DoAction.as`
- 角色公共逻辑：`DefineSprite 274/frame_1/DoAction.as`
- 已复用导出：`analysis/ichigo/raw/scripts/`、`ichigo.xml` 和
  `sample-frames/`（均不纳入 Git）

复核防御帧导出：

```powershell
$java = Get-ChildItem .\tools\java -Recurse -Filter java.exe |
  Select-Object -First 1 -ExpandProperty FullName

& $java -jar .\tools\ffdec\ffdec.jar -onerror ignore `
  -select '274:593-616' -selectid 274 `
  -format sprite:png -export sprite `
  .\analysis\ichigo\raw\sample-frames `
  .\S死神VS火影2.0\fighter\ichigo.swf
```

## 结论摘要

| 问题 | 结论 | 置信度 |
| --- | --- | --- |
| 输入 | 真人玩家持续按住“下”，不是按下边沿 | `confirmed` |
| 可进入状态 | 地面站立和行走控制段可进入；跳跃、攻击、普通受击中不可进入 | `confirmed` |
| 正背面 | 防御命中只做矩形相交，不检查攻击方位；背面重叠也可防 | `confirmed` |
| 空中 | 空中控制段不调用 `defence()`，普通空中状态不可防御 | `confirmed` |
| 可防阈值 | `zl <= 10` 进入 `防住`；`zl > 10` 扣除 10 后进入普通受击 | `confirmed` |
| 防御伤害 | 可防攻击造成 `jhp / 10` 削血；没有防御能量门槛或消耗 | `confirmed` |
| 防御硬直 | 不消费 `tdtime`，使用固定的 `防住` 时间轴 | `confirmed` |
| 防御击退 | `yup` 清零；按原 `hitx` 在 5 个时间轴帧中执行水平位移 | `confirmed` |
| 退出 | 松开后退出保持；防住后可继续按下回到保持，否则固定回站立 | `confirmed` |

## 输入、进入条件与优先级

`DefineSprite 12/frame_1/DoAction.as` 的 `defence()` 对真人玩家直接返回：

```actionscript
return _parent.kis(_parent.下);
```

因此输入是持续值。原版没有独立防御键，也没有按下边沿、防御能量门槛或
方向组合。

地面中立控制实例在 `DefineSprite 274` 第 1–12 帧调用 `doAllAction()`；
该函数先检查 `defence()` 并跳到 `防御`。行走标签从第 10 帧开始，因此
站立和行走控制段都能进入防御。跳跃控制段调用 `onJumping()`，攻击控制段
只开放各自允许的取消，普通受击调用 `beidax()`；这些路径均不调用
`defence()`。所以本阶段边界为：

- 地面 `idle`、`walk` 可进入；
- `jump`、`attack`、普通 `hitstun`、`ko` 不可进入；
- `防住` 后第 610 帧可在继续按住时回到 `防御2`。

`doAllAction()` 在防御判断后仍继续检查普通攻击等输入，原版没有立即
`return`。因此同帧同时按“下”和攻击时，后续动作判断可能覆盖防御跳转。
现代实现应以固定、经过测试的输入优先级表达这一点，不能依赖玩家遍历顺序。

## 命中、正背面与不可防攻击

防御姿态的隐藏实例每帧调用 `fangyu()`。其 `checkHit()` 依次检查角色攻击、
援助攻击和场景攻击；`getHitObj()` 的成立条件只有：

```actionscript
this.hitTest(attackHitbox)
```

该链路没有读取双方 `_x`、`scale_X`、攻击来源方向或“正面”字段。
`onDefence()` 中的 `updateDirect(true)` 发生在命中已经成立之后，只更新受击者
朝向，不能构成正面判定。因此原版普通一护在防御矩形与攻击矩形重叠时，
正面和背面攻击都进入同一防御分支。

`fangyu()` 按攻击强度字段 `zl` 分支：

```text
zl <= 10  -> yup = 0; gotoAndPlay("防住")
zl > 10   -> bdzl -= 10; gotoAndPlay(攻击指定的普通受击动作)
```

所以这里不存在独立的“防御槽崩溃”；`zl > 10` 本身就是破防阈值。
破防分支不调用 `onDefence()`，按普通受击流程承受完整伤害、硬直和击退。
当前 MVP 普通攻击 `k1zl=1`，属于可防攻击。

## 伤害、硬直、击退和能量

### 可防攻击

`DefineSprite 274/frame_606/DoAction.as` 调用 `onDefence()`。在非特殊模式
`_root.to == false` 下：

- 受击者扣除 `jhp / 10`，即 10% 削血；
- 受击者增加 `jhp / 15` 能量；
- 攻击者在非特殊动作时增加 `jhp / 10` 能量；
- 随后执行 `checkDead(false)`，所以削血可以 KO；
- 防御不要求能量，也不消耗能量。

命中检测仍把 `hdtime` 换算为 `tdtime = hdtime / 1000 * 30`，但 `防住`
时间轴及 `fangyux()` 都不读取 `tdtime`。防御硬直不能复用普通受击的
`hitstunFrames`；它由固定时间轴决定。

可防分支把 `yup` 清零。第 605 帧放置的控制实例在第 605–609 帧调用
`fangyux()`，每帧执行 `_parent.moveX(-htx)`，第 610 帧移除。因此水平
位移保留原攻击 `hitx`，共执行 5 个原版时间轴帧；竖直位移为 0。

### 破防攻击

当 `zl > 10` 时，不进入 `防住`：仅把 `bdzl` 减 10，然后跳到攻击配置的
普通受击标签。原攻击的 `jhp`、`hdtime`、`hitx` 和 `yup` 均未缩放，
所以伤害、硬直和击退按普通命中处理。

## 动作时间轴与退出规则

| 标签 | 标签区间 | 实际可见/使用帧 | 行为 |
| --- | ---: | ---: | --- |
| `防御` | 593 | 593 | 一帧进入动作，随后进入保持 |
| `防御2` | 594–604 | 594–600 | 按住时第 594 帧不断回跳保持；松开后播放至第 601 帧回站立 |
| `防住` | 605–616 | 605–613 | 606 帧结算削血；610 帧可按住回 `防御2`；614 帧回站立 |

标签区间按下一标签计算，但第 601、614 帧的脚本会立即跳回 `站立`，所以
不可把完整标签区间都当作表现帧。用于现代表现的最小映射建议为：

```text
defendEnter:  593
defendHold:   594-600 (保持时停留或重置在首帧)
defendHit:    605-613
```

24 张第 593–616 帧 PNG 已稳定导出，均为 `863 × 552`，继续使用已确认的
统一纹理原点 `(197.4, 336.55)`，无需新的图片画布或运行时 SWF 解析。

## hurtbox 来源

`防御2` 第 594 帧放置 `bdmn`，`防住` 第 608 帧再次放置 `bdmn`。两者都
引用 `DefineSprite 2` / `DefineShape 1`，矩阵相同：

```text
scaleX=0.46376038, scaleY=1.2910461
translateX=-65 twip, translateY=-587 twip
```

以 `20 twip = 1 px` 换算，局部轴对齐包围盒约为：

```text
x=-3.25 px, y=-29.35 px, width=30.59 px, height=52.29 px
```

该防御框与 MVP 当前共用 hurtbox 不完全相同。阶段 6B 若追求原版数据形状，
应允许防御状态覆盖 hurtbox；若先保持 MVP 共用 hurtbox，必须明确这是产品
简化而不是原版事实。

## 对现代模型的最小变更建议

现有模型不足以表达防御，但不需要引入通用状态机或能量系统。阶段 6B/6C
最小扩展为：

1. `PlayerInput` 增加持续型 `defend`；回放格式版本递增并逐帧记录该字段；
2. `FighterState` 增加 `defend` 和 `guardHit`（或语义等价的两个阶段）；
3. 攻击配置增加 `guardStrength`（映射 `zl`），防御配置保存阈值 `10`；
4. 防御配置保存 `chipDamageRatio=0.1`、固定反应帧、5 帧水平位移和
   `knockbackY=0`；
5. 命中结算不增加正面检查；`guardStrength > 10` 走普通命中；
6. 状态配置允许防御专用 hurtbox，并将动作表现映射为上述三个帧段；
7. 摘要包含新增状态及相关计时器，继续保证同帧统一结算和确定性。

能量增减是已确认的原版事实，但本轮明确不引入能量系统；阶段 6B 只实现
与当前 HP、状态和位移模型有关的防御闭环。

## 未确认事项与实施边界

- `confirmed`：普通一护和当前主程序命中链的上述结论；不外推到其他角色；
- `confirmed`：特殊模式 `_root.to == true` 会跳过这里的 HP/能量结算，
  但该模式不属于当前 MVP；
- `unknown`：多个同帧攻击重叠时原版枚举顺序的跨运行时稳定性；现代实现
  继续使用既有“先收集、后统一结算”规则；
- 不实现连击、空中攻击、瞬步、技能、能量、援助或第二名角色。

## 阶段 6A 验收

- [x] 防御输入和成立条件有明确证据；
- [x] 正面/背面与空中规则有明确结论；
- [x] 伤害、硬直和击退处理有明确结论；
- [x] 防御动作资源能够稳定定位并逐帧导出；
- [x] 已判断现有模型及其最小扩展；
- [x] 未扩大到其他候选系统。
