// AE 自动化最小验证脚本（全部 ASCII，避免 ExtendScript 编码问题）
// 用途：建合成 -> 加纯色层 -> 把结果写成 JSON 落盘 -> Python 读取，验证闭环
var OUT = "C:/aelink/probe_result.json";

function esc(s) {
    s = String(s);
    return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}
function toJson(o) {
    var parts = [], k;
    for (k in o) {
        if (!o.hasOwnProperty(k)) { continue; }
        var v = o[k];
        if (typeof v === "string") { parts.push('"' + k + '":"' + esc(v) + '"'); }
        else if (typeof v === "number") { parts.push('"' + k + '":' + v); }
        else if (typeof v === "boolean") { parts.push('"' + k + '":' + (v ? "true" : "false")); }
        else { parts.push('"' + k + '":"' + esc(String(v)) + '"'); }
    }
    return "{" + parts.join(",") + "}";
}

var r = { ok: false };
try {
    var proj = app.project;
    if (!proj) { throw new Error("no project open"); }

    // 建一个 1920x1080 / 25fps / 5 秒的合成
    var comp = proj.items.addComp("AELINK_PROBE", 1920, 1080, 1.0, 5.0, 25);
    // 加一个纯色层
    var solid = comp.layers.addSolid([0.2, 0.4, 0.8], "probe_solid", 1920, 1080, 1.0, 5.0);
    // 加一个文字层，验证文字层也能脚本化（做信息卡要用）
    var txt = comp.layers.addText("AELINK");
    var td = txt.property("Source Text").value;
    td.fontSize = 120;
    txt.property("Source Text").setValue(td);

    r.ok = true;
    r.aeVersion = app.version;
    r.compName = comp.name;
    r.width = comp.width;
    r.height = comp.height;
    r.duration = comp.duration;
    r.frameRate = comp.frameRate;
    r.numLayers = comp.numLayers;
    r.solidName = solid.name;
    r.textContent = "AELINK";
    r.projectNumItems = proj.numItems;
    r.hasJSON = (typeof JSON !== "undefined" && typeof JSON.stringify === "function");
} catch (e) {
    r.ok = false;
    r.error = String(e);
    r.line = e.line ? e.line : -1;
}

try {
    var f = new File(OUT);
    f.open("w");
    f.write(toJson(r));
    f.close();
} catch (e2) {
    // 写文件失败说明脚本权限没开，把错误写到另一个地方也没用，只能靠返回值
}

r;
