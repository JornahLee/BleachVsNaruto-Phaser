# 阶段 4A：一护关键风险取证

取证日期：2026-07-20

## 范围与来源

本次只检查普通形态一护的待机、第一段地面普通攻击和受击，不接入
Phaser，也不导出其他角色或技能。

- SWF：`S死神VS火影2.0/fighter/ichigo.swf`
- SHA-256：`CF1C5EE777AF99173A9F43008F53BE266A00CA175213FB3CD831850F221C3BB3`
- SWF 版本：8，帧率：30 fps
- 工具：JPEXS FFDec 26.2.1
- 主时间轴中的普通形态角色：`DefineSprite 274`，共 907 帧
- 原始脚本、XML 和样本帧位于 `analysis/ichigo/raw/`，不纳入 Git

复核导出：

```powershell
$java = Get-ChildItem .\tools\java -Recurse -Filter java.exe |
  Select-Object -First 1 -ExpandProperty FullName

& $java -jar .\tools\ffdec\ffdec.jar -onerror ignore `
  -export script .\analysis\ichigo\raw\scripts `
  .\S死神VS火影2.0\fighter\ichigo.swf

& $java -jar .\tools\ffdec\ffdec.jar -onerror ignore `
  -swf2xml .\S死神VS火影2.0\fighter\ichigo.swf `
  .\analysis\ichigo\raw\ichigo.xml

& $java -jar .\tools\ffdec\ffdec.jar -onerror ignore `
  -select '274:1-9,146-162,617-629' -selectid 274 `
  -format sprite:png -export sprite `
  .\analysis\ichigo\raw\sample-frames `
  .\S死神VS火影2.0\fighter\ichigo.swf
```

## 三个样本

| 样本 | 时间轴标签 | SWF 帧 | 可见帧数 | 置信度 |
| --- | --- | ---: | ---: | --- |
| 待机 | `站立` | 1–9 | 9 | `confirmed` |
| 地面普通攻击 | `砍1` | 146–157 | 12 | `confirmed` |
| 受击 | `被打` | 617–629 | 13 | `confirmed` |

`砍1` 的标签区间延伸至下一标签前，但第 158 帧脚本立即跳回 `站立`，
因此动作草案只使用 146–157。三个区间均已成功导出为逐帧 PNG。

## 普通攻击数据草案

以动作局部帧从 1 开始计数：

```text
totalFrames: 12
startup:     1–4
active:      5–6
recovery:    7–12
damage:      40
hitstunRaw:  300
knockbackX:  3
knockbackY:  0
hitReaction: "被打"
```

证据：

- `DefineSprite 274` 第 146 帧为 `砍1` 标签；
- 第 147 帧脚本把 `动作` 设为 `1`；
- 第 150 帧放置实例 `k1atm`，第 152 帧移除，所以有效帧为
  SWF 150–151；
- 第 158 帧脚本执行 `gotoAndStop("站立"); play();`；
- 根时间轴脚本 `frame_1/DoAction.as` 中
  `gjl1.k1pw=40`、`k1zl=1`、`k1up=0`、`k1x=3`、
  `k1tm=300`、`k1dz="被打"`。

`damage=40`、水平击退 `3` 和受击反应已确认是原脚本实际字段。
`k1tm=300` 的字段来源已确认，但其消费逻辑按逐帧 `time` 比较，
与字段值量级不一致；在阶段 1 中必须标记为 `provisional`，不得宣称
它是 300 帧或 300 ms 的真实硬直。

## 坐标与判定框

SWF 的几何数据使用 twip，`20 twip = 1 px`。角色容器位置作为逻辑
原点；逐帧显示对象、`bdmn` 和 `k1atm` 的矩阵都相对该原点保存。
因此逻辑位置与视觉偏移可以分开表达：

```ts
worldPosition + frame.visualOffset
worldPosition + frame.hurtbox
worldPosition + frame.hitbox
```

普通攻击的 `k1atm` 引用透明矩形 `DefineShape 1`
（`1319 × 810` twip），放置矩阵为：

```text
scaleX=1.0647125, scaleY=1.9402161
translateX=69 twip, translateY=-1118 twip
```

换算后的局部包围盒约为：

```text
x=3.45 px, y=-55.90 px, width=70.22 px, height=78.58 px
```

`hurtbox` 来源是实例 `bdmn`，同样引用 `DefineSprite 2` /
`DefineShape 1`。例如受击第 619 帧的换算包围盒约为：

```text
x=-13.75 px, y=-29.35 px, width=28.61 px, height=52.29 px
```

这些矩形随朝向在角色原点处水平镜像。阶段 1 可直接使用相对逻辑原点
的轴对齐矩形，不需要角色名称判断。视觉帧的透明边界不能替代
`hitbox`/`hurtbox`。

## 数据模型结论

当前动作配置足以表达三个样本，阶段 1 至少需要：

- 动作总帧数；
- 启动、有效和恢复区间；
- 每帧或每区间的视觉偏移；
- 相对逻辑原点的 `hurtbox`；
- 有效帧上的 `hitbox`；
- 伤害、水平/垂直击退、受击反应和暂定硬直；
- 字段置信度或 `provisional` 标记。

所有事件都能映射到离散模拟帧，坐标也能统一换算为像素。未发现必须按
角色名称分支的结构，因此不需要修改 MVP 的攻击模型。

## 阶段 4B 待办

- [x] 通过命中检测调用链确认 `k1tm` 的设计单位和实际生效规则；
- [x] 校验导出画布中的角色逻辑原点；
- [x] 补齐行走、跳跃、KO 等阶段 4B 规定动作；
- [x] 导出运行时 PNG，并明确水平镜像和像素取整边界。

## 阶段 4B 补充取证

取证日期：2026-07-21

### 必要动作清单

六类表现均来自 `ichigo.swf` 的 `DefineSprite 274`：

| 运行时动作 | 原时间轴标签 | SWF 帧 | 帧数 | 循环 | 置信度 |
| --- | --- | ---: | ---: | --- | --- |
| `idle` | `站立` | 1–9 | 9 | 是 | `confirmed` |
| `walk` | `走` | 10–19 | 10 | 是 | `confirmed` |
| `jump` | `跳` | 40–55 | 16 | 否 | `confirmed` |
| `attack` | `砍1` | 146–157 | 12 | 否 | `confirmed` |
| `hit` | `被打` | 617–629 | 13 | 否 | `confirmed` |
| `ko` | `失败` | 811–840 | 30 | 否 | `provisional` |

`ko` 使用原角色时间轴的“失败”表现作为 MVP 临时画面。它有明确来源，
但尚未在现代战斗状态机中校准播放结束后的停帧位置，因此语义标记为
`provisional`，留给阶段 5 视觉验收。

### 硬直字段调用链

`DefineSprite 2/frame_1/DoAction.as` 的命中检测返回攻击配置中的
`hdtime`，随后明确执行：

```actionscript
_parent.tdtime = _loc2_.hdtime / 1000 * 30;
```

`DefineSprite 274/frame_1/DoAction.as` 在受击更新中每帧递增 `time`，并在
`time >= tdtime` 时恢复播放。因此 `k1tm=300` 的单位是毫秒，在 30 Hz
原版逻辑下换算为 `9` 帧。阶段 1 的 `hitstunFrames` 已由暂定 10 帧收敛
为确认的 9 帧。

### 原点、显示偏移与导出格式

FFDec 导出的 PNG 均为 `863 × 552`，六类动作共享同一导出画布。对应
SVG 的最外层变换在抽样动作上均为：

```text
translate(197.4 px, 336.55 px)
```

因此运行时可以把每张 PNG 的纹理原点固定为 `(197.4, 336.55)`；原
时间轴中每帧显示对象的矩阵已经保留在同尺寸 PNG 内。逻辑世界坐标、
纹理原点和判定框仍是三套独立数据，不以透明像素边界代替判定框。

运行时资源位于 `public/assets/ichigo/frames/DefineSprite_274/`，共 90 张
PNG。动作到帧文件的清洗后映射位于 `src/data/ichigo.ts`。运行时只读取
PNG 和 TypeScript 配置，不解析 SWF。

水平翻转应围绕角色逻辑原点进行。阶段 5 若使用 Phaser 纹理原点，需
使用归一化原点 `(197.4 / 863, 336.55 / 552)`；渲染位置允许亚像素，
判定仍使用战斗内核中的数值坐标，不反向读取渲染后的像素位置。

### 判定与参数状态

- `hurtbox` 来源继续为隐藏实例 `bdmn` / `DefineSprite 2`，来源
  `confirmed`；MVP 使用阶段 4A 抽取的局部矩形。
- `hitbox` 来源为有效帧上的 `k1atm` / `DefineShape 1`，来源和有效帧
  `confirmed`。
- `damage=40`、`hitstun=9 frames @ 30 Hz`、`knockbackX=3`、
  `knockbackY=0` 和反应 `被打` 均为 `confirmed`。
- 原版移动速度和跳跃轨迹不在阶段 4B 的攻击参数取证范围；阶段 5 继续
  使用已通过 MVP-0 的内核数值，只校准动画表现，不宣称其为原版参数。

### 阶段 4B 验收

- [x] 六类必要表现均有明确来源；
- [x] 普通攻击的帧数和有效帧有证据；
- [x] 动画原点和显示偏移可以独立表达；
- [x] `hitbox` 和 `hurtbox` 的来源已确认；
- [x] 伤害、硬直和击退字段已确认；
- [x] 运行时不需要解析 SWF；
- [x] 未扩大到非 MVP 角色和动作。

结论：阶段 4B 闸门通过，可以进入阶段 5。

## 阶段 4A 验收

- [x] 待机、普通攻击和受击均定位到明确来源；
- [x] 普通攻击总帧数和有效帧有直接时间轴证据；
- [x] 原点与显示偏移有可执行的数据表达方案；
- [x] `hitbox`/`hurtbox` 找到可追踪来源和坐标换算；
- [x] 伤害和击退字段已确认，硬直明确标为 `provisional`；
- [x] 已确认当前动作配置足够；
- [x] 未扩大到其他角色、技能或批量资源迁移。

结论：阶段闸门通过，可以进入阶段 1。
