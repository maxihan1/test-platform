# Unity 빌드 zip 을 풀어 데이터 묶음(ScriptableObject) 타입의 칸 이름과 값을 꺼낸다 — authoring-game-build-data.ts 가 자리 uid · 빈 환경으로 부른다
# 쓰는 법: python3 -I authoring-game-build-data.py <zip 파일> <풀 폴더> <자료 폴더>   ·   자체 검사: python3 -I authoring-game-build-data.py --self-check
# 믿을 수 없는 고객 빌드를 읽는다. 게임 코드는 실행하지 않고 dll 은 칸 구조(타입 트리)를 만들고 게임 코드 글(game-code/)로 풀어 쓰는 데만 쓴다. 풀기 안전장치는 순수 함수라 자체 검사가 UnityPy 없이 돈다
# 끝 코드 — 0 꺼냈다(꺼낼 묶음이 없어도) · 2 zip 을 거절했다(열쇠를 안 남긴다) · 3 건너뛴다(IL2CPP 라 Managed 가 없다 · 열쇠는 남긴다) · 그 밖은 실패
import io
import json
import os
import re
import shutil
import sys
import tempfile
import zipfile

# 게임이 아닌 엔진 · 패키지 어셈블리 — 데이터 묶음이 있어도 게임 값이 아니다
엔진접두사 = (
    'UnityEngine', 'Unity.RenderPipelines', 'Unity.TextMeshPro', 'Unity.InputSystem', 'Unity.Cinemachine', 'Unity.Timeline',
    'Unity.Postprocessing', 'Unity.Mathematics', 'Unity.Burst', 'Unity.Collections', 'Unity.Netcode', 'Unity.Multiplayer.Tools',
    'Unity.Services', 'Unity.Splines', 'Unity.AI.Navigation', 'Unity.Tutorials', 'Unity.Addressables', 'Unity.ResourceManager',
    'Unity.ScriptableBuildPipeline', 'Unity.VisualScripting', 'System', 'mscorlib', 'netstandard', 'Mono.',
)
# 타입 트리 맨 앞 공통 칸 — 게임 값이 아니다
공통칸 = ('m_GameObject', 'm_Enabled', 'm_Script', 'm_Name', 'm_EditorHideFlags', 'm_EditorClassIdentifier')
값상한 = 40_000_000
# 풀린 크기 · 항목 수 상한 — 넘으면 거절한다(압축 폭탄). 풀 때 그림 · 소리 원본(resS · resource)과 StreamingAssets 는 안 푼다(값이 아니다)
풀기상한 = 3 * 1024 ** 3
항목상한 = 100_000


def 위험한이름인가(이름):
    # 자리 밖으로 새는 이름 — 역슬래시 · NUL · 절대 경로 · 드라이브 문자 · `..` 조각
    return '\\' in 이름 or '\0' in 이름 or 이름.startswith('/') or re.match(r'^[A-Za-z]:', 이름) is not None or '..' in 이름.split('/')


def 풀계획만들기(이름들):
    """zip 항목 이름들에서 풀 것을 고른다 — ('막힘', 까닭) · ('건너뜀', 까닭) · ('풀기', 뿌리, 항목).
    자리 밖으로 새는 항목이 하나라도 있으면 통째로 거절한다(정상 빌드에는 없다). Managed/*.dll 이 가장 많은 폴더가 뿌리다 —
    윈도우 `<X>_Data` · 맥 `Contents/Resources/Data` · 안드로이드 `assets/bin/Data`. dll 이 없으면 IL2CPP 빌드라 건너뛴다"""
    for 이름 in 이름들:
        if 위험한이름인가(이름):
            return ('막힘', 'zip 에 자리 밖으로 새는 항목이 있다: ' + 이름[:80])
    뿌리표 = {}
    for 이름 in 이름들:
        m = re.match(r'^(?:(.*)/)?Managed/[^/]+\.dll$', 이름, re.IGNORECASE)
        if m is not None:
            뿌리 = m.group(1) or ''
            뿌리표[뿌리] = 뿌리표.get(뿌리, 0) + 1
    if not 뿌리표:
        return ('건너뜀', 'Managed 폴더가 없다(IL2CPP 빌드)')
    뿌리 = sorted(뿌리표.items(), key=lambda kv: -kv[1])[0][0]
    앞 = '' if 뿌리 == '' else 뿌리 + '/'
    항목 = [
        이름 for 이름 in 이름들
        if 이름.startswith(앞) and not 이름.endswith('/') and not re.search(r'\.(resS|resource)$', 이름, re.IGNORECASE)
        and not 이름[len(앞):].startswith('StreamingAssets/')
    ]
    if len(항목) > 항목상한:
        return ('막힘', '풀 항목이 너무 많다(%d)' % len(항목))
    return ('풀기', 뿌리, 항목)


def 자리계산(대상절대, 이름, 앞길이):
    """항목이 풀릴 자리 — 대상 폴더 안이 아니면 None"""
    자리 = os.path.normpath(os.path.join(대상절대, 이름[앞길이:]))
    return 자리 if 자리.startswith(대상절대 + os.sep) else None


def 풀기(zf, 뿌리, 항목, 대상, 상한=풀기상한):
    """고른 항목을 대상 폴더에 일반 파일로만 푼다(링크를 안 만든다 · 있는 파일을 안 덮는다). 풀린 크기가 상한을 넘으면 ValueError"""
    os.makedirs(대상, mode=0o755, exist_ok=True)
    대상절대 = os.path.realpath(대상)
    앞길이 = 0 if 뿌리 == '' else len(뿌리) + 1
    쌓임 = 0
    for 이름 in 항목:
        자리 = 자리계산(대상절대, 이름, 앞길이)
        if 자리 is None:
            raise ValueError('자리 밖으로 새는 항목: ' + 이름[:80])
        os.makedirs(os.path.dirname(자리), mode=0o755, exist_ok=True)
        # 선언된 크기는 믿지 않는다 — 읽으면서 센다
        with zf.open(이름) as 원, open(자리, 'xb') as 새:
            while True:
                조각 = 원.read(1 << 20)
                if not 조각:
                    break
                쌓임 += len(조각)
                if 쌓임 > 상한:
                    raise ValueError('풀린 크기가 상한을 넘었다')
                새.write(조각)


def dll이름(어셈블리):
    # MonoScript 의 m_AssemblyName 이 이미 `.dll` 로 끝나는 빌드가 있다 — 또 붙이면 `.dll.dll` 을 찾는다
    return 어셈블리 if 어셈블리.lower().endswith('.dll') else 어셈블리 + '.dll'


def 쓰기(폴더, 이름, 글):
    # 임시 파일에 쓰고 바꿔 읽는 쪽이 반쪽 파일을 보지 않게
    임시 = os.path.join(폴더, '.' + 이름 + '.tmp')
    with open(임시, 'w', encoding='utf-8') as f:
        f.write(글)
    os.replace(임시, os.path.join(폴더, 이름))


def 파일표만들기(files, 표=None):
    """이름 → 파일 표. 압축 묶음(data.unity3d)에 든 파일까지 펼친다. 외부 참조(globalgamemanagers.assets)가 묶음 안에 있는 빌드가 있다. 이름이 겹치면 바깥 파일이 이긴다.
    SerializedFile 의 files 는 오브젝트 표(번호 → 오브젝트)라 펼치지 않는다"""
    표 = {} if 표 is None else 표
    for k, v in files.items():
        표.setdefault(os.path.basename(k), v)
    for v in files.values():
        if type(v).__name__ in ('BundleFile', 'WebFile'):
            파일표만들기(v.files, 표)
    return 표


def 스크립트찾기(o, 파일들, 캐시):
    d = o.read_typetree(check_read=False)
    sp = d['m_Script']
    af = o.assets_file
    if sp['m_FileID'] != 0:
        af = 파일들.get(os.path.basename(af.externals[sp['m_FileID'] - 1].path))
        if af is None:
            return d, None
    열쇠 = (id(af), sp['m_PathID'])
    if 열쇠 not in 캐시:
        s = af.objects.get(sp['m_PathID'])
        t = s.read_typetree(check_read=False) if s is not None else None
        캐시[열쇠] = None if t is None else (t['m_AssemblyName'], t['m_Namespace'], t['m_ClassName'])
    return d, 캐시[열쇠]


def 애셋이름(af, pid, 실패):
    """꺼낸 묶음 밖 오브젝트의 이름. 게임 오브젝트 · 이름 있는 애셋(Material 따위)은 Unity 타입과 자기 이름, 컴포넌트는 붙은 게임 오브젝트 이름이다.
    출현 목록(MonsterSpawnData.Monster)이 프리팹을 가리켜 번호만으로는 어떤 악마가 나오나 못 읽었다(2026-11-27 16059 이름 없는 참조 348 중 243).
    그림 · 메시를 이름 하나 때문에 통째로 읽지 않게 이름부터 본다(peek_name). 못 읽으면 실패에 예외 종류를 센다"""
    try:
        x = af.objects.get(pid)
        if x is None:
            return None
        이름 = x.peek_name()
        if 이름:
            return x.type.name + '/' + 이름
        # 이름이 없으면 컴포넌트다. 붙은 게임 오브젝트를 찾는다
        d = x.read_typetree(check_read=False)
        g = d.get('m_GameObject') if isinstance(d, dict) else None
        if not (isinstance(g, dict) and g.get('m_FileID') == 0 and g.get('m_PathID')):
            return None
        go = af.objects.get(g['m_PathID'])
        이름 = None if go is None else go.peek_name()
        return 'GameObject/' + 이름 if 이름 else None
    except Exception as e:
        실패[type(e).__name__] = 실패.get(type(e).__name__, 0) + 1
        return None


def 참조해석기(o, 파일들, 자리표, 실패=None):
    """fileID 0 은 같은 파일, 1 부터는 externals 의 파일이다(스크립트찾기와 같은 방식으로 찾는다).
    실패를 주면 꺼낸 묶음 밖도 그 파일에서 읽는다(애셋이름). 안 주면 꺼낸 묶음 안만 잇는다"""
    def 해석(fid, pid):
        try:
            af = o.assets_file if fid == 0 else 파일들.get(os.path.basename(o.assets_file.externals[fid - 1].path))
        except (IndexError, AttributeError):
            return None
        if af is None:
            return None
        열쇠 = (id(af), pid)
        if 실패 is not None and 열쇠 not in 자리표:
            자리표[열쇠] = 애셋이름(af, pid, 실패)
        return 자리표.get(열쇠)
    return 해석


def 참조이어주기(값, 해석):
    """`{m_FileID, m_PathID}` 번호만 있는 칸에 가리키는 데이터 묶음 오브젝트의 `이름`(클래스/이름)을 단다 — 번호만으로는 ItemDropData 가 무엇인지 못 읽는다.
    해석(fileID, pathID) 이 이름을 돌려주면 단다(번호는 남긴다). 못 읽으면 None 이라 번호만 남는다(꺼낸 묶음 밖은 애셋이름 이 읽는다)"""
    if isinstance(값, dict):
        if set(값) == {'m_FileID', 'm_PathID'}:
            if 값['m_PathID'] != 0:
                이름 = 해석(값['m_FileID'], 값['m_PathID'])
                if 이름 is not None:
                    값['이름'] = 이름
            return
        for v in 값.values():
            참조이어주기(v, 해석)
    elif isinstance(값, list):
        for v in 값:
            참조이어주기(v, 해석)


def 모듈열기(이름, 파일):
    # -I 라 같은 폴더 모듈을 파일 자리로 연다
    import importlib.util
    # 불러온 모듈의 바이트코드(__pycache__)를 scripts/ 에 남기지 않는다 — 작성 작업 폴더의 git 에 딸려 간다
    sys.dont_write_bytecode = True
    명세 = importlib.util.spec_from_file_location(이름, os.path.join(os.path.dirname(os.path.abspath(__file__)), 파일))
    모듈 = importlib.util.module_from_spec(명세)
    명세.loader.exec_module(모듈)
    return 모듈


def 장면충돌체쓰기(env, 자료):
    # 심기 지도를 물을 때 어디가 막혔을지 고르는 단서(authoring-game-scene-colliders.py · 못 심는 곳은 게임에 물어 정한다) — 데이터 묶음을 다 쓴 뒤에 불러 시간이 모자라도 묶음은 남는다
    try:
        모듈열기('장면충돌체', 'authoring-game-scene-colliders.py').쓰기(env, 자료, lambda 글: 쓰기(자료, 'game-scene-colliders.json', 글))
    except Exception as e:
        print('장면 충돌체를 못 꺼냄', type(e).__name__, str(e)[:120])


def 게임코드쓰기(관리, 자료, 데이터어셈블리):
    # fun QA 엔진 설계 세션이 규칙을 읽을 게임 코드 글(authoring-game-code.py) — dll 은 남기지 않는다. 못 풀어도 데이터 묶음은 남는다
    try:
        폴더 = os.path.join(자료, 'game-code')
        os.makedirs(폴더, exist_ok=True)
        쓴 = 모듈열기('게임코드', 'authoring-game-code.py').쓰기(관리, 데이터어셈블리, lambda 이름, 글: 쓰기(폴더, 이름, 글), lambda 이름: not 이름.startswith(엔진접두사))
        print('게임 코드', len(쓴))
    except Exception as e:
        print('게임 코드를 못 꺼냄', type(e).__name__, str(e)[:120])
        쓰기(폴더, 'skipped.json', '["?"]')


def 읽기(데이터, 자료):
    관리 = os.path.join(데이터, 'Managed')
    import UnityPy
    from UnityPy.helpers.TypeTreeGenerator import TypeTreeGenerator

    env = UnityPy.load(데이터)
    파일들 = 파일표만들기(env.files)
    묶음 = {}
    캐시 = {}
    for o in env.objects:
        if o.type.name != 'MonoBehaviour':
            continue
        try:
            d, 이름표 = 스크립트찾기(o, 파일들, 캐시)
        except Exception:
            continue
        # 게임 오브젝트가 없는 것이 데이터 묶음(ScriptableObject)이다
        if 이름표 is None or d['m_GameObject']['m_PathID'] != 0 or 이름표[0].startswith(엔진접두사):
            continue
        묶음.setdefault(이름표, []).append(o)
    게임코드쓰기(관리, 자료, sorted({k[0] for k in 묶음}))
    if not 묶음:
        장면충돌체쓰기(env, 자료)
        print('게임의 데이터 묶음이 없다')
        return 0

    gen = TypeTreeGenerator(str(env.objects[0].assets_file.unity_version))
    gen.load_local_dll_folder(관리)
    줄들 = []
    값들 = {}
    자리표 = {}
    읽힌 = []
    for (어셈블리, 이름공간, 클래스), 오브젝트들 in sorted(묶음.items()):
        전체 = (이름공간 + '.' if 이름공간 else '') + 클래스
        try:
            nodes = gen.get_nodes_up(어셈블리, 전체)
            칸들 = [(n.m_Name, n.m_Type) for n in gen.get_nodes(dll이름(어셈블리), 전체) if n.m_Level == 1 and n.m_Name not in 공통칸]
        except Exception as e:
            print('구조 못 만듦', 전체, str(e)[:120])
            continue
        줄들.append(클래스 + ' ' + ' '.join(n + ':' + t.replace(' ', '') for n, t in 칸들))
        읽음 = {}
        for o in 오브젝트들:
            try:
                t = o.read_typetree(nodes=nodes, check_read=True)
            except Exception:
                continue
            이름 = t.get('m_Name') or str(o.path_id)
            if 이름 in 읽음:
                이름 += '#' + str(o.path_id)
            읽음[이름] = {k: v for k, v in t.items() if k not in 공통칸}
            자리표[(id(o.assets_file), o.path_id)] = 클래스 + '/' + 이름
            읽힌.append((o, 읽음[이름]))
        if 읽음:
            값들[클래스] = 읽음
    # 이름을 달아 상한을 넘으면 묶음 밖 이름 · 모든 이름 순서로 뺀다. 이름 때문에 값 전체를 잃지 않게
    이름없는글 = json.dumps(값들, ensure_ascii=False, default=str)
    for o, 값 in 읽힌:
        참조이어주기(값, 참조해석기(o, 파일들, 자리표))
    묶음안글 = json.dumps(값들, ensure_ascii=False, default=str)
    실패 = {}
    for o, 값 in 읽힌:
        참조이어주기(값, 참조해석기(o, 파일들, 자리표, 실패))
    if 실패:
        print('참조 이름을 못 읽음', 실패)
    글 = json.dumps(값들, ensure_ascii=False, default=str)
    for 덜, 왜 in ((묶음안글, '묶음 밖 이름'), (이름없는글, '참조 이름')):
        if len(글) <= 값상한:
            break
        print('너무 커서 ' + 왜 + '을 빼고 쓴다', len(글))
        글 = 덜
    if len(글) > 값상한:
        print('값이 너무 커서 안 쓴다', len(글))
        return 0
    쓰기(자료, 'game-types.txt', '\n'.join(줄들) + '\n')
    쓰기(자료, 'game-build-data.json', 글)
    장면충돌체쓰기(env, 자료)
    print('타입', len(줄들), '묶음 종류', len(값들))
    return 0


def main():
    압축파일, 풀곳, 자료 = sys.argv[1], sys.argv[2], sys.argv[3]
    try:
        zf = zipfile.ZipFile(압축파일)
    except (zipfile.BadZipFile, OSError) as e:
        print('zip 을 못 열었다', str(e)[:120])
        return 2
    with zf:
        계획 = 풀계획만들기([i.filename for i in zf.infolist() if not i.is_dir()])
        if 계획[0] == '막힘':
            print(계획[1])
            return 2
        if 계획[0] == '건너뜀':
            print(계획[1])
            return 3
        try:
            풀기(zf, 계획[1], 계획[2], 풀곳)
        except ValueError as e:
            print(str(e))
            return 2
    return 읽기(풀곳, 자료)


def 자체검사():
    assert all(위험한이름인가(x) for x in ('../evil', 'G_Data/../../evil', '/etc/passwd', 'C:/evil', 'G_Data\\..\\evil', 'a\0b')), '위험한 이름'
    assert not 위험한이름인가('G_Data/Managed/A..dll') and not 위험한이름인가('G_Data/a.b'), '..이 이름 안에 든 것은 괜찮다'

    계획 = 풀계획만들기([
        'Cats Go.exe', 'Cats Go_Data/Managed/A.dll', 'Cats Go_Data/globalgamemanagers', 'Cats Go_Data/level0', 'Cats Go_Data/level0.resS',
        'Cats Go_Data/sharedassets0.resource', 'Cats Go_Data/StreamingAssets/video.mp4', 'Cats Go_Data/', 'UnityPlayer.dll',
    ])
    assert 계획 == ('풀기', 'Cats Go_Data', ['Cats Go_Data/Managed/A.dll', 'Cats Go_Data/globalgamemanagers', 'Cats Go_Data/level0']), 계획
    assert 풀계획만들기(['assets/bin/Data/Managed/A.dll', 'assets/bin/Data/data.unity3d'])[1] == 'assets/bin/Data'
    assert 풀계획만들기(['G.app/Contents/Resources/Data/Managed/A.dll'])[1] == 'G.app/Contents/Resources/Data'
    assert 풀계획만들기(['Managed/A.dll', 'level0']) == ('풀기', '', ['Managed/A.dll', 'level0'])
    assert 풀계획만들기(['G_Data/il2cpp_data/Metadata/global-metadata.dat', 'GameAssembly.dll']) == ('건너뜀', 'Managed 폴더가 없다(IL2CPP 빌드)')
    assert 풀계획만들기(['G_Data/Managed/A.dll', '../evil'])[0] == '막힘'
    assert 풀계획만들기(['G_Data/Managed/A.dll'] + ['G_Data/f%d' % i for i in range(항목상한)])[0] == '막힘', '항목 상한'

    assert dll이름('Assembly-CSharp') == 'Assembly-CSharp.dll'
    assert dll이름('Assembly-CSharp.dll') == 'Assembly-CSharp.dll'
    assert dll이름('Game.DLL') == 'Game.DLL'

    class BundleFile:
        def __init__(self, files):
            self.files = files
    class SerializedFile(BundleFile):
        pass
    안 = SerializedFile({1: object()})
    겹침 = object()
    표 = 파일표만들기({
        '/x/Cats Go_Data/data.unity3d': BundleFile({'globalgamemanagers.assets': 안, 'app.info': 겹침}),
        '/x/Cats Go_Data/app.info': 'top',
    })
    assert 표['globalgamemanagers.assets'] is 안, '묶음 안 파일도 이름으로 찾는다'
    assert 표['app.info'] == 'top' and 'data.unity3d' in 표, '이름이 겹치면 바깥 파일'
    assert 1 not in 표, 'SerializedFile 의 오브젝트 표는 펼치지 않는다'

    표 = {(1, 33043): 'MonsterDropData/Drop1', (2, 7): 'ItemData/Gem'}
    값 = {'ItemDropData': {'m_FileID': 0, 'm_PathID': 33043}, '목록': [{'m_FileID': 1, 'm_PathID': 7}, {'m_FileID': 0, 'm_PathID': 99}], '비움': {'m_FileID': 0, 'm_PathID': 0}, '안': {'x': {'m_FileID': 0, 'm_PathID': 33043}}}
    참조이어주기(값, lambda f, p: 표.get((1 if f == 0 else 2, p)))
    assert 값['ItemDropData'] == {'m_FileID': 0, 'm_PathID': 33043, '이름': 'MonsterDropData/Drop1'}, '같은 파일 참조에 이름을 단다(번호는 남긴다)'
    assert 값['목록'][0] == {'m_FileID': 1, 'm_PathID': 7, '이름': 'ItemData/Gem'}, '다른 파일 참조도 따라간다'
    assert 값['목록'][1] == {'m_FileID': 0, 'm_PathID': 99}, '해석이 None 이면(못 읽으면) 번호만'
    assert 값['비움'] == {'m_FileID': 0, 'm_PathID': 0} and 값['안']['x']['이름'] == 'MonsterDropData/Drop1', '빈 참조는 그대로 · 안쪽 칸도 따라간다'

    class 가짜외부:
        path = 'archive:/x/globalgamemanagers.assets'
    class 가짜파일:
        externals = [가짜외부()]
    class 가짜오브젝트:
        assets_file = 가짜파일()
    밖파일 = object()
    해석 = 참조해석기(가짜오브젝트(), {'globalgamemanagers.assets': 밖파일}, {(id(가짜오브젝트.assets_file), 5): 'A/a', (id(밖파일), 6): 'B/b'})
    assert 해석(0, 5) == 'A/a' and 해석(1, 6) == 'B/b' and 해석(2, 6) is None and 해석(0, 6) is None, '참조 해석기'

    class 종류:
        def __init__(self, name):
            self.name = name
    class 읽을것:
        def __init__(self, 종류이름, 트리):
            self.type, self.트리 = 종류(종류이름), 트리
        def read_typetree(self, check_read=False):
            return self.트리
        def peek_name(self):
            return self.트리.get('m_Name')
    class 프리팹파일:
        externals = []
        objects = {
            10: 읽을것('GameObject', {'m_Name': 'B3_MonsterGhost_Wave1'}),
            11: 읽을것('MonoBehaviour', {'m_GameObject': {'m_FileID': 0, 'm_PathID': 10}, 'm_Name': ''}),
            12: 읽을것('Material', {'m_Name': 'Ghost_Mat'}),
            13: 읽을것('Transform', {'m_GameObject': {'m_FileID': 0, 'm_PathID': 99}}),
        }
    class 프리팹오브젝트:
        assets_file = 프리팹파일()
    실패 = {}
    assert 참조해석기(프리팹오브젝트(), {}, {})(0, 10) is None, '실패를 안 주면 묶음 안만 잇는다'
    해석 = 참조해석기(프리팹오브젝트(), {}, {}, 실패)
    assert 해석(0, 10) == 'GameObject/B3_MonsterGhost_Wave1', '게임 오브젝트(프리팹)를 가리키면 그 이름 — MonsterSpawnData.Monster'
    assert 해석(0, 11) == 'GameObject/B3_MonsterGhost_Wave1', '컴포넌트를 가리키면 붙은 게임 오브젝트 이름'
    assert 해석(0, 12) == 'Material/Ghost_Mat', '자기 이름이 있는 애셋은 그 이름'
    assert 해석(0, 13) is None and 해석(0, 77) is None and 실패 == {}, '게임 오브젝트를 못 찾거나 없는 번호면 번호만'
    class 깨진것(읽을것):
        def peek_name(self):
            raise ValueError('x')
    프리팹파일.objects[14] = 깨진것('Mesh', {})
    assert 해석(0, 14) is None and 실패 == {'ValueError': 1}, '못 읽은 것은 센다'

    대상 = tempfile.mkdtemp(prefix='build-data-check-')
    try:
        검사들(대상)
    finally:
        shutil.rmtree(대상, ignore_errors=True)
    print('자체 검사 통과')
    return 0


def 검사들(대상):
    assert 자리계산(대상, 'G_Data/../../evil', 7) is None and 자리계산(대상, 'G_Data/a/b', 7) == os.path.join(대상, 'a', 'b')
    바탕 = io.BytesIO()
    with zipfile.ZipFile(바탕, 'w') as z:
        z.writestr('G_Data/Managed/A.dll', 'dll')
        z.writestr('G_Data/sub/x.assets', 'assets')
        z.writestr('G_Data/big', 'x' * 100)
    with zipfile.ZipFile(바탕) as z:
        풀기(z, 'G_Data', ['G_Data/Managed/A.dll', 'G_Data/sub/x.assets'], os.path.join(대상, 'out'))
        assert open(os.path.join(대상, 'out', 'Managed', 'A.dll')).read() == 'dll'
        assert open(os.path.join(대상, 'out', 'sub', 'x.assets')).read() == 'assets'
        for 나쁜 in (lambda: 풀기(z, 'G_Data', ['G_Data/big'], os.path.join(대상, 'small'), 50), lambda: 풀기(z, 'G_Data', ['G_Data/sub/x.assets'], os.path.join(대상, 'out'))):
            try:
                나쁜()
            except (ValueError, FileExistsError):
                pass
            else:
                raise AssertionError('상한을 넘거나 있는 파일을 덮었다')
    # 자리 밖 항목은 쓰지 않고 던진다
    밖 = io.BytesIO()
    with zipfile.ZipFile(밖, 'w') as z:
        z.writestr('G_Data/../../evil.txt', 'x')
    with zipfile.ZipFile(밖) as z:
        try:
            풀기(z, 'G_Data', ['G_Data/../../evil.txt'], os.path.join(대상, 'out2'))
        except ValueError:
            pass
        else:
            raise AssertionError('자리 밖 항목을 풀었다')
    assert not os.path.exists(os.path.join(대상, 'evil.txt')) and not os.path.exists(os.path.join(os.path.dirname(대상), 'evil.txt'))


if __name__ == '__main__':
    sys.exit(자체검사() if sys.argv[1:] == ['--self-check'] else main())
