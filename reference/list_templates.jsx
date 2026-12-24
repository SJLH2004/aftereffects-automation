// 用官方 API 直接列出本机 AE 的输出模块模板 / 渲染设置模板名
var OUT = "C:/aelink/templates_result.json";

var omList = [], rsList = [];
var err = "";
try {
  var proj = app.project;
  var comp = null;
  for (var i = 1; i <= proj.numItems; i++) {
    if (proj.item(i) instanceof CompItem) { comp = proj.item(i); break; }
  }
  if (comp) {
    var rq = proj.renderQueue;
    var it = rq.items.add(comp);
    var om = it.outputModule(1);

    try {
      var t = om.templates;
      for (var a = 0; a < t.length; a++) { omList.push(String(t[a])); }
    } catch (e1) { err += "OM:" + String(e1) + "; "; }

    try {
      var s = it.templates;
      for (var b = 0; b < s.length; b++) { rsList.push(String(s[b])); }
    } catch (e2) { err += "RS:" + String(e2) + "; "; }

    try { it.remove(); } catch (e3) {}
  }
} catch (e4) { err += String(e4); }

var r = { ok: true, outputModules: omList, renderSettings: rsList, error: err };
try {
  var f = new File(OUT);
  f.encoding = "UTF-8";
  f.open("w");
  if (typeof JSON !== "undefined" && typeof JSON.stringify === "function") {
    f.write(JSON.stringify(r));
  } else {
    // ExtendScript 是 ES3，JSON 不保证存在（AE 2023 实测抛 "JSON 未定义"）
    var parts = [], k2;
    for (k2 in r) {
      parts.push(k2 + ":" + (typeof r[k2] === "string"
        ? "\"" + String(r[k2]).replace(/\\/g, "\\\\").replace(/"/g, "\\\"") + "\""
        : String(r[k2])));
    }
    f.write("{" + parts.join(",") + "}");
  }
  f.close();
} catch (e5) {}
r;
