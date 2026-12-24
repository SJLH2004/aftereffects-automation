# aftereffects-automation

**用 Python 驱动本机 After Effects 2023：脚本建合成、加图层、无界面渲染、编码成片。**

**Drive After Effects 2023 from Python — build comps, add layers, render headless and encode — with a bridge that documents every silent failure.**

一个实测过的桥接层 `scripts/ae_bridge.py` + 一份 15 条实测坑清单。没有插件、没有 CEP 面板：`AfterFX.exe -r script.jsx` 投递脚本，脚本写 JSON 回传，`aerender.exe` 出图像序列，ffmpeg 编码。

---

### English overview

A thin, battle-tested bridge between Python and After Effects 2023 on Windows:

- `run(jsx)` — inject a pure-ASCII JSX snippet into a (headless) AE instance; returns whatever the
  script assigns to `RESULT` (the bridge escapes CJK text to `\uXXXX` and falls back to a hand-written
  serializer because AE 2023 has no `JSON` object).
- `set_output_module()` — attach a TIFF/PSD sequence output module and save the project.
- `render()` — call `aerender.exe` without `-output`, so the stored output module is used.
- `encode_seq()` — mux the frame sequence to H.264 mp4 with ffmpeg.

Hard-won boundaries: in-process H.264 export is broken on this box (`\1 / -1610153423`) — export a
sequence and encode with ffmpeg; `aerender` takes `-s / -e` (no `-sframe`, no `-v`); a modal dialog
freezes the whole bridge (it surfaces as a Python timeout).

The 15 pitfalls live in [`references/pitfalls.md`](references/pitfalls.md) — read it before writing JSX.

---

## 这个仓库真正在卖什么

不是「怎么调 API」，而是**那些 API 全部返回成功、结果却是错的**的坑：

- AE 2023 的 ExtendScript **没有 `JSON`**，`JSON.stringify` 抛错被 `catch` 吞掉 → 结果文件为空，Python 侧只表现为超时。
- 注入的 body 里没有 `proj` 变量；`aerender -output` 只改路径不改格式。
- `aerender` 单帧调用 ~20 s 启动开销；一次连续渲 2025 帧 1080p TIFF 只用 3 分 04 秒。

## 快速开始

```bash
cd <skill-dir>
python scripts/ae_bridge.py      # 输出 SELFTEST: PASS
```

```python
from ae_bridge import run, set_output_module, render, encode_seq

r = run('RESULT.items = app.project.numItems;')

set_output_module("片头", om_keyword="TIFF", out_file="<work>/title_[####].tif", save_as="<work>/x.aep")
ok, log = render("<work>/x.aep", comp="片头", start=0, end=199)
encode_seq("<work>/title_%04d.tif", "<work>/title.mp4", fps=25)
```

## 读什么（按需）

| 文件 | 什么时候读 |
|---|---|
| `references/pitfalls.md` | **动手前必读**：15 条实测坑 + 故障排查表 + H.264 证据矩阵 |
| `references/api.md` | 要查 AE ExtendScript API / 环境路径 / 输出模板名时 |
| `references/recipes.md` | 要建合成、导入素材、加中文标题、渲染出片的完整代码模板时 |
| `reference/*.jsx` | 四个可直接投递的最小 JSX 探针（建合成加标题 / 列模板 / 最小探针 / 渲染设置） |

## 环境要求

- Windows + After Effects 2023（路径能被 `ae_bridge.find_ae()` 自动探测到）
- AE → 编辑 → 首选项 → 脚本和表达式 → 勾选「允许脚本写入文件和访问网络」
- 工作目录纯 ASCII（`AEBRIDGE_WORK` 可覆盖）
- ffmpeg 在 PATH 中或显式传路径
- Python 3.9+，仅标准库

## 自检

```bash
python selftest.py
```

不需要 After Effects：脚本编译、SKILL.md 结构、坑清单条数、个人路径扫描。

## 许可

MIT