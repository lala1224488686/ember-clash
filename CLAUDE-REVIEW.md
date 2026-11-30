# Claude 评审记录 — Ember Clash

评审：claude-opus-5-5，经 Sub2API 中转（`sub2api.py codex exec -m claude-opus-5-5`），只读评审。
门槛：Kai 2026-11-28 立规，百分制 ≥90 才提交。

## 第 1 轮 — 74/100（2026-11-30 约 01:35 UTC，未达标）

分项：完整度 21/25、可玩深度 16/20、手感打磨 16/20、画面原创 17/20、代码结构 14/15。
Claude 未能直接看截图（无图片输入），按代码评审；截图由我方在浏览器实测目视验收。

发现的问题与处理：

1. `jumpKick active: 99`——跳踢判定窗过长，几乎无法挥空。已改：`config.js` active 改为 40，并 `fighter.js attackBox()` 增加下落判定——跳踢只在下落阶段（`vy >= 1`）才有判定，上升段挥空，跳入须择时。
2. `Enter` 回标题失效——`frame()` 里 `input.consume('Enter')` 每帧先消耗，`step()` 的 matchEnd 分支再读永远 false。已改：matchEnd 分支改读 `keys.p1Enter`。
3. KO 击飞死算式 `this.facing * 0 + …`——已删。
4. `attackBox()` 死三元 `m.range * (kick ? 1 : 1)`——已改为按角色伸展系数：`moveData()` 里 punch 按 `punchReach`、kick 按 `kickReach` 缩放（Rook 拳 1.12 / Mira 腿 1.15），同时回应了“两角色打法差异太小”的扣分。
5. `random.js` 死导出 `makeBag`——已删。
6. 高/低段拆分建议——未做：需改输入与格挡体系，风险大于收益；`height` 字段保留为招式描述。
7. 跳踢判定框 y 范围——评审自认“按身体相对位置算，实际是对的”，不改。
8. Versus 画面纯黑底——已改：`render.js overlay('versus')` 先画舞台再罩暗层，与标题屏一致。

另：首轮评审后发现 roundEnd 期间败者受击闪白不消退（`step()` 在 roundEnd 分支直接 return，fighter 未更新）——已修：roundEnd 每帧继续跑双方 `update(empty, …)`，败者以本色倒地。截图已按最终代码重截 4 张。

## 第 2 轮 — 86/100（2026-11-30 约 01:50 UTC，未达标）

分项：完整度 24/25、可玩深度 21/25、手感打磨 17/20、画面原创 16/20、代码结构 8/10。
六项修复全部核实正确。剩余问题与处理：

1. 跳踢双重启动隐患——`update()` 里跳跃分支 return 后，底部 air drift 块还有一处 `startMove('jumpKick')`。已删底部那处，只留两条明确路径（空中按 kick、跳+踢同帧），并加注释说明。
2. `endFrame()` 与 `consume` 的时序脆弱——已在 `main.js frame()` 加注释说明顺序与 KeyM 为何在循环外读。
3. `attackBox()` 朝向数学正确但不直观——已加注释说明 min/max 在 facing=-1 时仍正确。
4. P2 血条偏移——评审自查后撤回，无 bug。
5. 平局轮次双方状态未设定——`endRound()` draw 分支已补：双亡则双双 ko、时间平局则双双 idle（注：takeHit 本已在 HP 归零时置 ko，此处为防御性明确）。
6. “必杀沿用踢姿”——评审误读：`render.js poseFor()` 里 special 有独立分支（双臂张开、前倾突进），与 kick/jumpKick 分支分开；第 3 轮已请评审自查。

## 第 3 轮 — 77/100（2026-11-30 约 02:00 UTC，未达标；评审自认“更严”，分项权重也变了）

分项：完整度 18/20、可玩深度 14/20、手感打磨 15/20、画面原创 15/20、代码结构 15/20。
四项第 2 轮修复核实正确。剩余问题与处理：

1. 跳+踢同帧无挥击音效——`update()` 跳跃分支调 `startMove('jumpKick')` 后仍 return `'jump'`。已改：同帧按踢时 return `'swing'`。
2. 跳踢 48 帧锁定是“未注明的设定”——已在 `config.js` jumpKick 行注明：跳踢是承诺性招式，一旦出手骑到落地、恢复前不能再动。
3. 时间平局分支残留 blocking/crouching——`endRound()` draw 分支已清双方 blocking/crouching；`resetRound()` 也补全：blocking、crouching、onGround 全部复位。
4. `input.js` 双集合脆弱——评审自认“当前代码无实际 bug”，仅为结构意见；不改。
5. KO 姿势沿用死亡瞬间的关节——`render.js poseFor()` 已加独立 `'ko'` 分支：双臂垂放、双腿微屈的瘫软姿势。
6. 缺 mixup 机制（格挡永远正确）——已加**投技**：`config.js` 新增 `THROW_DAMAGE=8`、`THROW_RANGE=54`；`fighter.js takeHit()`：格挡中、54px 内吃到的拳判定为投技，不可格挡、1.6 倍击飞、kind `'throw'`；`main.js` 给 THROW! 飘字与橙色爆裂；README 已写明规则。AI 走位近身拳自然也会触发投技。
7. “必杀沿用踢姿”——第 3 轮评审已自查：special 在 `poseFor()` 有独立分支，此说不成立。

## 第 4 轮 — （待填）
