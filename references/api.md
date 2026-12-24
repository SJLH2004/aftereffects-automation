# AE 常用 API 速查与环境

## 环境（本机实测）

- AE 2023（23.5x52）：`C:\Program Files\Adobe\Adobe After Effects 2023\Support Files\`
  - `AfterFX.exe`（GUI，`-r` 投递脚本）
  - `aerender.exe`（无界面渲染）
- ffmpeg：`C:\ffmpeg\bin\ffmpeg.exe`（含 libx264）
- 工作区：`ae_bridge.WORK` 自动选（`C:\Windows\Temp\ae_bridge_work`，纯 ASCII）
- 脚本权限：已开启（`Pref_SCRIPTING_FILE_NETWORK_SECURITY = "1"`）

## 架构

```
Python                                    AE（已运行，或 -noui 拉起）
  | 写 .jsx（纯 ASCII，中文→\uXXXX）
  | subprocess: AfterFX.exe -r xxx.jsx
  |------------------------------>  AE 执行 ExtendScript
  |                                  脚本末写 WORK\*.json（UTF-8）
  |<------------------------------  轮询读回
  | json.loads -> dict

出片：
  Python -> ae_bridge.set_output_module() （在 aep 里挂好输出模块并存盘）
         -> aerender.exe -project x.aep -comp NAME [-s 0 -e 100]
         -> ffmpeg -framerate 25 -i seq_%04d.tif ... out.mp4
```

`AfterFX.exe -r` 驱动的是 AE 实例。`run()` 默认 `noui=True`：AE 没在跑时用 `-noui` 无界面拉起；已在跑则直接投递给现有实例。**不需要任何插件**（与 PR 的 pymiere/CEP 不同）。

## ExtendScript API 速查

```javascript
app.project.items.addComp(name, w, h, pixelAspect, duration, fps)
app.project.items.addFolder(name)
app.project.importFile(importOptions)        // 返回 FootageItem
app.project.save(new File(path))
app.project.renderQueue.items.add(comp)
rqi.outputModule(1).applyTemplate(name)
rqi.outputModule(1).file = new File(path)
rqi.applyTemplate(renderSettingsName)
app.project.renderQueue.render()             // 同步渲染，慎用（会阻塞）

comp.layers.add(footageItem)
comp.layers.addSolid(color[3], name, w, h, aspect, duration)
comp.layers.addText("文本")
comp.layer(i).property("Scale").setValue([x,y,z])
comp.layer(i).property("Position").setValue([x,y])
comp.layer(i).property("Opacity").setValue(0-100)
comp.layer(i).startTime / .inPoint / .outPoint / .duration
comp.numLayers / .width / .height / .frameRate / .duration

foot.width / .height / .frameRate / .duration / .name
typeof JSON !== "undefined"     // 实测为 false，不要依赖；用 ae_bridge 的 __str() 回退
```

## 输出模板名（中文版 AE 实测）

- 可用：`带有 Alpha 的 TIFF 序列 `（末尾有空格）、`多机序列`（实为 PSD 序列）、`无损`、`AIFF 48kHz`
- 失败：`H.264 - 匹配渲染设置 - 15 Mbps`
- 渲染设置：`最佳设置`、`当前设置`、`草图设置`、`多机设置`、`DV 设置`
- 列表：`om.templates` / `rqi.templates`（GBK 编码，读取要 gbk 解码）
