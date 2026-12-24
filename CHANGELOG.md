# Changelog

## v1.0.0 — 2026-12-24

首次公开。

- **桥接层 `scripts/ae_bridge.py`**：`run()` 注入纯 ASCII JSX（自动 `\uXXXX` 转义中文、内置 `__str()` 序列化回退）、`set_output_module()`、`render()`、`encode_seq()`。
- **15 条实测坑**（`references/pitfalls.md`）：H.264 进程内导出损坏的证据矩阵、`aerender` 参数、模态框挂死、`JSON` 未定义、GBK/UTF-8、输出模板名等；含 12–15：`ae_bridge.run()` 无 `proj` 变量、注入文本转义顺序、`aerender` 启动开销实测、大脚本构建耗时。
- **`references/api.md`**：ExtendScript API 速查、输出模板名（中文版 AE）、环境路径。
- **`references/recipes.md`**：三步验证、执行 jsx、导入素材+建合成+中文标题、渲染出片模板。
- **`reference/*.jsx`**：四个最小探针脚本。