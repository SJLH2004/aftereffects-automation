# AE 自动化坑清单与故障排查（实测）

## 一、做不到 / 别重试

### AE 进程内 H.264 直出 ❌
`错误代码 \1 / -1610153423`。2026-10-11 定位：坏的只是 **AE 进程内**的 `ExporterMPEG4.prm` 导出链。

| 尝试 | 结果 |
|---|---|
| aerender + H.264 模板 | ❌ |
| GUI 内渲染 | ❌（同样弹 `\1`） |
| GPU(CUDA) / `gpuAccelType=SOFTWARE` / `-mfr OFF` / 有无音轨 | ❌ |
| AVI 容器（`使用 Alpha 无损耗` 模板） | ✅（rawvideo 1920x1080） |
| TIFF 序列 / PSD 序列 | ✅ |
| AME 侧 H.264（手动 AE→AME 动态链接） | ✅（3840x2160 H.264+AAC 完整） |
| AME 脚本 `exportItem()` | 静默失败（等 482s 无产物），原因未明，别依赖 |

**出片标准路线**：AE 保存 aep → AME 手动「添加 After Effects 合成」→ H.264；或 AE 出 AVI/TIFF 序列 → ffmpeg 编码 H.264。

**❌ `renderQueue.queueInAME(true)` 本机不通**：API 返回成功但不抛错，AME 队列里不出现任务（投递静默丢失）。已排除 AME 未运行、项目未保存、素材缺失、DL 通道。最可能根因：AE 23.5 与 AME 23.2 版本不匹配。**兜底**：AVI / TIFF 序列 + ffmpeg。

### 其它别重试的
- `.jsx` 里直接写中文 → 乱码；必须 `\uXXXX`（`ae_bridge.run()` 自动做，手写 jsx 要自己转）。
- `aerender -sframe / -eframe` 不存在 → 用 `-s / -e`（含端点）。
- `aerender -v 5` → `Bad value for -verbose`，别加。

## 二、15 条实测坑

1. **jsx 必须纯 ASCII** —— 中文用 `\uXXXX`。写文件用 `encoding="ascii"`。
2. **写 JSON 必须 `f.encoding = "UTF-8"`** —— 默认按 GBK 写，Python 读会 `UnicodeDecodeError: 0xb6`。读取端也要 utf-8 → gbk 兜底。
3. **不要假设 `JSON` 对象存在** —— AE 2023 (23.5) 上 `JSON.stringify` 抛 `"JSON"未定义`。写盘外面包了 `catch(e2){}`，失败会被**静默吞掉**：文件被创建但内容为空，Python 侧只表现为"等不到结果"超时。**做法**：模板已内置 `__str()` 回退（优先 JSON，无 JSON 时手工序列化）。手工序列化时 `undefined` 一律跳过。
4. **读素材尺寸用 `foot.width/height/frameRate`**，不是 `foot.mainSource.width`（后者 undefined）。
5. **`FootageItem.duration`** 单位是秒。
6. **渲染前清空渲染队列**：`while (rq.numItems>0) rq.item(rq.numItems).remove();` 否则叠加渲染旧任务。
7. **aerender 不带 `-output` 就用 aep 里存的 OM 和路径** —— 最稳。带 `-output` 只改路径不改格式（曾因此输出成 `frame.mp4` 然后 H.264 失败）。
8. **AE 弹任何模态框都会让脚本挂住**，表现为 Python 端超时。去点掉。
9. **大文件导入（>200MB）AE 主线程卡 1–2 分钟**，超时给到 300s。
10. **输出模块模板名是中文**（中文版 AE）。已知可用：`带有 Alpha 的 TIFF 序列 `（注意末尾空格）、`多机序列`（实为 PSD 序列）、`H.264 - 匹配渲染设置 - 15 Mbps`（失败）、`无损`、仅音频 `AIFF 48kHz`。渲染设置模板：`最佳设置`、`当前设置`、`草图设置`、`多机设置`、`DV 设置`。列模板：`om.templates` / `rqi.templates`（结果是 GBK，读取要 gbk 解码）。
11. **序列命名 `[####]`** 在 AE 侧写，ffmpeg 侧用 `%04d`。
12. **`ae_bridge.run()` 注入的 body 里没有 `proj` 变量**（TEMPLATE 没定义）——脚本首行自写 `var proj = app.project;`。只读探测已有工程时：`app.open(new File("X.aep")); var pr = app.project;`（**不要**在探测脚本里 `proj.save()`，否则会覆盖）。
13. **注入文本的转义顺序**：先 `s.replace("\\","\\\\")` 再 `s.replace("\r","\\r").replace("\n","\\n")`；Python 侧竖排/多行要用真 `"\r".join(chars)`。反了或没做，AE 里就显示字面 `\r`。
14. **aerender 的启动开销 ~20 s/次**：单帧调用 20 s，但一次调用连续渲 2025 帧 1920×1080 TIFF 仅 3 分 04 秒（~11 fps，15.7 GB）。抽帧 QA 尽量一次性渲多帧；整段出片一次渲完，绝不逐帧调用。TIFF 序列体积大，交片后可按需删。
15. **大脚本构建耗时随层数增长**：空壳首建 ~2 min、满层（~600 层）3.5–5 min。PowerShell 等前台命令上限 300 s，务必**后台运行 + 日志重定向 + 轮询 aep 的 LastWriteTime / AfterFX 进程**。

## 三、故障排查表

| 现象 | 原因 / 处理 |
|---|---|
| Python 卡住直到超时 | AE 弹出模态框（导入错误、覆盖确认等），去点掉 |
| 结果文件为空 / 一直等不到结果 | 很可能是 `JSON` 对象不存在，写盘被 `catch` 吞掉。用 `ae_bridge` 模板内置 `__str()` 回退（已自动处理） |
| 结果 JSON 出现 `undefined` | 属性名写错。序列化时 `undefined` 一律跳过 |
| `UnicodeDecodeError: 0xb6` | 结果文件是 GBK，用 gbk 兜底读；或确认写了 `f.encoding="UTF-8"` |
| aerender 报 `SYNTAX ERROR: Illegal argument flag` | 用了 `-sframe`；改成 `-s` |
| aerender 报 `Bad value for -verbose` | 去掉 `-v` |
| `-1610153423 / 错误代码：\1` | MPEG4/H.264 导出链损坏（GUI 内渲染也报）→ AVI 或序列 + ffmpeg；根治需 CC 修复安装 |
| AE 渲染启动后 Python 超时、无结果 JSON | 渲染报错弹了模态框（如 `\1`），去 AE 点掉「确定」 |
| `AfterFX.exe -r` 无反应 | AE 没启动，或脚本权限没开 |
| 合成里画面糊 | 代理素材是 1024×540，放大到 1080p 会糊；成片阶段换原片 |
