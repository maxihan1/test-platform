# 빌드의 장면마다 켜진 충돌체를 위에서 본 모양(상자 · 원)으로 꺼낸다 — authoring-game-build-data.py 가 같은 UnityPy env 로 부르고, authoring-game-plant-map.ts 가 맵의 못 심는 곳을 만든다
# 자체 검사: python3 -I authoring-game-scene-colliders.py --self-check (UnityPy 없이 도는 순수 함수만)
# 2026-11-29 사용자 「전체맵을 미리 뽑아 놓는거지?」 — 판 직전 심기 묻기만으로는 AI 가 막힌 곳을 모른 채 자리후보를 골랐다. 게임은 막는 층의 충돌체가 심을 자리 기둥에 걸치면 못 심는다(Cats Go PlantPreview.RefreshOverlap)
import json
import math
import os
import re
import sys
import time

# 위에서 본 모양으로 다룰 충돌체 — 메시 · 지형은 모양을 못 만들어 이름만 남긴다(맵의 못 심는 곳이 그 자리를 모른다고 알린다)
모양충돌체 = ('BoxCollider', 'SphereCollider', 'CapsuleCollider')
모름충돌체 = ('MeshCollider', 'TerrainCollider')
장면상한 = 5000
# 빌드 데이터 파이썬 전체 시간(10분) 안에서 충돌체 꺼내기가 쓰는 몫 — 넘으면 남은 장면은 빈 목록으로 두고 끝낸다(첫 값 · 빌드 59 는 14 장면 6초)
시간몫초 = 180
# 파일 크기 상한(바이트) — 읽는 쪽(authoring-game-plant-map.ts)과 같다
크기상한 = 50_000_000


def 곱(A, B):
    return [[sum(A[i][k] * B[k][j] for k in range(4)) for j in range(4)] for i in range(4)]


def 변환(위치, 회전, 배율):
    """로컬 위치 · 쿼터니언 · 배율 → 4x4 행렬(Unity 차례: 배율 → 회전 → 위치)"""
    x, y, z, w = 회전['x'], 회전['y'], 회전['z'], 회전['w']
    R = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]
    S = (배율['x'], 배율['y'], 배율['z'])
    P = (위치['x'], 위치['y'], 위치['z'])
    return [[R[i][0] * S[0], R[i][1] * S[1], R[i][2] * S[2], P[i]] for i in range(3)] + [[0, 0, 0, 1]]


def 점(W, v):
    return [W[i][0] * v[0] + W[i][1] * v[1] + W[i][2] * v[2] + W[i][3] for i in range(3)]


def 축(W, i):
    return [W[0][i], W[1][i], W[2][i]]


def 길이(v):
    return math.sqrt(sum(a * a for a in v))


def 둥(v):
    return round(v, 3)


def 상자모양(W, 중심, 크기):
    """상자 충돌체의 위에서 본 모양과 높이 범위. 로컬 축 하나가 곧게 서 있으면(가져온 메시는 로컬 z 가 위인 것이 흔하다) 나머지 두 축으로 y 축 각도만 돌린 상자, 기울었으면 꼭짓점을 감싸는 각 0 상자(넉넉히)"""
    꼭 = [점(W, [중심[0] + sx * 크기[0] / 2, 중심[1] + sy * 크기[1] / 2, 중심[2] + sz * 크기[2] / 2]) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    높이 = [둥(min(p[1] for p in 꼭)), 둥(max(p[1] for p in 꼭))]
    축들 = [축(W, i) for i in range(3)]
    for 위 in range(3):
        a, b = [i for i in range(3) if i != 위]
        if 길이(축들[위]) > 0 and abs(축들[위][1]) / 길이(축들[위]) > 0.999 and all(abs(축들[i][1]) < 1e-6 * max(길이(축들[i]), 1) for i in (a, b)):
            c = 점(W, 중심)
            각 = math.degrees(math.atan2(-축들[a][2], 축들[a][0])) % 360
            return {'중심': [둥(c[0]), 둥(c[2])], '반': [둥(abs(크기[a]) * 길이(축들[a]) / 2), 둥(abs(크기[b]) * 길이(축들[b]) / 2)], '각': 둥(각)}, 높이
    xs, zs = [p[0] for p in 꼭], [p[2] for p in 꼭]
    return {'중심': [둥((min(xs) + max(xs)) / 2), 둥((min(zs) + max(zs)) / 2)], '반': [둥((max(xs) - min(xs)) / 2), 둥((max(zs) - min(zs)) / 2)], '각': 0}, 높이


def 둥근모양(W, 중심, 반지름, 높이=0.0, 방향=1):
    """구 · 캡슐 충돌체. 캡슐은 세로로 섰으면 원, 아니면 두 끝 구를 감싸는 각 0 상자(넉넉히). 반지름은 Unity 처럼 구는 세 축, 캡슐은 방향 축을 뺀 두 축 가운데 가장 큰 배율을 곱한다"""
    c = 점(W, 중심)
    배 = max(길이(축(W, i)) for i in range(3) if 높이 == 0 or i != 방향)
    r = 반지름 * 배
    반길이 = max(0.0, 높이 * 길이(축(W, 방향)) / 2 - r)
    끝축 = 축(W, 방향)
    단 = 길이(끝축) or 1
    끝 = [[c[i] + s * 반길이 * 끝축[i] / 단 for i in range(3)] for s in (-1, 1)]
    높이범위 = [둥(min(p[1] for p in 끝) - r), 둥(max(p[1] for p in 끝) + r)]
    if 반길이 == 0 or abs(끝[0][0] - 끝[1][0]) + abs(끝[0][2] - 끝[1][2]) < 1e-6:
        return {'중심': [둥(c[0]), 둥(c[2])], '반지름': 둥(r)}, 높이범위
    xs, zs = [p[0] for p in 끝], [p[2] for p in 끝]
    return {'중심': [둥((min(xs) + max(xs)) / 2), 둥((min(zs) + max(zs)) / 2)], '반': [둥((max(xs) - min(xs)) / 2 + r), 둥((max(zs) - min(zs)) / 2 + r)], '각': 0}, 높이범위


def 장면파일들(env):
    """(장면 이름, SerializedFile) — BuildSettings 의 장면 차례가 levelN 이다. 묶음(data.unity3d) 안 파일과 풀어 놓은 파일 둘 다 찾는다"""
    장면이름 = []
    for o in env.objects:
        if o.type.name == 'BuildSettings':
            장면이름 = [os.path.splitext(os.path.basename(s))[0] for s in o.read_typetree().get('scenes', [])]
            break
    찾음 = {}

    def 훑기(files):
        for 이름, f in files.items():
            m = re.match(r'^level(\d+)$', os.path.basename(str(이름)))
            if m is not None and hasattr(f, 'objects'):
                찾음[int(m.group(1))] = f
            elif hasattr(f, 'files') and not hasattr(f, 'objects'):
                훑기(f.files)
    훑기(env.files)
    return [(장면이름[i] if i < len(장면이름) else 'level%d' % i, 찾음[i]) for i in sorted(찾음)]


def 장면충돌체(sf):
    """한 장면의 켜진 충돌체 — 오브젝트 · 부모가 다 켜졌고 컴포넌트가 켜진 것만. 모양을 못 만든 것(메시 · 지형)은 모양 없이 이름만"""
    읽은 = {}

    def 읽기(pid):
        if pid not in 읽은:
            try:
                읽은[pid] = sf.objects[pid].read_typetree()
            except Exception:
                읽은[pid] = None
        return 읽은[pid]
    tr, go = {}, {}
    for pid, o in sf.objects.items():
        if o.type.name in ('Transform', 'RectTransform'):
            tr[pid] = 읽기(pid)
        elif o.type.name == 'GameObject':
            go[pid] = 읽기(pid)
    tr = {k: v for k, v in tr.items() if v is not None}
    붙은 = {}
    for pid, d in go.items():
        for c in (d or {}).get('m_Component', []):
            if c['component']['m_PathID'] in tr:
                붙은[c['component']['m_PathID']] = pid
    행렬 = {}

    def 세계(t, 깊이=0):
        if t not in 행렬:
            d = tr[t]
            M = 변환(d['m_LocalPosition'], d['m_LocalRotation'], d['m_LocalScale'])
            f = d['m_Father']['m_PathID']
            행렬[t] = 곱(세계(f, 깊이 + 1), M) if f in tr and 깊이 < 200 else M
        return 행렬[t]

    def 켜짐(t):
        본 = 0
        while t in tr and 본 < 200:
            본 += 1
            g = go.get(붙은.get(t))
            if g is not None and not g.get('m_IsActive', True):
                return False
            t = tr[t]['m_Father']['m_PathID']
        return True

    def 경로(t):
        조각 = []
        while t in tr and len(조각) < 200:
            g = go.get(붙은.get(t))
            조각.append(g['m_Name'] if g else '?')
            t = tr[t]['m_Father']['m_PathID']
        return '/' + '/'.join(reversed(조각))
    고 = {g: t for t, g in 붙은.items()}
    나옴 = []
    for pid, o in sf.objects.items():
        종류 = o.type.name
        if 종류 not in 모양충돌체 + 모름충돌체:
            continue
        d = 읽기(pid)
        if d is None or d.get('m_Enabled', 1) != 1:
            continue
        g = d['m_GameObject']['m_PathID']
        t = 고.get(g)
        if t is None or not 켜짐(t):
            continue
        W = 세계(t)
        줄 = {'이름': 경로(t), '층': go[g].get('m_Layer', 0), '트리거': bool(d.get('m_IsTrigger', 0)), '종류': 종류}
        c = d.get('m_Center')
        중심 = [c['x'], c['y'], c['z']] if c else [0, 0, 0]
        if 종류 == 'BoxCollider':
            s = d['m_Size']
            줄['모양'], 줄['높이'] = 상자모양(W, 중심, [s['x'], s['y'], s['z']])
        elif 종류 == 'SphereCollider':
            줄['모양'], 줄['높이'] = 둥근모양(W, 중심, d['m_Radius'])
        elif 종류 == 'CapsuleCollider':
            줄['모양'], 줄['높이'] = 둥근모양(W, 중심, d['m_Radius'], d['m_Height'], d.get('m_Direction', 1))
        나옴.append(줄)
        if len(나옴) >= 장면상한:
            break
    return 나옴


def 꺼내기(env, 몫초=시간몫초):
    """{장면 이름: [충돌체 줄]} — 장면 하나가 깨져도 나머지는 꺼낸다(그 장면은 빈 목록 · 실패를 센다). 시간 몫을 넘으면 남은 장면은 빈 목록으로 두고 실패로 센다"""
    결과, 실패 = {}, 0
    끝 = time.monotonic() + 몫초
    for 이름, sf in 장면파일들(env):
        if time.monotonic() > 끝:
            결과[이름] = []
            실패 += 1
            continue
        try:
            결과[이름] = 장면충돌체(sf)
        except Exception:
            결과[이름] = []
            실패 += 1
    return 결과, 실패


def 쓰기(env, 자료, 남기기):
    """꺼내서 남긴다 — 장면이 없으면 안 남기고, 크기 상한(바이트)을 넘으면 안 남기고 알린다"""
    장면들, 실패 = 꺼내기(env)
    if not 장면들:
        return
    글 = json.dumps(장면들, ensure_ascii=False)
    크기 = len(글.encode('utf-8'))
    if 크기 > 크기상한:
        print('장면 충돌체가 너무 커서 안 쓴다', 크기)
        return
    남기기(글)
    print('장면', len(장면들), '충돌체', sum(len(v) for v in 장면들.values()), '못 읽은 장면', 실패)


def 자체검사():
    단위 = 변환({'x': 0, 'y': 0, 'z': 0}, {'x': 0, 'y': 0, 'z': 0, 'w': 1}, {'x': 1, 'y': 1, 'z': 1})
    # y 축 90도 돌린 상자 — Unity 로컬 x 가 월드 -z 를 향한다. 막음안(각 90)이 같은 자리를 안으로 본다
    돌림 = 변환({'x': 10, 'y': 0, 'z': 20}, {'x': 0, 'y': math.sin(math.pi / 4), 'z': 0, 'w': math.cos(math.pi / 4)}, {'x': 2, 'y': 1, 'z': 1})
    모양, 높이 = 상자모양(돌림, [0, 0, 0], [4, 2, 1])
    assert 모양 == {'중심': [10, 20], '반': [4, 0.5], '각': 90}, 모양
    assert 높이 == [-1, 1], 높이
    r = math.radians(모양['각'])
    dx, dz = 10 - 10, 16.5 - 20
    assert abs(dx * math.cos(r) - dz * math.sin(r)) <= 모양['반'][0] and abs(dx * math.sin(r) + dz * math.cos(r)) <= 모양['반'][1], '돌린 상자의 긴 변은 월드 z 를 따라 놓인다'
    # x 축으로 기운 상자는 감싸는 각 0 상자
    기움 = 변환({'x': 0, 'y': 0, 'z': 0}, {'x': math.sin(math.pi / 8), 'y': 0, 'z': 0, 'w': math.cos(math.pi / 8)}, {'x': 1, 'y': 1, 'z': 1})
    모양, _ = 상자모양(기움, [0, 0, 0], [2, 2, 2])
    assert 모양['각'] == 0 and 모양['반'][0] == 1 and 모양['반'][1] > 1, 모양
    # x 축으로 -90도 눕혀 로컬 z 가 위인 상자(가져온 메시)도 돌린 상자다 — 감싸는 상자로 부풀지 않는다
    눕힘 = 변환({'x': 0, 'y': 0, 'z': 0}, {'x': -math.sin(math.pi / 4), 'y': 0, 'z': 0, 'w': math.cos(math.pi / 4)}, {'x': 1, 'y': 1, 'z': 1})
    모양, _ = 상자모양(눕힘, [0, 0, 0], [4, 2, 6])
    assert 모양 == {'중심': [0, 0], '반': [2, 1], '각': 0}, 모양
    # 세로 캡슐은 원(방향 축을 뺀 두 축 가운데 가장 큰 배율 · 세로로 늘린 배율은 반지름에 안 들어간다) · 누운 캡슐은 감싸는 상자
    모양, 높이 = 둥근모양(변환({'x': 1, 'y': 0, 'z': 2}, {'x': 0, 'y': 0, 'z': 0, 'w': 1}, {'x': 2, 'y': 5, 'z': 1}), [0, 0, 0], 0.5, 4, 1)
    assert 모양 == {'중심': [1, 2], '반지름': 1}, 모양
    모양, _ = 둥근모양(단위, [0, 0, 0], 0.5, 4, 0)
    assert 모양 == {'중심': [0, 0], '반': [2, 0.5], '각': 0}, 모양
    assert 둥근모양(단위, [3, 0, 0], 1)[0] == {'중심': [3, 0], '반지름': 1}
    print('자체 검사 통과')
    return 0


if __name__ == '__main__':
    sys.exit(자체검사() if sys.argv[1:] == ['--self-check'] else 2)
