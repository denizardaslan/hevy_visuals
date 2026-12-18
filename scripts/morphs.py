"""Bake CC0 MakeHuman circumference targets onto the posed sculpture.

Run from the repository root after scripts/figure.py. See docs/ANIMATION.md.
Each target goes through the same pose, subdivision, refinement and relief
as study/figure.bin, so the deltas line up vertex for vertex. Symmetric limb
targets are split by side so left and right readings stay independent.
"""
import json
import sys
from math import hypot
from struct import pack, unpack_from

sys.path.insert(0, 'scripts')
from figure import base, pose, subdivide, refine_torso, sculpt, average, ease  # noqa: E402

# Region id, MakeHuman measurement, side (-1 right, +1 left, 0 both),
# tape centre and whether the region is on the arm. Matches study/regions.js.
REGIONS = [
    ('neck', 'neck', 0, (0, 154, 1), False),
    ('chest', 'bust', 0, (0, 135, 0), False),
    ('waist', 'waist', 0, (0, 111, 1), False),
    ('hips', 'hips', 0, (0, 93, 0), False),
    ('arm', 'upperarm', -1, (-24.6, 125, -.5), True),
    ('leftArm', 'upperarm', 1, (24.6, 125, -.5), True),
    ('rightThigh', 'thigh', -1, (-11.6, 70, .4), False),
    ('thigh', 'thigh', 1, (11.6, 70, .4), False),
    ('calf', 'calf', -1, (-13.8, 36, -3.4), False),
    ('leftCalf', 'calf', 1, (13.8, 36, -3.4), False),
]


def build(extra=None, record=None):
    points, faces = base(extra)
    pose(points)
    points, indices = subdivide(points, faces)
    if record is None:
        record = {}
        refine_torso(points, indices, record)
    else:
        for a, b in record['mids']:
            points.append(average([points[a], points[b]]))
        for smoothed in record['passes']:
            original = points.copy()
            for i in smoothed:
                mid = average([original[n] for n in record['neighbors'][i]])
                points[i] = [(a+b)*.5 for a, b in zip(mid, original[i])]
    sculpt(points)
    return points, record


def mean_radius(points, ids):
    cx = sum(points[i][0] for i in ids)/len(ids)
    cz = sum(points[i][2] for i in ids)/len(ids)
    return sum(hypot(points[i][0]-cx, points[i][2]-cz) for i in ids)/len(ids)


def main():
    rest, record = build()
    shipped = open('study/figure.bin', 'rb').read()
    count = unpack_from('<I', shipped)[0]
    if count != len(rest):
        raise SystemExit('Rebuild study/figure.bin with scripts/figure.py first')
    worst = max(abs(round(rest[i][k]*100) - unpack_from('<h', shipped, 4+8*i+2*k)[0])
                for i in range(count) for k in range(3))
    if worst > 1:
        raise SystemExit(f'Rest mesh differs from study/figure.bin by {worst/100} cm')
    manifest, blobs, cache = [], [], {}
    for name in sorted({r[1] for r in REGIONS}):
        for direction in ('incr', 'decr'):
            target = f'measure/measure-{name}-circ-{direction}'
            print('baking', target, flush=True)
            cache[name, direction] = build({target: 1}, record)[0]
    for region, name, side, (cx, cy, cz), limb in REGIONS:
        # Tape band used for calibration, on the measured side only.
        band = [i for i, p in enumerate(rest)
                if abs(p[1]-cy) < 1.2 and (side == 0 or side*p[0] > 0)
                and (p[3] > .5 if limb else p[3] < .5)
                and (side == 0 or abs(p[0]-cx) < 14)]
        for direction in ('incr', 'decr'):
            shape = cache[name, direction]
            change = mean_radius(shape, band)/mean_radius(rest, band) - 1
            ids, deltas = [], []
            for i, (p, q) in enumerate(zip(rest, shape)):
                if side and side*p[0] <= 0:
                    continue
                # Same membership rule as the procedural field: a torso or
                # leg reading never moves the arm, an arm reading stays on it.
                keep = ease((p[3]-.18)/.72) if limb else 1-ease(p[3]/.55)
                d = [(q[k]-p[k])*keep for k in range(3)]
                if max(map(abs, d)) < .002:
                    continue
                ids.append(i)
                deltas.extend(round(v*1000) for v in d)
            manifest.append({'id': region, 'direction': direction,
                             'fraction': round(change, 5), 'count': len(ids)})
            blobs.append(pack(f'<{len(ids)}H', *ids) + pack(f'<{len(deltas)}h', *deltas))
            print(region, direction, f'{change:+.4f}', len(ids), 'vertices', flush=True)
    header = json.dumps(manifest).encode()
    header += b' ' * (-len(header) % 4)
    with open('study/morphs.bin', 'wb') as out:
        out.write(pack('<I', len(header)) + header)
        for blob in blobs:
            out.write(blob + b'\0' * (-len(blob) % 4))


if __name__ == '__main__':
    main()
