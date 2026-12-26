#!/usr/bin/env python3
"""Bake CAD parts into the compact JSON that <fui-gimbal> draws.

    pip install numpy fast-simplification
    python3 tools/bake-model.py parts.json out.json

parts.json (paths are relative to it):
    {
      "shapes":    {"port": {"stl": "port.stl", "triangles": 3000}, ...},
      "instances": [["port", "port0", [16 numbers: column-major placement matrix]], ...]
    }

Each instance names a shape and the moving group it belongs to. The groups are listed in src/objects/gimbal-motion.js:
fix outer inner core arm shA shB tr0 tr1 pin0 pin1 port0 port1 port2 port3. STL files are binary, in millimetres, in the
part's own axes. Each shape is simplified to its triangle budget, given crease-aware normals, and its feature edges are
traced into line segments for the ink drawing.

assets/models/gimbal.json was baked this way from the CAD model "Gyroscopic stabilizer core MK-VIII".
"""
import base64
import json
import sys
from collections import defaultdict
from pathlib import Path

import fast_simplification as fs
import numpy as np

CREASE = 28  # degrees between faces before an edge counts as a feature line
sys.setrecursionlimit(9000)


def load(path):
    """Binary STL to welded vertices and triangles."""
    raw = np.fromfile(path, dtype=np.dtype([("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")]), offset=84)
    verts, inv = np.unique(np.round(raw["v"].reshape(-1, 3), 3), axis=0, return_inverse=True)
    t = inv.reshape(-1, 3)
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    return verts.astype(np.float32), t.astype(np.int32)


def face_normals(v, t):
    """Area-weighted face normals, and the same as unit vectors."""
    c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    return c, c / np.maximum(np.linalg.norm(c, axis=1, keepdims=True), 1e-12)


def feature_edges(v, t):
    """Edges whose two faces meet at more than CREASE degrees."""
    _, n = face_normals(v, t)
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), axis=1)
    f = np.tile(np.arange(len(t)), 3)
    order = np.lexsort((e[:, 1], e[:, 0]))
    e, f = e[order], f[order]
    i = np.nonzero((e[1:] == e[:-1]).all(1))[0]
    return e[i[(n[f[i]] * n[f[i + 1]]).sum(1) < np.cos(np.radians(CREASE))]]


def trace(v, edges, tol=0.12):
    """Join edges into runs, then drop points that sit within tol mm of a straight line."""
    near = defaultdict(list)
    for i, (a, b) in enumerate(edges):
        near[a].append((b, i))
        near[b].append((a, i))
    used, out = np.zeros(len(edges), bool), []

    def walk(a, b, i):
        run = [a, b]
        used[i] = True
        while len(near[run[-1]]) == 2:
            step = [x for x in near[run[-1]] if not used[x[1]]]
            if not step:
                break
            used[step[0][1]] = True
            run.append(step[0][0])
        return run

    def thin(p):
        if len(p) < 3:
            return p
        a, ab, q = v[p[0]], v[p[-1]] - v[p[0]], v[p]
        length = np.linalg.norm(ab)
        d = np.linalg.norm(np.cross(q - a, ab), axis=1) / length if length > 1e-6 else np.linalg.norm(q - a, axis=1)
        k = int(d.argmax())
        if d[k] < tol:
            return [p[0], p[-1]]
        k = max(1, min(len(p) - 2, k))
        return thin(p[: k + 1])[:-1] + thin(p[k:])

    starts = [(a, b, i) for i, (a, b) in enumerate(edges) if len(near[a]) != 2]
    starts += [(b, a, i) for i, (a, b) in enumerate(edges) if len(near[b]) != 2]
    starts += [(a, b, i) for i, (a, b) in enumerate(edges)]  # closed loops have no end to start from
    for a, b, i in starts:
        if not used[i]:
            p = thin(walk(a, b, i))
            out += list(zip(p, p[1:]))
    return np.array(out, dtype=int).reshape(-1, 2)


def pack(a, scale, kind):
    return base64.b64encode(np.round(np.asarray(a) * scale).astype(kind).tobytes()).decode()


def bake(path, budget):
    v, t = load(path)
    lines = v[trace(v, feature_edges(v, t))].reshape(-1, 3)
    if len(t) > budget:
        v, t = fs.simplify(v, t, target_count=budget, agg=5)
    weighted, unit = face_normals(v, t)
    around = [[] for _ in v]
    for i, tri in enumerate(t):
        for a in tri:
            around[a].append(i)
    seen, pos, nor, idx = {}, [], [], []
    for i, tri in enumerate(t):
        for a in tri:
            n = weighted[[j for j in around[a] if unit[j] @ unit[i] > 0.8]].sum(0)
            n = n / max(np.linalg.norm(n), 1e-12)
            key = (int(a), *np.round(n * 20).astype(int))
            if key not in seen:
                seen[key] = len(pos)
                pos.append(v[a])
                nor.append(n)
            idx.append(seen[key])
    if len(pos) > 65535:
        raise SystemExit(f"{path}: too many vertices, lower its triangle budget")
    return {"p": pack(pos, 100, "<i2"), "n": pack(nor, 127, "i1"), "i": pack(idx, 1, "<u2"), "l": pack(lines, 100, "<i2")}


def main():
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    src = Path(sys.argv[1])
    spec = json.loads(src.read_text())
    geo = {}
    for name, s in spec["shapes"].items():
        geo[name] = bake(src.parent / s["stl"], s.get("triangles", 700))
        print(name, "done")
    Path(sys.argv[2]).write_text(json.dumps({"geo": geo, "inst": spec["instances"]}, separators=(",", ":")))


if __name__ == "__main__":
    main()
