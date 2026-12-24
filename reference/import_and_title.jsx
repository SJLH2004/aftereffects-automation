// AELINK real-footage test: import clip.mp4 -> build comp -> add CN title -> save aep
// ASCII only. CJK text uses \uXXXX escapes.
var RES = {
    ok: false, clip: "", dur: 0, w: 0, h: 0, fps: 0,
    comp: "", compW: 0, compH: 0, compDur: 0, layers: 0, title: "", error: ""
};

function jesc(s) {
    var out = "", i, c, code, h;
    for (i = 0; i < s.length; i++) {
        c = s.charAt(i); code = s.charCodeAt(i);
        if (c === '"') { out += '\\"'; }
        else if (c === '\\') { out += '\\\\'; }
        else if (code < 32) { out += ' '; }
        else if (code > 126) { h = code.toString(16); while (h.length < 4) { h = '0' + h; } out += '\\u' + h; }
        else { out += c; }
    }
    return out;
}
function writeResult(o) {
    var f = new File("C:/aelink/real_test_result.json");
    f.open("w");
    f.write('{"ok":' + o.ok + ',"clip":"' + jesc(o.clip) + '","dur":' + o.dur +
            ',"w":' + o.w + ',"h":' + o.h + ',"fps":' + o.fps +
            ',"comp":"' + jesc(o.comp) + '","compW":' + o.compW + ',"compH":' + o.compH +
            ',"compDur":' + o.compDur + ',"layers":' + o.layers +
            ',"title":"' + jesc(o.title) + '","error":"' + jesc(o.error) + '"}');
    f.close();
}

try {
    var proj = app.project;
    var io = new ImportOptions(new File("C:/aelink/clip.mp4"));
    io.importAs = ImportAsType.FOOTAGE;
    var foot = proj.importFile(io);
    if (!foot) { throw new Error("import returned null"); }

    RES.clip = foot.name;
    RES.dur = foot.duration;
    var src = foot.mainSource;
    if (src) {
        try { RES.w = src.width; } catch (e1) { }
        try { RES.h = src.height; } catch (e2) { }
        try { RES.fps = src.frameRate; } catch (e3) { }
    }

    var cw = 1920, ch = 1080, fps = 25, cdur = 8;
    var comp = proj.items.addComp("AELINK_REAL", cw, ch, 1.0, cdur, fps);
    RES.comp = comp.name; RES.compW = cw; RES.compH = ch; RES.compDur = cdur;

    var vLayer = comp.layers.add(foot);
    // scale footage to fill 1920x1080 frame
    if (vLayer.width > 0 && vLayer.height > 0) {
        var sx = (cw / vLayer.width) * 100;
        var sy = (ch / vLayer.height) * 100;
        vLayer.property("Scale").setValue([sx, sy, 100]);
    }

    var titleText = "\u5949\u966A\u5230\u5E95"; // 奉陪到底
    var tLayer = comp.layers.addText(titleText);
    tLayer.property("Source Text").setValue(titleText);
    var td = tLayer.property("Source Text").value;
    td.fontSize = 120;
    td.font = "SimHei";
    td.fillColor = [1, 1, 1];
    td.justification = ParagraphJustification.CENTER_JUSTIFY;
    tLayer.property("Source Text").setValue(td);
    RES.title = titleText;

    RES.layers = comp.numLayers;
    proj.save(new File("C:/aelink/aelink_real.aep"));
    RES.ok = true;
} catch (e) {
    RES.error = String(e);
}
try { writeResult(RES); } catch (e9) { }
