"""Strip animation channels that stay constant at the node's rest value (e.g. scale=1 or the
rest translation of non-root bones) and repack the binary buffer. Pure python, no Blender.
three.js restores untracked properties to their rest value, so playback is unchanged.
Usage: python glb_compact.py file.glb [file2.glb ...]
"""
import json, struct, sys

NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
CT = {5126: ('f', 4), 5125: ('I', 4), 5123: ('H', 2), 5121: ('B', 1), 5122: ('h', 2), 5120: ('b', 1)}


def load(path):
    b = open(path, 'rb').read()
    assert b[:4] == b'glTF'
    off = 12; js = None; bin_ = b''
    while off < len(b):
        ln, typ = struct.unpack_from('<II', b, off); off += 8
        chunk = b[off:off + ln]; off += ln
        if typ == 0x4E4F534A: js = json.loads(chunk)
        elif typ == 0x004E4942: bin_ = chunk
    return js, bin_


def read_acc(js, bin_, ai):
    a = js['accessors'][ai]; bv = js['bufferViews'][a['bufferView']]
    fmt, sz = CT[a['componentType']]; n = NC[a['type']]
    st = bv.get('byteStride', sz * n)
    base = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    return [struct.unpack_from('<' + fmt * n, bin_, base + i * st) for i in range(a['count'])]


def compact(path, eps=1e-4):
    js, bin_ = load(path)
    nodes = js['nodes']
    removed = 0; total = 0
    for an in js.get('animations', []):
        keep = []
        for ch in an['channels']:
            total += 1
            tgt = ch['target']; node = nodes[tgt['node']]; p = tgt['path']
            smp = an['samplers'][ch['sampler']]
            vals = read_acc(js, bin_, smp['output'])
            rest = {'translation': node.get('translation', [0, 0, 0]), 'scale': node.get('scale', [1, 1, 1]),
                    'rotation': node.get('rotation', [0, 0, 0, 1])}.get(p)
            if rest is not None and all(all(abs(v[i] - rest[i]) < eps for i in range(len(rest))) for v in vals):
                removed += 1
                continue
            keep.append(ch)
        used = sorted({c['sampler'] for c in keep})
        remap = {o: i for i, o in enumerate(used)}
        an['samplers'] = [an['samplers'][o] for o in used]
        for c in keep:
            c['sampler'] = remap[c['sampler']]
        an['channels'] = keep
    # collect accessors still referenced
    refs = set()

    def walk(o):
        if isinstance(o, dict):
            for k, v in o.items():
                if k in ('accessor', 'input', 'output', 'indices', 'inverseBindMatrices') and isinstance(v, int):
                    refs.add(v)
                elif k == 'attributes' or k == 'targets':
                    if isinstance(v, dict):
                        refs.update(v.values())
                    else:
                        for t in v: refs.update(t.values())
                else:
                    walk(v)
        elif isinstance(o, list):
            for v in o: walk(v)
    for k in ('meshes', 'skins', 'animations'):
        walk(js.get(k, []))
    old_acc = js['accessors']
    amap = {}; new_acc = []
    for i, a in enumerate(old_acc):
        if i in refs:
            amap[i] = len(new_acc); new_acc.append(a)

    def remap_acc(o):
        if isinstance(o, dict):
            for k, v in list(o.items()):
                if k in ('accessor', 'input', 'output', 'indices', 'inverseBindMatrices') and isinstance(v, int):
                    o[k] = amap[v]
                elif k == 'attributes' and isinstance(v, dict):
                    o[k] = {kk: amap[vv] for kk, vv in v.items()}
                elif k == 'targets' and isinstance(v, list) and v and isinstance(v[0], dict) and all(isinstance(x, int) for x in v[0].values()):
                    o[k] = [{kk: amap[vv] for kk, vv in t.items()} for t in v]
                else:
                    remap_acc(v)
        elif isinstance(o, list):
            for v in o: remap_acc(v)
    for k in ('meshes', 'skins', 'animations'):
        remap_acc(js.get(k, []))
    js['accessors'] = new_acc
    # repack buffer views (images included)
    used_bv = sorted({a['bufferView'] for a in new_acc if 'bufferView' in a} | {im['bufferView'] for im in js.get('images', []) if 'bufferView' in im})
    out = bytearray(); bmap = {}; new_bv = []
    for i in used_bv:
        bv = dict(js['bufferViews'][i]); o = bv.get('byteOffset', 0)
        data = bin_[o:o + bv['byteLength']]
        while len(out) % 4: out.append(0)
        bv['byteOffset'] = len(out); out += data
        bmap[i] = len(new_bv); new_bv.append(bv)
    for a in new_acc:
        if 'bufferView' in a: a['bufferView'] = bmap[a['bufferView']]
    for im in js.get('images', []):
        if 'bufferView' in im: im['bufferView'] = bmap[im['bufferView']]
    js['bufferViews'] = new_bv
    while len(out) % 4: out.append(0)
    js['buffers'] = [{'byteLength': len(out)}]
    jb = json.dumps(js, separators=(',', ':')).encode()
    while len(jb) % 4: jb += b' '
    glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(jb) + 8 + len(out))
    glb += struct.pack('<II', len(jb), 0x4E4F534A) + jb + struct.pack('<II', len(out), 0x004E4942) + bytes(out)
    open(path, 'wb').write(glb)
    print('COMPACT', path, 'channels %d -> %d' % (total, total - removed), 'bytes', len(glb))


if __name__ == '__main__':
    for p in sys.argv[1:]:
        compact(p)
