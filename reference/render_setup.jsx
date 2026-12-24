// AELINK render setup - ASCII only (no literal CJK in this file)
// Purpose: put a PNG-sequence output module on AELINK_PROBE comp, save aep.
var RES = { ok: false, comp: "", omTemplate: "", rsTemplate: "", outFile: "", rqItems: 0, error: "" };

function jesc(s) {
    var out = "", i, c, code, h;
    for (i = 0; i < s.length; i++) {
        c = s.charAt(i);
        code = s.charCodeAt(i);
        if (c === '"') { out += '\\"'; }
        else if (c === '\\') { out += '\\\\'; }
        else if (c === '\n') { out += '\\n'; }
        else if (c === '\r') { out += '\\r'; }
        else if (code < 32) { out += ' '; }
        else if (code > 126) {
            h = code.toString(16);
            while (h.length < 4) { h = '0' + h; }
            out += '\\u' + h;
        } else { out += c; }
    }
    return out;
}

function writeResult(obj) {
    var f = new File("C:/aelink/render_setup_result.json");
    f.open("w");
    f.write('{"ok":' + obj.ok + ',');
    f.write('"comp":"' + jesc(obj.comp) + '",');
    f.write('"omTemplate":"' + jesc(obj.omTemplate) + '",');
    f.write('"rsTemplate":"' + jesc(obj.rsTemplate) + '",');
    f.write('"outFile":"' + jesc(obj.outFile) + '",');
    f.write('"rqItems":' + obj.rqItems + ',');
    f.write('"error":"' + jesc(obj.error) + '"}');
    f.close();
}

try {
    var proj = app.project;
    if (!proj) { throw new Error("no project"); }

    var comp = null, i, it;
    for (i = 1; i <= proj.numItems; i++) {
        it = proj.item(i);
        if (it instanceof CompItem && it.name === "AELINK_PROBE") { comp = it; break; }
    }
    if (!comp) {
        // rebuild a minimal comp if the earlier one is gone
        comp = proj.items.addComp("AELINK_PROBE", 1920, 1080, 1.0, 5, 25);
        comp.layers.addSolid([0.2, 0.4, 0.8], "probe_solid", 1920, 1080, 1.0, 5);
    }
    RES.comp = comp.name;

    var rq = proj.renderQueue;
    while (rq.numItems > 0) { rq.item(rq.numItems).remove(); }

    var rqi = rq.items.add(comp);
    var om = rqi.outputModule(1);

    // preferred output module templates, matched by unicode-escaped substrings
    // "多机序列" = Multi-Machine Sequence (PNG seq), "TIFF" fallback
    var want = ["\u591A\u673A\u5E8F\u5217", "TIFF", "PNG"];
    var names = om.templates;
    var picked = "", t, w;
    for (w = 0; w < want.length && picked === ""; w++) {
        for (t = 0; t < names.length; t++) {
            if (names[t].indexOf(want[w]) >= 0 && names[t].indexOf("_HIDDEN") < 0) {
                picked = names[t];
                break;
            }
        }
    }
    if (picked === "") { picked = names[0]; }
    om.applyTemplate(picked);
    RES.omTemplate = picked;

    // render settings: prefer best settings ("最佳设置")
    var rsNames = rqi.templates;
    var rsPicked = "", s;
    for (s = 0; s < rsNames.length; s++) {
        if (rsNames[s].indexOf("\u6700\u4F73") >= 0) { rsPicked = rsNames[s]; break; }  // 最佳
    }
    if (rsPicked !== "") { rqi.applyTemplate(rsPicked); }
    RES.rsTemplate = rsPicked;

    var outF = new File("C:/aelink/out/probe_[####].png");
    om.file = outF;
    RES.outFile = outF.fsName;

    rqi.render = true;
    RES.rqItems = rq.numItems;

    proj.save(new File("C:/aelink/aelink_probe.aep"));
    RES.ok = true;
} catch (e) {
    RES.error = String(e);
}

try { writeResult(RES); } catch (e2) { }
