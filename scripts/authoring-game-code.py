# 게임 dll 의 타입 · 필드 · 메서드 IL 을 이름을 풀어 글 파일(game-code/<dll>.txt)로 남긴다 — fun QA 엔진 설계 세션이 게임 규칙을 게임 코드에서 읽는다 (도메인/게임-플레이 "게임 규칙 배우기" 1)
# authoring-game-build-data.py 가 자식 uid · 빈 환경 · -I 로 불러 쓴다. 믿을 수 없는 고객 빌드라 dll 을 실행하지 않고 바이트만 읽는다. 표준 라이브러리만 쓴다(작성 이미지에 새 패키지를 안 넣는다)
# 자체 검사: python3 -I authoring-game-code.py --self-check (scripts/fixtures/game-code 의 시험용 dll 셋)
import json
import os
import re
import shutil
import struct
import sys
import tempfile

# 한 dll 글 · 모두 합친 글 상한 — 넘는 dll 은 안 쓴다(CAT 빌드 두 dll 이 3MB)
글상한 = 20_000_000
전체상한 = 40_000_000

# 메타데이터 표 번호마다 칸 너비 — 0 은 그 자리에서 정한다(ECMA-335 II.22). 문자열 · GUID · blob 힙 번호와 표 · 묶은 번호 너비가 dll 마다 다르다
_표 = {0: 'H S G G G', 1: 'RSC S S', 2: 'I S S TDOR i4 i6', 3: 'i4', 4: 'H S B', 5: 'i6', 6: 'I H H S B i8', 7: 'i8', 8: 'H H S', 9: 'i2 TDOR',
      10: 'MRP S B', 11: 'H HC B', 12: 'HCA CAT B', 13: 'HFM B', 14: 'H HDS B', 15: 'H I i2', 16: 'I i4', 17: 'B', 18: 'i2 i20', 19: 'i20',
      20: 'H S TDOR', 21: 'i2 i23', 22: 'i23', 23: 'H S B', 24: 'H i6 HS', 25: 'i2 MDOR MDOR', 26: 'S', 27: 'B', 28: 'H MF S i26', 29: 'I i4',
      30: 'I I', 31: 'I', 32: 'I H H H H I B S S', 33: 'I', 34: 'I I I', 35: 'H H H H I B S S B', 36: 'I i35', 37: 'I I I i35', 38: 'I S B',
      39: 'I I S S IMPL', 40: 'I I S IMPL', 41: 'i2 i2', 42: 'H H TOMD S', 43: 'MDOR B', 44: 'i42 TDOR'}
_묶음 = {'TDOR': ([2, 1, 27], 2), 'HC': ([4, 8, 23], 2), 'HCA': ([6, 4, 1, 2, 8, 9, 10, 0, 14, 23, 20, 17, 26, 27, 32, 35, 38, 39, 40, 42, 44, 43], 5),
        'HFM': ([4, 8], 1), 'HDS': ([2, 6, 32], 2), 'MRP': ([2, 1, 26, 6, 27], 3), 'HS': ([20, 23], 1), 'MDOR': ([6, 10], 1), 'MF': ([4, 6], 1),
        'IMPL': ([38, 35, 39], 2), 'CAT': ([6, 10], 3), 'RSC': ([0, 26, 35, 1], 2), 'TOMD': ([2, 6], 1)}
# 연산 코드 — 한 바이트 · 뒤에 붙는 값 종류(ECMA-335 III)
_한 = {0: 'nop', 1: 'break', 0x14: 'ldnull', 0x15: 'ldc.i4.m1', 0x25: 'dup', 0x26: 'pop', 0x2a: 'ret', 0x7a: 'throw', 0x8e: 'ldlen', 0xdc: 'endfinally'}
for _k, _n in enumerate('ldarg.0 ldarg.1 ldarg.2 ldarg.3 ldloc.0 ldloc.1 ldloc.2 ldloc.3 stloc.0 stloc.1 stloc.2 stloc.3'.split()): _한[2 + _k] = _n
for _k in range(9): _한[0x16 + _k] = 'ldc.i4.%d' % _k
for _s, _ns in ((0x46, 'ldind.i1 ldind.u1 ldind.i2 ldind.u2 ldind.i4 ldind.u4 ldind.i8 ldind.i ldind.r4 ldind.r8 ldind.ref stind.ref stind.i1 stind.i2 stind.i4 stind.i8 stind.r4 stind.r8'),
                (0x58, 'add sub mul div div.un rem rem.un and or xor shl shr shr.un neg not conv.i1 conv.i2 conv.i4 conv.i8 conv.r4 conv.r8 conv.u4 conv.u8'),
                (0x90, 'ldelem.i1 ldelem.u1 ldelem.i2 ldelem.u2 ldelem.i4 ldelem.u4 ldelem.i8 ldelem.i ldelem.r4 ldelem.r8 ldelem.ref stelem.i stelem.i1 stelem.i2 stelem.i4 stelem.i8 stelem.r4 stelem.r8 stelem.ref'),
                (0xd1, 'conv.u2 conv.u1 conv.i conv.ovf.i conv.ovf.u add.ovf add.ovf.un mul.ovf mul.ovf.un sub.ovf sub.ovf.un')):
    for _k, _n in enumerate(_ns.split()): _한[_s + _k] = _n
_한[0x76] = 'conv.r.un'; _한[0xe0] = 'conv.u'
_한바이트 = {0x0e: 'ldarg.s', 0x0f: 'ldarga.s', 0x10: 'starg.s', 0x11: 'ldloc.s', 0x12: 'ldloca.s', 0x13: 'stloc.s', 0x1f: 'ldc.i4.s'}
_토큰 = {0x27: 'jmp', 0x28: 'call', 0x29: 'calli', 0x6f: 'callvirt', 0x70: 'cpobj', 0x71: 'ldobj', 0x72: 'ldstr', 0x73: 'newobj', 0x74: 'castclass', 0x75: 'isinst',
       0x79: 'unbox', 0x7b: 'ldfld', 0x7c: 'ldflda', 0x7d: 'stfld', 0x7e: 'ldsfld', 0x7f: 'ldsflda', 0x80: 'stsfld', 0x81: 'stobj', 0x8c: 'box', 0x8d: 'newarr',
       0x8f: 'ldelema', 0xa3: 'ldelem', 0xa4: 'stelem', 0xa5: 'unbox.any', 0xc2: 'refanyval', 0xc6: 'mkrefany', 0xd0: 'ldtoken'}
_분기 = 'br brfalse brtrue beq bge bgt ble blt bne.un bge.un bgt.un ble.un blt.un'.split()
_FE = {1: 'ceq', 2: 'cgt', 3: 'cgt.un', 4: 'clt', 5: 'clt.un', 0x0f: 'localloc', 0x11: 'endfilter', 0x13: 'volatile.', 0x14: 'tail.', 0x17: 'cpblk', 0x18: 'initblk', 0x1a: 'rethrow', 0x1d: 'refanytype', 0x1e: 'readonly.'}
_FE토큰 = {6: 'ldftn', 7: 'ldvirtftn', 0x15: 'initobj', 0x16: 'constrained.', 0x1c: 'sizeof'}
_FE둘 = {9: 'ldarg', 0xa: 'ldarga', 0xb: 'starg', 0xc: 'ldloc', 0xd: 'ldloca', 0xe: 'stloc'}


class Dll:
    """dll 바이트 하나 — 표 자리만 먼저 세고 이름 · IL 은 부를 때 읽는다. 틀린 바이트면 IndexError · struct.error · ValueError 가 난다"""

    def __init__(self, d):
        self.d = d
        pe = self.u('<I', 0x3c)
        nsec, opt = self.u('<H', pe + 6), self.u('<H', pe + 20)
        self.secs = [struct.unpack_from('<IIII', d, pe + 24 + opt + i * 40 + 8) for i in range(nsec)]
        dd = pe + 24 + (96 if self.u('<H', pe + 24) == 0x10b else 112)
        md = self.off(self.u('<I', self.off(self.u('<I', dd + 14 * 8)) + 8))
        p = md + 16 + self.u('<I', md + 12)
        self.힙 = {}
        수, p = self.u('<H', p + 2), p + 4
        for _ in range(수):
            o = self.u('<I', p)
            e = d.index(b'\0', p + 8)
            self.힙[d[p + 8:e].decode('ascii', 'replace')] = md + o
            p = (e + 4) & ~3
        t = self.힙.get('#~', self.힙.get('#-'))
        hs, valid = d[t + 6], self.u('<Q', t + 8)
        q = t + 24
        self.줄수 = {}
        for i in range(64):
            if valid >> i & 1:
                if i not in _표:
                    raise ValueError('모르는 메타데이터 표 %d' % i)
                self.줄수[i] = self.u('<I', q)
                q += 4
        if hs & 0x40:
            q += 4
        크기 = {'S': 4 if hs & 1 else 2, 'G': 4 if hs & 2 else 2, 'B': 4 if hs & 4 else 2, 'H': 2, 'I': 4}
        for k, (표들, 비트) in _묶음.items():
            크기[k] = 4 if max(self.줄수.get(x, 0) for x in 표들) >= (1 << (16 - 비트)) else 2
        self.칸 = {}
        self.자리 = {}
        for i in sorted(self.줄수):
            self.칸[i] = [크기[c] if c in 크기 else (4 if self.줄수.get(int(c[1:]), 0) > 0xffff else 2) for c in _표[i].split()]
            self.자리[i] = q
            q += self.줄수[i] * sum(self.칸[i])
        if q > len(d):
            raise ValueError('메타데이터 표가 파일 밖으로 나간다')

    def u(self, f, o):
        return struct.unpack_from(f, self.d, o)[0]

    def off(self, rva):
        for vs, va, rs, rp in self.secs:
            if va <= rva < va + max(vs, rs):
                return rva - va + rp
        raise ValueError('RVA 가 어느 구역에도 없다')

    def 줄(self, 표, i):
        o, r = self.자리[표] + i * sum(self.칸[표]), []
        for w in self.칸[표]:
            r.append(self.u('<I' if w == 4 else '<H', o))
            o += w
        return r

    def s(self, o):
        p = self.힙['#Strings'] + o
        return self.d[p:self.d.index(b'\0', p)].decode('utf8', 'replace')

    def 길이(self, p):
        b = self.d[p]
        if b & 0x80 == 0:
            return b, p + 1
        if b & 0xc0 == 0x80:
            return ((b & 0x3f) << 8) | self.d[p + 1], p + 2
        return ((b & 0x1f) << 24) | (self.d[p + 1] << 16) | (self.d[p + 2] << 8) | self.d[p + 3], p + 4

    def 이름(self):
        return self.s(self.줄(32, 0)[7]) if self.줄수.get(32) else ''

    def 참조들(self):
        return [self.s(self.줄(35, i)[6]) for i in range(self.줄수.get(35, 0))]

    def _이름표(self):
        if hasattr(self, 'td'):
            return
        self.td = [self.줄(2, i) for i in range(self.줄수.get(2, 0))]
        self.tdn = [(self.s(r[2]) + '.' if self.s(r[2]) else '') + self.s(r[1]) for r in self.td]
        for i in range(self.줄수.get(41, 0)):
            n, e = self.줄(41, i)
            self.tdn[n - 1] = self.tdn[e - 1] + '/' + self.s(self.td[n - 1][1])
        self.fn = [self.s(self.줄(4, i)[1]) for i in range(self.줄수.get(4, 0))]
        self.md = [self.줄(6, i) for i in range(self.줄수.get(6, 0))]
        self.fo, self.mo = [''] * len(self.fn), [''] * len(self.md)
        for k in range(len(self.td)):
            for 칸, 목록 in ((4, self.fo), (5, self.mo)):
                끝 = self.td[k + 1][칸] if k + 1 < len(self.td) else len(목록) + 1
                for j in range(self.td[k][칸], 끝):
                    목록[j - 1] = self.짧은(k)

    def 짧은(self, k):
        return self.tdn[k].split('.')[-1]

    def tdor(self, v, 표들=(2, 1, 27), 비트=2):
        tb, i = 표들[v & ((1 << 비트) - 1)], (v >> 비트) - 1
        if tb == 2:
            return self.짧은(i)
        if tb == 1:
            return self.s(self.줄(1, i)[1])
        if tb == 27:
            p = self.힙['#Blob'] + self.줄(27, i)[0]
            n, p = self.길이(p)
            if n > 1 and self.d[p] == 0x15:
                v2, _ = self.길이(p + 2)
                return self.tdor(v2) + '<>'
            return 'TypeSpec#%d' % i
        return '?'

    def 토큰(self, v):
        tb, i = v >> 24, (v & 0xffffff) - 1
        if tb == 4:
            return self.fo[i] + '::' + self.fn[i]
        if tb == 6:
            return self.mo[i] + '::' + self.s(self.md[i][3])
        if tb == 10:
            r = self.줄(10, i)
            return self.tdor(r[0], (2, 1, 26, 6, 27), 3) + '::' + self.s(r[1])
        if tb in (1, 2, 27):
            return self.tdor(((i + 1) << 2) | (2, 1, 27).index(tb))
        if tb == 0x2b:
            m = self.줄(43, i)[0]
            return self.토큰((6 if m & 1 == 0 else 10) << 24 | (m >> 1)) + '<>'
        if tb == 0x70:
            n, p = self.길이(self.힙['#US'] + i + 1)
            return repr(self.d[p:p + max(n - 1, 0)].decode('utf-16le', 'replace'))
        return hex(v)

    def il(self, rva):
        d, o = self.d, self.off(rva)
        if d[o] & 3 == 2:
            n, o = d[o] >> 2, o + 1
        else:
            n, o = self.u('<I', o + 4), o + (self.u('<H', o) >> 12) * 4
        if o + n > len(d):
            raise ValueError('메서드 몸이 파일 밖으로 나간다')
        i, 줄들 = 0, []
        while i < n:
            at, b = i, d[o + i]
            i += 1
            if b == 0xfe:
                c = d[o + i]
                i += 1
                if c in _FE토큰:
                    글 = _FE토큰[c] + ' ' + self.토큰(self.u('<I', o + i)); i += 4
                elif c in _FE둘:
                    글 = '%s %d' % (_FE둘[c], self.u('<H', o + i)); i += 2
                else:
                    글 = _FE.get(c, 'fe.%02x' % c); i += 1 if c == 0x12 else 0
            elif b in _한바이트:
                글 = '%s %d' % (_한바이트[b], struct.unpack_from('<b', d, o + i)[0]); i += 1
            elif b == 0x20:
                글 = 'ldc.i4 %d' % struct.unpack_from('<i', d, o + i)[0]; i += 4
            elif b == 0x21:
                글 = 'ldc.i8 %d' % struct.unpack_from('<q', d, o + i)[0]; i += 8
            elif b == 0x22:
                글 = 'ldc.r4 %.6g' % struct.unpack_from('<f', d, o + i)[0]; i += 4
            elif b == 0x23:
                글 = 'ldc.r8 %.10g' % struct.unpack_from('<d', d, o + i)[0]; i += 8
            elif 0x2b <= b <= 0x37 or b == 0xde:
                v = struct.unpack_from('<b', d, o + i)[0]; i += 1
                글 = '%s.s ->%d' % ('leave' if b == 0xde else _분기[b - 0x2b], i + v)
            elif 0x38 <= b <= 0x44 or b == 0xdd:
                v = struct.unpack_from('<i', d, o + i)[0]; i += 4
                글 = '%s ->%d' % ('leave' if b == 0xdd else _분기[b - 0x38], i + v)
            elif b == 0x45:
                k = self.u('<I', o + i); i += 4
                if k > n:
                    raise ValueError('switch 갈래가 메서드보다 크다')
                갈 = [struct.unpack_from('<i', d, o + i + 4 * j)[0] for j in range(k)]; i += 4 * k
                글 = 'switch ' + str([i + x for x in 갈])
            elif b in _토큰:
                글 = _토큰[b] + ' ' + self.토큰(self.u('<I', o + i)); i += 4
            else:
                글 = _한.get(b, 'op%02x' % b)
            줄들.append('%d: %s' % (at, 글))
        return 줄들

    def 글(self):
        """타입마다 `#### type <전체 이름> extends <부모>` · `fields:` · 메서드마다 `== method <이름>` 과 IL 줄. 규칙 근거 `게임 코드:<dll>:<타입>::<메서드>` 는 이 두 머리 줄로 찾는다"""
        self._이름표()
        out = []
        for k, r in enumerate(self.td):
            out.append('#### type %s extends %s' % (self.tdn[k], self.tdor(r[3]) if r[3] else '-'))
            fe = self.td[k + 1][4] if k + 1 < len(self.td) else len(self.fn) + 1
            out.append('fields: ' + ', '.join(self.fn[j - 1] for j in range(r[4], fe)))
            me = self.td[k + 1][5] if k + 1 < len(self.td) else len(self.md) + 1
            for j in range(r[5], me):
                m = self.md[j - 1]
                out.append('== method ' + self.s(m[3]) + ('' if m[0] else ' (몸 없음)'))
                if m[0]:
                    try:
                        out.extend(self.il(m[0]))
                    except (IndexError, ValueError, struct.error) as e:
                        out.append('(IL 을 못 읽음: %s)' % str(e)[:80])
        return '\n'.join(out) + '\n'


def 쓰기(관리, 데이터, 남기기, 거르기=lambda 이름: True):
    """Managed 폴더의 dll 을 읽어 고른 것을 남기기(파일 이름, 글)로 쓴다. 고르는 것은 데이터 묶음을 정의한 dll(데이터)과 그 dll 을 참조하는 dll 이다. 외부 라이브러리는 게임 dll 을 참조하지 않아 빠진다.
    데이터 묶음이 없는 빌드면 Assembly-CSharp 를 데이터 자리에 둔다. 다 쓰지 못한 게임 dll 이 있으면 그 이름을 skipped.json 에 남긴다 — 그 dll 이 읽는 필드를 몰라 "게임이 읽지 않는 필드" 를 정하지 않는다(authoring-funqa-code.ts).
    돌려주는 것은 쓴 dll 이름"""
    씨앗 = {x[:-4] if x.lower().endswith('.dll') else x for x in 데이터} or {'Assembly-CSharp'}
    dll들, 못쓴 = {}, []
    for f in sorted(os.listdir(관리)):
        if not f.lower().endswith('.dll') or not 거르기(f[:-4]):
            continue
        몸 = b''
        try:
            with open(os.path.join(관리, f), 'rb') as h:
                몸 = h.read()
            dll = Dll(몸)
            이름 = dll.이름() or f[:-4]
            # 파일 이름으로 쓴다 — 고객 dll 이 적은 이름이라 자료 폴더 밖으로 새는 글자를 막는다
            if re.fullmatch(r'[A-Za-z0-9_-][A-Za-z0-9._-]{0,120}', 이름) is None:
                raise ValueError('파일 이름으로 쓸 수 없는 이름이다')
            dll들[이름] = dll
        except (OSError, IndexError, ValueError, KeyError, struct.error) as e:
            print('게임 코드를 못 읽음', f, str(e)[:80])
            # 외부 라이브러리는 게임 dll 이름을 담지 않는다
            if 몸 == b'' or f[:-4] in 씨앗 or any(x.encode() in 몸 for x in 씨앗):
                못쓴.append(f)
    쓴, 합 = [], 0
    for 이름 in sorted(이름 for 이름, dll in dll들.items() if 이름 in 씨앗 or 씨앗 & set(dll.참조들())):
        try:
            글 = dll들[이름].글()
        except (IndexError, ValueError, KeyError, struct.error) as e:
            print('게임 코드를 못 풀었다', 이름, str(e)[:80])
            못쓴.append(이름)
            continue
        if len(글) > 글상한 or 합 + len(글) > 전체상한:
            print('게임 코드가 너무 커서 안 쓴다', 이름, len(글))
            못쓴.append(이름)
            continue
        if '\n(IL 을 못 읽음' in 글:
            못쓴.append(이름)
        남기기(이름 + '.txt', 글)
        쓴.append(이름)
        합 += len(글)
    if 못쓴:
        남기기('skipped.json', json.dumps(못쓴, ensure_ascii=False))
    return 쓴


def 자체검사():
    관리 = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures', 'game-code')
    남김 = {}
    쓴 = 쓰기(관리, ['Game.Data'], lambda 이름, 글: 남김.__setitem__(이름, 글))
    assert 쓴 == ['Game.Data', 'Game.Logic'], 쓴
    로직 = 남김['Game.Logic.txt']
    assert '#### type Game.Logic.Spawner extends Object' in 로직, 로직[:300]
    assert '#### type Game.Logic.Spawner/Inner extends Object' in 로직
    assert '== method SpawnWave' in 로직 and 'fields: Rest' in 로직
    assert 'ldfld WaveData::SpawnCount' in 로직, '다른 dll 의 필드 이름을 푼다'
    assert "ldstr 'too many'" in 로직 and 'ldc.r4 1.5' in 로직 and 'switch [' in 로직
    assert '#### type Game.Data.WaveData extends Object' in 남김['Game.Data.txt']
    assert 쓰기(관리, [], lambda *_: None) == [], 'Assembly-CSharp 가 없으면 아무것도 안 쓴다'
    assert 쓰기(관리, ['Game.Data'], lambda *_: None, lambda 이름: 이름 != 'Game.Logic') == ['Game.Data']
    깨진 = bytearray(open(os.path.join(관리, 'Lib.dll'), 'rb').read())
    for 자리 in (0x3c, 0x80, 0x200):
        try:
            Dll(bytes(깨진[:자리])).글()
        except (IndexError, ValueError, KeyError, struct.error):
            pass
    assert 'skipped.json' not in 남김, '다 쓴 빌드에는 표시가 없다'
    with tempfile.TemporaryDirectory() as 임시:
        for f in os.listdir(관리):
            shutil.copy(os.path.join(관리, f), 임시)

        def 못쓴것(데이터=('Game.Data',)):
            남김 = {}
            쓰기(임시, 데이터, lambda 이름, 글: 남김.__setitem__(이름, 글))
            return json.loads(남김.get('skipped.json', '[]'))

        for 이름, 글자, 기대 in (('Broken.dll', b'MZ Game.Data', ['Broken.dll']), ('Broken.dll', b'MZ Newtonsoft', []), ('Broken.dll', b'', ['Broken.dll']), ('Game.Data.dll', b'MZ', ['Game.Data.dll'])):
            자리 = os.path.join(임시, 이름)
            앞 = open(자리, 'rb').read() if os.path.exists(자리) else None
            open(자리, 'wb').write(글자)
            assert 못쓴것() == 기대, (이름, 글자, 못쓴것())
            os.remove(자리) if 앞 is None else open(자리, 'wb').write(앞)
        global 글상한
        앞상한, 글상한 = 글상한, 100
        assert 못쓴것() == ['Game.Data', 'Game.Logic'], '너무 커서 안 쓴 dll'
        글상한 = 앞상한
        il, Dll.il = Dll.il, lambda self, rva: (_ for _ in ()).throw(ValueError('깨진 메서드'))
        assert 못쓴것() == ['Game.Data', 'Game.Logic'], 'IL 을 못 읽은 메서드가 있는 dll'
        Dll.il = il
        assert 못쓴것() == []
    print('자체 검사 통과')


if __name__ == '__main__' and sys.argv[1:] == ['--self-check']:
    자체검사()
