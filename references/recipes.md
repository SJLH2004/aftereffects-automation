# AE 自动化用法模板（实测通过）

## 1. 三步验证

```bash
# 进入本 skill 目录后执行
cd <skill-dir>
python scripts/ae_bridge.py
```

输出 `SELFTEST: PASS` 即可。它会自动探测 AE 路径、检查进程、建合成、回传 JSON。
若 `AE 运行中: False` → 先手动打开 AE。若卡住超时 → **AE 弹了模态框**，去点掉再重跑。

## 2. 执行任意 jsx 片段

```python
from ae_bridge import run

r = run("""
var proj = app.project;
var comp = proj.items.addComp("片头", 1920, 1080, 1.0, 8, 25);
var t = comp.layers.addText("奉陪到底");     // 中文会自动转义，直接写
RESULT.comp = comp.name;
RESULT.layers = comp.numLayers;
""")
print(r)   # {'comp': '片头', 'layers': 1, ...}
```

规则：
- 给 `RESULT` 赋值 = 回传给 Python 的数据。
- 报错自动进 `RESULT.__error`，不会静默。
- 中文直接写（`run()` 内部 `cjk_escape` 转义），但只能在字符串字面量里。
- 超时默认 180s；导入几百 MB 素材时给 `timeout=300`。

## 3. 导入素材 + 建合成 + 加中文标题

```python
r = run("""
var io = new ImportOptions(new File("<work>/clip.mp4"));  // 路径必须 ASCII
io.importAs = ImportAsType.FOOTAGE;
var foot = app.project.importFile(io);
var comp = app.project.items.addComp("A", 1920, 1080, 1.0, 8, 25);
var L = comp.layers.add(foot);
L.property("Scale").setValue([1920/foot.width*100, 1080/foot.height*100, 100]);
var T = comp.layers.addText("奉陪到底");
var td = T.property("Source Text").value;
td.fontSize = 120; td.font = "SimHei"; td.fillColor = [1,1,1];
T.property("Source Text").setValue(td);
app.project.save(new File("<work>/x.aep"));
RESULT.ok = true;
""")
```

注意：素材**先复制成 ASCII 路径**再导入。`<work>` 用 `ae_bridge.WORK` 或自建 ASCII 目录。

## 4. 渲染出片（标准两步 + 编码）

```python
from ae_bridge import set_output_module, render, encode_seq

# 1) 在 aep 里挂好输出模块（TIFF 序列 + 最佳设置）并存盘
set_output_module("片头", om_keyword="TIFF",
                  out_file="<work>/out/title_[####].tif",
                  save_as="<work>/x.aep")

# 2) 无界面渲染（可指定帧范围）
ok, log = render("<work>/x.aep", comp="片头", start=0, end=199)

# 3) 编码成片
encode_seq("<work>/out/title_%04d.tif", "<work>/out/title.mp4", fps=25)
```
