"""Build the posed CC0 sculpture. Run from repo root, see docs/ASSETS.md."""
from collections import defaultdict
from pathlib import Path
from math import sin, cos, radians, exp, dist
from struct import pack
from urllib.request import urlopen

REVISION = 'a8bc2d54ff0ac92e78ff71431b1023eda42bf482'
CACHE = Path('.local-tools/mh')
CACHE.mkdir(parents=True, exist_ok=True)


def asset(path):
    file = CACHE / Path(path).name
    if not file.exists():
        url = f'https://raw.githubusercontent.com/makehumancommunity/makehuman/{REVISION}/makehuman/data/{path}'
        file.write_bytes(urlopen(url, timeout=30).read())
    data = file.read_text()
    if 'CC0' not in data[:500]:
        raise ValueError(f'Check asset rights for {path}')
    return data.splitlines()


def base(extra=None):
    vertices, faces = [], []
    for line in asset('3dobjs/base.obj'):
        parts = line.split()
        if not parts:
            continue
        if parts[0] == 'v':
            vertices.append(list(map(float, parts[1:])))
        if parts[0] == 'g':
            group = parts[1]
        if parts[0] == 'f' and group in ('body', 'helper-l-eye', 'helper-r-eye'):
            faces.append([int(p.split('/')[0])-1 for p in parts[1:]])

    # These targets define one fixed adult base, never a training outcome.
    targets = {
        'macrodetails/universal-male-young-averagemuscle-averageweight': .53,
        'macrodetails/universal-male-young-averagemuscle-minweight': .32,
        'macrodetails/universal-male-young-maxmuscle-averageweight': .15,
        'torso/torso-muscle-pectoral-incr': .17,
        'torso/torso-muscle-dorsi-incr': .15,
        'stomach/stomach-tone-incr': .45,
    }
    for side in ('l', 'r'):
        targets[f'armslegs/{side}-upperarm-muscle-incr'] = .13
        targets[f'armslegs/{side}-upperarm-shoulder-muscle-incr'] = .14
        targets[f'armslegs/{side}-upperleg-muscle-incr'] = .16
    for name in ('asian', 'african', 'caucasian'):
        targets[f'macrodetails/{name}-male-young'] = 1/3
    # Optional extra targets are used only to bake measurement morphs.
    targets.update(extra or {})
    for name, weight in targets.items():
        for line in asset('targets/'+name+'.target'):
            if not line.strip() or line.startswith('#'):
                continue
            i, *offset = line.split()
            for k, value in enumerate(offset):
                vertices[int(i)][k] += float(value)*weight
    indices = sorted({i for face in faces for i in face})
    lookup = {i: j for j, i in enumerate(indices)}
    return [vertices[i] for i in indices], [[lookup[i] for i in face] for face in faces]


def ease(t):
    t = max(0, min(1, t))
    return t*t*(3-2*t)


def rotate(a, b, angle):
    return a*cos(angle)-b*sin(angle), a*sin(angle)+b*cos(angle)


def pose(points):
    floor = min(p[1] for p in points)
    scale = 180/(max(p[1] for p in points)-floor)
    for i, (x, y, z) in enumerate(points):
        u, y, z = abs(x)*scale, (y-floor)*scale, z*scale
        # Lower the arms around the shoulder pivots and open the elbow.
        arm = ease((u-17)/10) * ease((y-85)/10)
        a = radians(-25)*arm
        du, dy = rotate(u-20.8, y-143.6, a)
        u, y = du+20.8, dy+143.6
        elbow = 143.6+rotate(17.7, -19.7, radians(-25))[1]
        bend = radians(38)*arm*ease((elbow+6-y+(z-1.6)*.6)/14)
        dy, dz = rotate(y-elbow, z-1.6, bend)
        y, z = dy+elbow, dz+1.6
        u -= 6*ease((92-y)/82)*(1-arm)
        # Ease the fabric over the hips and give it a slightly raised hem.
        fabric = ease((100-y)/2)*ease((y-77)/2)*(1-arm)
        u += .45*fabric*ease((u-10)/6)
        z += .55*fabric*(1 if z>3 else -1)
        points[i] = [u if x>0 else -u, y, z-3, arm]


def average(points):
    return [sum(axis)/len(axis) for axis in zip(*points)]


def subdivide(points, faces):
    """One Catmull-Clark pass, interpolating the arm membership with the pose."""
    centers = [average([points[i] for i in f]) for f in faces]
    adjacent, neighbors, edges = defaultdict(list), defaultdict(set), defaultdict(list)
    for n, face in enumerate(faces):
        for i, j in zip(face, face[1:]+face[:1]):
            adjacent[i].append(centers[n])
            neighbors[i].add(j)
            neighbors[j].add(i)
            edges[tuple(sorted((i, j)))].append(centers[n])
    result = []
    for i, p in enumerate(points):
        n = len(neighbors[i])
        around = average([points[j] for j in neighbors[i]])
        center = average(adjacent[i])
        result.append([(f+r+(n-2)*v)/n for f, r, v in zip(center, around, p)])
    edge_ids = {}
    for (i, j), centers_at_edge in edges.items():
        edge_ids[i, j] = edge_ids[j, i] = len(result)
        result.append(average([points[i], points[j]] + centers_at_edge))
    indices = []
    for face, center in zip(faces, centers):
        mid = len(result)
        result.append(center)
        for k, i in enumerate(face):
            indices.extend([i, edge_ids[i, face[(k+1)%len(face)]], mid,
                            mid, edge_ids[i, face[k-1]], i])
    return result, indices


def refine_torso(points, indices, record=None):
    """Split long edges consistently on both adjoining triangles before relief."""
    mids = {}
    result = []

    def midpoint(a, b):
        key = min(a, b), max(a, b)
        if key not in mids:
            mids[key] = len(points)
            points.append(average([points[a], points[b]]))
        return mids[key]

    def split(a, b, c):
        # Longest edge first keeps the resulting triangles well shaped.
        edges = [(dist(points[i], points[j]), i, j, k)
                 for i, j, k in [(a,b,c), (b,c,a), (c,a,b)]
                 if all(98 < points[n][1] < 146 and points[n][3] < .5 for n in (i,j))]
        if not edges or max(edges)[0] < 1.4:
            result.extend((a,b,c))
            return
        _, i, j, k = max(edges)
        m = midpoint(i, j)
        split(i, m, k)
        split(m, j, k)

    for i in range(0, len(indices), 3):
        split(*indices[i:i+3])
    # Smooth only the locally refined part of the torso.
    neighbors = defaultdict(set)
    for i in range(0,len(result),3):
        a,b,c = result[i:i+3]
        for u,v in ((a,b),(b,c),(c,a)):
            neighbors[u].add(v)
            neighbors[v].add(u)
    passes = []
    for _ in range(3):
        original = points.copy()
        smoothed = []
        for i, ns in neighbors.items():
            x,y,z,arm = original[i]
            if arm < .45 and 99 < y < 145:
                mid = average([original[n] for n in ns])
                points[i] = [(a+b)*.5 for a,b in zip(mid,original[i])]
                smoothed.append(i)
        passes.append(smoothed)
    if record is not None:
        # Lets scripts/morphs.py repeat the same topology for a shape target.
        record.update(mids=list(mids), neighbors=neighbors, passes=passes)
    return result


def sculpt(points):
    """Anatomical surface relief on the neutral base, independent of playback."""
    def bell(offset, width):
        return exp(-(offset/width)**2)

    for p in points:
        x, y, z, arm = p
        u = abs(x)
        front = ease((z-1)/7)
        torso = (1-arm)*front
        # Taper the sternum between the pectorals, and soften the lower ribs.
        pecs = (1.05*bell(u-9, 8) - .3*bell(u, 1.7))*bell(y-135-.09*u, 6)
        pecs -= .42*bell(y-129-.022*(u-8)**2, 1.35)*bell(u-9, 9)
        # The paired bellies turn towards the ribs and narrow at the pelvis.
        abdomen = sum(bell(y-mid+.032*(u-4)**2-.09*u, width) for mid, width in
                      [(124.3, 2.45), (118.8, 2.3), (113.1, 2.55), (106, 4.4)])
        sternum = bell(u, .95)*bell(y-135, 7)
        linea = bell(u, .82)*bell(y-118, 12)
        flank = bell(u-7.3-.10*(y-116), 1.2)*bell(y-118, 10)
        oblique = bell(u-10-.17*(y-113), 2.9)*bell(y-114, 10)
        # Fixed relief catches the key light even when no workout is active.
        p[2] += torso*(.80*pecs + .83*abdomen*bell(u-3.82, 3.4) + .34*oblique
                       - .16*sternum - .13*linea - .24*flank)
        p[2] -= torso*.22*bell(y-128.4-.026*(u-8)**2, 1.12)*bell(u-8, 8)
        back = (1-arm)*ease((-z-2)/6)
        scapula = bell(u-9, 5.4)*bell(y-137-.28*u, 6)
        spine = bell(u, 1.9)*bell(y-129, 21)
        lat = bell(u-11-.18*(y-126), 5)*bell(y-126, 11)
        p[2] -= back*(.51*scapula + .54*lat - .50*spine)
        quad = bell(u-12-.13*(y-67), 3.5)*bell(y-69, 12)
        p[2] += (1-arm)*front*.62*quad


if __name__ == '__main__':
    points, faces = base()
    pose(points)
    points, indices = subdivide(points, faces)
    indices = refine_torso(points, indices)
    print(len(points), "vertices")
    sculpt(points)
    # Four signed shorts per vertex, hundredths of a cm and arm membership.
    with open('study/figure.bin', 'wb') as out:
        out.write(pack('<I', len(points)))
        for x, y, z, arm in points:
            out.write(pack('<4h', round(x*100), round(y*100), round(z*100), round(arm*1000)))
        out.write(pack(f'<{len(indices)}H', *indices))
