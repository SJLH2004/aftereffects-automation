---
name: aftereffects-automation
description: 'After Effects 2023 底层自动化桥（Python↔JSX、ae_bridge.py、aerender 无界面渲染、ffmpeg 编码）。触发词：脚本控制 AE、执行 jsx 片段、aerender 批量渲染、探测输出模块。输入：jsx 片段或合成配置；输出：RESULT 回传与渲染文件。边界：从零 MG 动画走 ae-mg-animation-kit、改模板与验收走 ae-template-retrofit-kit；本技能为两者底层依赖与唯一 ae_bridge.py 权威副本。'
---

# After Effects 2023 自动化

## 结论先行

| 能做 | 方式 |
|---|---|
| 脚本驱动 AE（建合成 / 文字 / 导入素材 / 保存 aep） | `AfterFX.exe -r script.jsx` |
| 结果回传 Python | JSX 写 JSON 到磁盘 |
| 无界面批量渲染 | `aerender.exe` → 图像序列 |
| 序列编码 mp4 | ffmpeg |

**做不到 / 别重试**

- **AE 进程内 H.264 直出**：`错误代码 \1 / -1610153423`（导出链损坏）。走 AVI / TIFF 序列 + ffmpeg；或 AE 保存后 AME 手动「添加合成」出 H.264。
- `.jsx` 里直接写中文：必须转义成 `\uXXXX`（`ae_bridge.run()` 自动做）。
- `aerender` 的 `-sframe / -eframe` 不存在（用 `-s / -e`）；`-v 5` 会报错。
- `JSON` 对象在 AE 2023 可能未定义 → 用 ae_bridge 内置 `__str()` 回退，别自己写 JSON。

## 前置（一次性）

- AE → 编辑 → 首选项 → 脚本和表达式 → 勾选「允许脚本写入文件和访问网络」。
- 工作目录必须**纯 ASCII**：`ae_bridge.WORK` 自动选（`AEBRIDGE_WORK` 可覆盖）。
- 大文件导入给 `timeout=300`；AE 弹任何模态框都会让脚本挂住（Python 端表现为超时）。

## 三步验证

```bash
python scripts/ae_bridge.py    # 输出 SELFTEST: PASS
```

## 用法速查

```python
from ae_bridge import run, set_output_module, render, encode_seq

# 执行 jsx 片段；写 RESULT 回传，报错进 RESULT.__error
r = run('RESULT.items = app.project.numItems;')

# 渲染出片（标准两步 + 编码）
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

## 关键规则

1. jsx 纯 ASCII（中文 `\uXXXX`）；写盘 `encoding="UTF-8"`；读结果 utf-8 → gbk 兜底。
2. 渲染前清空渲染队列；`aerender` 不带 `-output`（用 aep 里存好的输出模块）。
3. 序列命名：AE 侧写 `[####]`，ffmpeg 侧用 `%04d`。
4. 输出模板名是中文（中文版 AE），可从 `om.templates` 列出来确认。
