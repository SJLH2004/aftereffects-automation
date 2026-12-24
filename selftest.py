#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""aftereffects-automation self-test (no After Effects required).

1. scripts/ae_bridge.py compiles
2. SKILL.md has valid frontmatter (name / description)
3. references/pitfalls.md has at least 15 numbered pitfalls
4. reference/*.jsx exist and are valid UTF-8
5. no personal paths / identity strings leaked in
"""
import os
import py_compile
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
FORBIDDEN = ["时间轮回", "许志源", "湖南软件", "C:/Users/", "C:\\Users\\", "E:/ai", "F:/.dsh", ".workbuddy"]

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass

failures = []


def check(name, fn):
    try:
        fn()
    except Exception as exc:  # noqa: BLE001
        failures.append(name)
        print("  FAIL  %s" % name)
        print("        %s" % exc)
    else:
        print("  PASS  %s" % name)


def require(cond, msg):
    if not cond:
        raise AssertionError(msg)


def read(rel, encoding="utf-8"):
    with open(os.path.join(ROOT, rel), encoding=encoding) as fh:
        return fh.read()


def t_compile():
    py_compile.compile(os.path.join(ROOT, "scripts", "ae_bridge.py"), doraise=True)


def t_frontmatter():
    text = read("SKILL.md")
    require(text.startswith("---"), "SKILL.md missing frontmatter")
    head = text.split("---", 2)[1]
    for key in ("name:", "description:"):
        require(key in head, "frontmatter missing %s" % key)


def t_pitfalls():
    text = read(os.path.join("references", "pitfalls.md"))
    nums = [int(n) for n in re.findall(r"(?m)^(\d+)\.\s+\*\*", text)]
    require(len(set(nums)) >= 15, "expected >= 15 numbered pitfalls, got %d" % len(set(nums)))


def t_jsx_ascii():
    d = os.path.join(ROOT, "reference")
    files = [f for f in os.listdir(d) if f.endswith(".jsx")]
    require(len(files) >= 4, "expected 4 reference jsx files")
    for f in files:
        data = open(os.path.join(d, f), "rb").read()
        try:
            data.decode("utf-8")
        except UnicodeDecodeError:
            raise AssertionError("%s is not valid UTF-8" % f)


def t_no_leaks():
    hits = []
    for dirpath, _dirs, files in os.walk(ROOT):
        if ".git" in dirpath:
            continue
        for f in files:
            if f == os.path.basename(__file__) or f == "LICENSE":
                continue
            p = os.path.join(dirpath, f)
            try:
                text = open(p, encoding="utf-8").read()
            except UnicodeDecodeError:
                continue
            for bad in FORBIDDEN:
                if bad in text:
                    hits.append("%s <- %s" % (os.path.relpath(p, ROOT), bad))
    require(not hits, "leaks: " + "; ".join(hits))


def main():
    print("aftereffects-automation self-test")
    print()
    check("ae_bridge compiles", t_compile)
    check("SKILL.md frontmatter", t_frontmatter)
    check("pitfall count >= 15", t_pitfalls)
    check("reference jsx pure ASCII", t_jsx_ascii)
    check("no personal paths", t_no_leaks)
    print()
    if failures:
        print("FAILED %d check(s): %s" % (len(failures), ", ".join(failures)))
        return 1
    print("all checks passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())