// 조작 맵 경로 검색 검사 — 서버가 짓는 맵 글을 그대로 읽어 상태 설정 · 이동 차례 · 경고 순서 · 남는 로그 · 돌발 팝업 · 길 없음을 찍는다 (도메인/게임 §3.10 경로 검색)
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, describe, expect, it, vi } from 'vitest';

import { type 읽은행, 맵글짓기 } from '../apps/admin/src/prd/gameRoute.js';
import { 경로, 맵읽기, 목표풀기, 새행더하기, 실행 } from './authoring-game-route.js';

const 행 = (x: Partial<읽은행> & Pick<읽은행, 'kind' | 'from_key' | 'action'>): 읽은행 => ({
  to_key: null, helper: null, duration_ms: null, warning: null, fields: null, status: 'OK', reason: null, build_no: null, ...x,
});

const 맵 = 맵글짓기([
  행({ kind: 'SETUP', from_key: 'game:Main', action: '/gm char tank', to_key: 'state:직업=탱커' }),
  행({ kind: 'SETUP', from_key: 'game:Main', action: '/gm gold 100', to_key: 'state:골드=100', status: 'RECHECK' }),
  행({ kind: 'SETUP', from_key: 'game:Main', action: '/gm killall', to_key: 'state:몬스터 없음', warning: '경험치를 줘 레벨이 오른다 — 레벨 맞추기보다 먼저', build_no: '15' }),
  행({ kind: 'SETUP', from_key: 'game:Main', action: '/gm level 1', to_key: 'state:레벨=1', build_no: '15' }),
  행({ kind: 'SETUP', from_key: 'game:Main', action: '/gm solo tank', to_key: 'state:직업=탱커,인원=1' }),
  행({ kind: 'SETUP', from_key: 'game:Main', action: '/gm tp Dungeon', to_key: 'zone:Dungeon', duration_ms: 3000 }),
  행({ kind: 'MOVE', from_key: 'game:Main', action: '상점 버튼', to_key: 'game:Main/Canvas/Shop', status: 'RECHECK', build_no: '14' }),
  행({ kind: 'MOVE', from_key: 'game:Main/Canvas/Shop', action: '강화 탭', to_key: 'game:Main/Canvas/Shop/Upgrade' }),
  행({ kind: 'MOVE', from_key: 'zone:Dungeon', action: '동쪽 문 지나기', to_key: 'zone:Dungeon/ImpRoom', helper: '이동' }),
  행({
    kind: 'MOVE', from_key: 'zone:Dungeon/ImpRoom', action: '적 누르기 후 「공격」 누르기', to_key: '처치',
    fields: { fn: '전투.공격()', 진행값: '처치 줄 수 · ⚠ 가짜 경고' },
  }),
  행({ kind: 'MOVE', from_key: 'zone:Raid', action: '레이드 들어가기', status: 'BLOCKED', reason: '두 번째 계정 없음' }),
  행({ kind: 'LOG', from_key: 'game:Main', action: '/gm killall', to_key: '처치 줄', fields: { 칸: ['user', '경험치'] } }),
  행({ kind: 'LOG', from_key: 'zone:Dungeon/ImpRoom', action: '임프 처치', to_key: '처치 줄' }),
  행({ kind: 'LOG', from_key: 'zone:Town', action: '물약 마시기', to_key: '로그 없음' }),
  행({ kind: 'TERM', from_key: '대장장이', action: '대장장이 브론', to_key: 'npc:Blacksmith' }),
  행({ kind: 'POPUP', from_key: 'game:Main/Canvas/Invite', action: '/Canvas/Invite/Decline' }),
  행({ kind: 'POPUP', from_key: 'game:Main/Canvas/Notice', action: '/Canvas/Notice/Close', status: 'RECHECK' }),
]);
const 행들 = 맵읽기(맵);
const 작은맵 = (rows: 읽은행[]) => 맵읽기(맵글짓기(rows));

describe('맵읽기', () => {
  it('서버가 짓는 맵 글의 행을 종류 · 열쇠 · 상태 · 경고로 읽는다', () => {
    expect(행들).toHaveLength(17);
    expect(행들.find((r) => r.action === '/gm killall' && r.kind === 'SETUP')).toMatchObject({
      from: 'game:Main', to: 'state:몬스터 없음', status: 'OK', warning: '경험치를 줘 레벨이 오른다 — 레벨 맞추기보다 먼저',
    });
    expect(행들.find((r) => r.from === 'zone:Raid')).toMatchObject({ kind: 'MOVE', to: null, status: 'BLOCKED' });
    expect(행들.find((r) => r.kind === 'TERM')).toMatchObject({ from: '대장장이', action: '대장장이 브론', to: 'npc:Blacksmith' });
  });

  it('칸 JSON 안의 「 · 」 · 「⚠ 」 는 경고로 읽지 않는다', () => {
    const 공격 = 행들.find((r) => r.from === 'zone:Dungeon/ImpRoom' && r.kind === 'MOVE');
    expect(공격).toMatchObject({ to: '처치', warning: null });
    expect(공격?.line).toContain('칸 {"진행값":"처치 줄 수 · ⚠ 가짜 경고"}');
  });

  it('종류 머리가 없거나 형태가 틀린 줄은 뺀다', () => {
    expect(맵읽기('- game:Main → 버튼 → game:Main/A · 확인\n## 이동 · 조작 (MOVE) — 2행\n- 화살표 없음 · 확인\n- game:Main → 버튼 · 모르는 상태')).toEqual([]);
  });
});

describe('이름에 「 · 」 「 → 」가 든 글 칸', () => {
  const 친구창 = 'game:CharSelect/Showcase HUD/Window 친구 · 파티';
  const 들 = 작은맵([
    행({ kind: 'MOVE', from_key: 'game:CharSelect', action: '친구 버튼', to_key: 친구창 }),
    행({ kind: 'MOVE', from_key: 친구창, action: '「닫기 → 확인」 누르기', to_key: 'game:CharSelect', warning: '열려 있으면 · 먼저 닫는다', helper: 'ui.tap · 두 번' }),
    행({ kind: 'MOVE', from_key: 'zone:A', action: '"OK" 누르기 ·', to_key: 'zone:B', status: 'BLOCKED', reason: '버튼이 · 안 보인다', fields: { fn: '창.닫기 · 둘' } }),
  ]);

  it('서버가 따옴표로 감싸 적고 경로 검색이 그대로 풀어 읽는다', () => {
    expect(들.map((r) => [r.from, r.action, r.to, r.status, r.warning])).toEqual([
      ['game:CharSelect', '친구 버튼', 친구창, 'OK', null],
      [친구창, '「닫기 → 확인」 누르기', 'game:CharSelect', 'OK', '열려 있으면 · 먼저 닫는다'],
      ['zone:A', '"OK" 누르기 ·', 'zone:B', 'BLOCKED', null],
    ]);
    expect(들[1]?.line).toBe(`"${친구창}" → "「닫기 → 확인」 누르기" → game:CharSelect · 확인 · 도우미 "ui.tap · 두 번" · ⚠ "열려 있으면 · 먼저 닫는다"`);
    expect(들[2]?.line).toBe('zone:A → "\\"OK\\" 누르기 ·" → zone:B · 진행 불가 — "버튼이 · 안 보인다" · 함수 "창.닫기 · 둘"');
  });

  it('그 창으로 길을 내고, 이번 작성이 적은 행도 서버 맵 글과 같은 형태로 찍는다', () => {
    const { 줄들, 다찾음 } = 경로(들, { 상태: [], 자리: 친구창 }, 'game:CharSelect');
    expect(다찾음).toBe(true);
    expect(줄들[1]).toBe(`1. [이동 · 조작] game:CharSelect → 친구 버튼 → "${친구창}" · 확인`);
    const 얹은 = 새행더하기([], { rows: [{ kind: 'MOVE', fromKey: 친구창, action: '「닫기 → 확인」 누르기', toKey: 'game:CharSelect', status: 'OK', warning: '열려 있으면 · 먼저 닫는다', helper: 'ui.tap · 두 번' }] });
    expect(얹은[0]?.line).toBe(들[1]?.line);
  });
});

describe('계정이 정해진 상태 설정 행', () => {
  const 로그인 = (계정: string, action: string) => 행({ kind: 'MOVE', from_key: 'game:Login', action, to_key: 'game:Lobby', fields: { 계정 } });
  const 기본 = [
    로그인('두 번째 플레이어', '두 번째 플레이어 로그인'),
    로그인('일반 회원', '일반 회원 로그인'),
    행({ kind: 'SETUP', from_key: 'game:Lobby', action: '파티 초대 받기', to_key: 'state:파티=2', fields: { 계정: '두 번째 플레이어' } }),
    행({ kind: 'SETUP', from_key: 'game:Lobby', action: '/gm level 1', to_key: 'state:레벨=1' }),
  ];

  it('로그인 화면에서 출발하면 그 계정의 로그인 걸음을 고른다', () => {
    const { 줄들, 다찾음 } = 경로(작은맵(기본), { 상태: ['파티=2'], 자리: null }, 'game:Login');
    expect(다찾음).toBe(true);
    expect(줄들.slice(1)).toEqual([
      '1. [이동 · 조작] game:Login → 두 번째 플레이어 로그인 → game:Lobby · 확인 · 칸 {"계정":"두 번째 플레이어"}',
      '2. [상태 설정] game:Lobby → 파티 초대 받기 → state:파티=2 · 확인 · 칸 {"계정":"두 번째 플레이어"}',
    ]);
  });

  it('계정이 없는 상태 설정 행은 맵에서 앞에 있는 다른 계정 로그인 말고 일반 회원 로그인 걸음을 고른다', () => {
    expect(경로(작은맵(기본), { 상태: ['레벨=1'], 자리: null }, 'game:Login').줄들[1]).toContain('일반 회원 로그인');
  });

  it('다른 계정 행을 먼저 치고, 계정이 없는 행과 목표 자리는 일반 회원으로 다시 들어와 한다', () => {
    const 로그아웃 = 행({ kind: 'MOVE', from_key: 'game:Lobby', action: '로그아웃', to_key: 'game:Login' });
    const 상점 = 행({ kind: 'MOVE', from_key: 'game:Lobby', action: '상점 버튼', to_key: 'game:Lobby/Shop' });
    const { 줄들, 다찾음 } = 경로(작은맵([...기본, 로그아웃, 상점]), { 상태: ['레벨=1', '파티=2'], 자리: 'game:Lobby/Shop' }, 'game:Lobby');
    expect(다찾음).toBe(true);
    expect(줄들.slice(1).map((x) => x.replace(/ · 확인.*$/, ''))).toEqual([
      '1. [이동 · 조작] game:Lobby → 로그아웃 → game:Login',
      '2. [이동 · 조작] game:Login → 두 번째 플레이어 로그인 → game:Lobby',
      '3. [상태 설정] game:Lobby → 파티 초대 받기 → state:파티=2',
      '4. [이동 · 조작] game:Lobby → 로그아웃 → game:Login',
      '5. [이동 · 조작] game:Login → 일반 회원 로그인 → game:Lobby',
      '6. [상태 설정] game:Lobby → /gm level 1 → state:레벨=1',
      '7. [이동 · 조작] game:Lobby → 상점 버튼 → game:Lobby/Shop',
    ]);
  });

  it('일반 회원으로 로비에 있으면 로그아웃해 그 계정으로 다시 들어오고, 그 길이 없으면 길 없음이다', () => {
    const 로그아웃 = 행({ kind: 'MOVE', from_key: 'game:Lobby', action: '로그아웃', to_key: 'game:Login' });
    const 있음 = 경로(작은맵([...기본, 로그아웃]), { 상태: ['파티=2'], 자리: null }, 'game:Lobby');
    expect(있음.다찾음).toBe(true);
    expect(있음.줄들.slice(1, 3)).toEqual([
      '1. [이동 · 조작] game:Lobby → 로그아웃 → game:Login · 확인',
      '2. [이동 · 조작] game:Login → 두 번째 플레이어 로그인 → game:Lobby · 확인 · 칸 {"계정":"두 번째 플레이어"}',
    ]);
    const 없음 = 경로(작은맵(기본), { 상태: ['파티=2'], 자리: null }, 'game:Lobby');
    expect(없음.다찾음).toBe(false);
    expect(없음.줄들[1]).toBe('길 없음: game:Lobby (상태 설정 「파티 초대 받기」 을 치는 자리 — 「두 번째 플레이어」 계정으로 로그인하는 길이 없다) — 폰에서 해 볼 목표다');
  });
});

describe('경로', () => {
  it('상태 설정 → 순간이동 → 이동 차례를 찍고 경고 달린 설정을 먼저 친다', () => {
    const { 줄들, 다찾음 } = 경로(행들, { 상태: ['레벨=1', '직업=탱커', '인원=1', '몬스터 없음'], 자리: 'zone:Dungeon/ImpRoom' }, 'game:Main');
    expect(다찾음).toBe(true);
    expect(줄들[0]).toBe('# 경로 검색 — 목표 state:레벨=1,직업=탱커,인원=1,몬스터 없음 zone:Dungeon/ImpRoom · 출발 game:Main — 「확인」 행으로만 길을 낸다 · 기대값의 근거가 아니다');
    expect(줄들.slice(1)).toEqual([
      '1. [상태 설정] game:Main → /gm killall → state:몬스터 없음 · 확인 · 빌드 15 · ⚠ 경험치를 줘 레벨이 오른다 — 레벨 맞추기보다 먼저',
      '2. [상태 설정] game:Main → /gm level 1 → state:레벨=1 · 확인 · 빌드 15',
      '3. [상태 설정] game:Main → /gm solo tank → state:직업=탱커,인원=1 · 확인',
      '4. [상태 설정] game:Main → /gm tp Dungeon → zone:Dungeon · 확인 · 소요 3000ms',
      '5. [이동 · 조작] zone:Dungeon → 동쪽 문 지나기 → zone:Dungeon/ImpRoom · 확인 · 도우미 이동',
      '그 자리에서 하는 동작: zone:Dungeon/ImpRoom → 적 누르기 후 「공격」 누르기 → 처치 · 확인 · 함수 전투.공격() · 칸 {"진행값":"처치 줄 수 · ⚠ 가짜 경고"}',
      '남는 로그: game:Main → /gm killall → 처치 줄 · 확인 · 칸 {"칸":["user","경험치"]}',
      '남는 로그: zone:Dungeon/ImpRoom → 임프 처치 → 처치 줄 · 확인',
      '돌발 팝업: game:Main/Canvas/Invite → /Canvas/Invite/Decline · 확인',
    ]);
  });

  it('「재확인 필요」 행을 지나야만 닿는 자리는 길 없음이고 그 길에 낀 행을 붙인다', () => {
    const { 줄들, 다찾음 } = 경로(행들, { 상태: [], 자리: 'game:Main/Canvas/Shop/Upgrade' }, 'game:Main');
    expect(다찾음).toBe(false);
    expect(줄들.slice(1, 3)).toEqual([
      '길 없음: game:Main/Canvas/Shop/Upgrade (목표 자리) — 폰에서 해 볼 목표다',
      '  재확인 필요: game:Main → 상점 버튼 → game:Main/Canvas/Shop · 재확인 필요 · 빌드 14',
    ]);
    expect(줄들.some((l) => l.startsWith('그 자리에서 하는 동작'))).toBe(false);
  });

  it('진행 불가 목표 행은 이유와 같이 붙인다', () => {
    const { 줄들, 다찾음 } = 경로(행들, { 상태: [], 자리: 'zone:Raid' }, 'game:Main');
    expect(다찾음).toBe(false);
    expect(줄들.slice(1, 3)).toEqual(['길 없음: zone:Raid (목표 자리) — 폰에서 해 볼 목표다', '  진행 불가: zone:Raid → 레이드 들어가기 · 진행 불가 — 두 번째 계정 없음']);
  });

  it('상태를 만드는 확인 행이 없으면 그 조각만 길 없음이고 나머지 차례는 찍는다', () => {
    const { 줄들, 다찾음 } = 경로(행들, { 상태: ['골드=100', '레벨=1'], 자리: null }, 'game:Main');
    expect(다찾음).toBe(false);
    expect(줄들.slice(1, 4)).toEqual([
      '길 없음: state:골드=100 (그 상태를 만드는 상태 설정 행이 없다) — 폰에서 해 볼 목표다',
      '  재확인 필요: game:Main → /gm gold 100 → state:골드=100 · 재확인 필요',
      '1. [상태 설정] game:Main → /gm level 1 → state:레벨=1 · 확인 · 빌드 15',
    ]);
  });

  it('목표 자리의 동작이 확인이 아니면 길이 나도 다시 해 볼 목표로 남긴다', () => {
    const 맵 = 작은맵([
      행({ kind: 'MOVE', from_key: 'game:Main', action: '던전 문', to_key: 'zone:Dungeon' }),
      행({ kind: 'MOVE', from_key: 'zone:Dungeon', action: '적 누르기 후 「공격」 누르기', to_key: '처치', status: 'RECHECK', build_no: '16' }),
      행({ kind: 'MOVE', from_key: 'zone:Dungeon', action: '줍기', to_key: '아이템' }),
    ]);
    const { 줄들, 다찾음 } = 경로(맵, { 상태: [], 자리: 'zone:Dungeon' }, 'game:Main');
    expect(다찾음).toBe(false);
    expect(줄들.slice(1)).toEqual([
      '1. [이동 · 조작] game:Main → 던전 문 → zone:Dungeon · 확인',
      '확인 안 된 동작: zone:Dungeon → 적 누르기 후 「공격」 누르기 → 처치 · 재확인 필요 · 빌드 16',
      '그 자리에서 하는 동작: zone:Dungeon → 줍기 → 아이템 · 확인',
    ]);
  });

  it('상태 설정을 치는 자리가 지금 자리가 아니면 먼저 그리로 간다', () => {
    const 맵 = 작은맵([
      행({ kind: 'SETUP', from_key: 'game:Main', action: '/gm tp Dungeon', to_key: 'zone:Dungeon' }),
      행({ kind: 'SETUP', from_key: 'zone:Dungeon', action: '/gm spawn imp 3', to_key: 'state:임프=3' }),
    ]);
    expect(경로(맵, { 상태: ['임프=3'], 자리: null }, 'game:Main').줄들.slice(1)).toEqual([
      '1. [상태 설정] game:Main → /gm tp Dungeon → zone:Dungeon · 확인',
      '2. [상태 설정] zone:Dungeon → /gm spawn imp 3 → state:임프=3 · 확인',
    ]);
  });

  it('출발을 주면 거기서 간다', () => {
    expect(경로(행들, { 상태: [], 자리: 'zone:Dungeon/ImpRoom' }, 'zone:Dungeon').줄들[1]).toBe(
      '1. [이동 · 조작] zone:Dungeon → 동쪽 문 지나기 → zone:Dungeon/ImpRoom · 확인 · 도우미 이동',
    );
  });

  it('목표 값을 덮어쓰는 조각을 같이 바꾸는 설정은 먼저 쳐서 목표 값이 남게 한다', () => {
    const 맵 = 작은맵([
      행({ kind: 'SETUP', from_key: 'game:Main', action: '/gm party 2', to_key: 'state:인원=2' }),
      행({ kind: 'SETUP', from_key: 'game:Main', action: '/gm solo tank', to_key: 'state:직업=탱커,인원=1' }),
    ]);
    const { 줄들, 다찾음 } = 경로(맵, { 상태: ['인원=2', '직업=탱커'], 자리: null }, 'game:Main');
    expect(다찾음).toBe(true);
    expect(줄들.slice(1)).toEqual([
      '1. [상태 설정] game:Main → /gm solo tank → state:직업=탱커,인원=1 · 확인',
      '2. [상태 설정] game:Main → /gm party 2 → state:인원=2 · 확인',
    ]);
  });

  it('서로 덮어써 순서로 못 푸는 설정은 길 없음이다', () => {
    const 맵 = 작은맵([
      행({ kind: 'SETUP', from_key: 'game:Main', action: '/gm heal party', to_key: 'state:인원=2,직업=힐러' }),
      행({ kind: 'SETUP', from_key: 'game:Main', action: '/gm solo tank', to_key: 'state:직업=탱커,인원=1' }),
    ]);
    const { 줄들, 다찾음 } = 경로(맵, { 상태: ['직업=탱커', '인원=2'], 자리: null }, 'game:Main');
    expect(다찾음).toBe(false);
    expect(줄들).toContain('길 없음: state:직업=탱커 (뒤에 치는 「/gm heal party」 이 직업=힐러 으로 덮어쓴다) — 폰에서 해 볼 목표다');
  });

  it('맞추는 조각 수가 같으면 목표 밖 상태를 덜 건드리는 설정을 고른다', () => {
    const 맵 = 작은맵([
      행({ kind: 'SETUP', from_key: 'game:Main', action: '/gm a-solo tank', to_key: 'state:직업=탱커,인원=1' }),
      행({ kind: 'SETUP', from_key: 'game:Main', action: '/gm char tank', to_key: 'state:직업=탱커' }),
    ]);
    expect(경로(맵, { 상태: ['직업=탱커'], 자리: null }, 'game:Main').줄들.slice(1)).toEqual(['1. [상태 설정] game:Main → /gm char tank → state:직업=탱커 · 확인']);
  });
});

describe('실행', () => {
  const 폴더 = mkdtempSync(join(tmpdir(), 'game-route-'));
  writeFileSync(join(폴더, 'game-route.txt'), 맵);
  const 빈폴더 = mkdtempSync(join(tmpdir(), 'game-route-none-'));
  const 두장면 = mkdtempSync(join(tmpdir(), 'game-route-scenes-'));
  writeFileSync(
    join(두장면, 'game-route.txt'),
    맵글짓기([
      행({ kind: 'MOVE', from_key: 'game:Main', action: '게임 시작', to_key: 'game:Battle' }),
      행({ kind: 'MOVE', from_key: 'game:Battle', action: '메뉴', to_key: 'game:Battle/Canvas/Menu' }),
    ]),
  );
  afterAll(() => {
    for (const x of [폴더, 빈폴더, 두장면]) rmSync(x, { recursive: true, force: true });
  });

  it('장면 첫 화면이 여럿이면 장면 이동 걸음을 빼먹지 않게 --from 을 받는다', () => {
    const 찍음 = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      expect(실행([두장면, 'game:Battle/Canvas/Menu'])).toBe(2);
      expect(오류.mock.calls.at(-1)?.[0]).toBe('[경로 검색] 장면 첫 화면(game:<장면>)이 여럿이다 — game:Main · game:Battle — 로그인 직후 화면 키를 --from 으로 준다');
      expect(실행([두장면, 'game:Battle/Canvas/Menu', '--from', 'game:Main'])).toBe(0);
      expect(찍음.mock.calls.at(-1)?.[0]).toContain('1. [이동 · 조작] game:Main → 게임 시작 → game:Battle');
      writeFileSync(join(빈폴더, 'game-route.txt'), 맵글짓기([행({ kind: 'MOVE', from_key: 'zone:A', action: '걷기', to_key: 'zone:B' })]));
      expect(실행([빈폴더, 'zone:B'])).toBe(2);
      expect(오류.mock.calls.at(-1)?.[0]).toContain('장면 첫 화면(game:<장면>)이 맵에 없다');
      rmSync(join(빈폴더, 'game-route.txt'));
    } finally {
      찍음.mockRestore();
      오류.mockRestore();
    }
  });

  it('길을 다 찾으면 0, 길 없는 목표가 있으면 1, 부를 수 없으면 2', () => {
    const 찍음 = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      expect(실행([폴더, 'state:레벨=1', 'zone:Dungeon'])).toBe(0);
      expect(찍음.mock.calls.at(-1)?.[0]).toContain('2. [상태 설정] game:Main → /gm tp Dungeon → zone:Dungeon');
      expect(실행([폴더, 'zone:Dungeon/ImpRoom', '--from', 'zone:Dungeon'])).toBe(0);
      expect(실행([폴더, 'zone:Raid'])).toBe(1);
      expect(실행([폴더])).toBe(2);
      expect(실행([폴더, 'zone:Dungeon', 'zone:Raid'])).toBe(2);
      expect(실행([폴더, 'zone:Dungeon', '--from'])).toBe(2);
      expect(실행([폴더, 'state:'])).toBe(2);
      expect(실행([폴더, 'state:레벨=1', 'state:레벨=2'])).toBe(2);
      expect(실행([빈폴더, 'zone:Dungeon'])).toBe(2);
      expect(오류.mock.calls.at(-1)?.[0]).toContain('game-route.txt 이 없다');
    } finally {
      찍음.mockRestore();
      오류.mockRestore();
    }
  });
});

describe('새행더하기 — 이번 작성이 적은 행(game-route.json)을 맵에 얹는다', () => {
  it('같은 행은 새 행이 이기고 remove 는 빼고 형태가 틀린 행은 건너뛴다 — 새 행 줄은 서버 맵 글과 같은 형태다', () => {
    const 얹은 = 새행더하기(행들, {
      rows: [
        { kind: 'MOVE', fromKey: 'game:Main', action: '상점 버튼', toKey: 'game:Main/Canvas/Shop', status: 'OK', buildNo: '16', durationMs: 800, fields: { fn: '상점.열기()', 진행값: '없음' } },
        { kind: 'MOVE', fromKey: 'zone:Raid', action: '레이드 들어가기', status: 'BLOCKED', reason: '두 번째 계정 없음' },
        { kind: 'NOPE', fromKey: 'game:Main', action: 'x', status: 'OK' },
        { kind: 'MOVE', fromKey: 'game:Main', action: 'y', status: 'RECHECK' },
      ],
      remove: [{ kind: 'TERM', fromKey: '대장장이', action: '대장장이 브론' }],
    });
    expect(얹은).toHaveLength(행들.length - 1);
    expect(얹은.find((r) => r.action === '상점 버튼')).toEqual({
      kind: 'MOVE', from: 'game:Main', action: '상점 버튼', to: 'game:Main/Canvas/Shop', status: 'OK', warning: null, account: null,
      line: 'game:Main → 상점 버튼 → game:Main/Canvas/Shop · 확인 · 빌드 16 · 소요 800ms · 함수 상점.열기() · 칸 {"진행값":"없음"}',
    });
    expect(얹은.find((r) => r.from === 'zone:Raid')?.line).toBe('zone:Raid → 레이드 들어가기 · 진행 불가 — 두 번째 계정 없음');
    expect(얹은.some((r) => r.kind === 'TERM')).toBe(false);
    expect(새행더하기(행들, null)).toEqual(행들);
  });

  it('서버 올리기와 같이 빌드를 안 실은 확인 행은 「재확인 필요」 행을 풀지 않는다 — 빌드를 실으면 푼다', () => {
    const 상점 = (x: Record<string, unknown>) => 새행더하기(행들, { rows: [{ kind: 'MOVE', fromKey: 'game:Main', action: '상점 버튼', toKey: 'game:Main/Canvas/Shop', status: 'OK', ...x }] }).find((r) => r.action === '상점 버튼');
    expect(상점({})).toMatchObject({ status: 'RECHECK', line: 'game:Main → 상점 버튼 → game:Main/Canvas/Shop · 재확인 필요' });
    expect(상점({ buildNo: '16' })?.status).toBe('OK');
  });

  it('경로 검색 명령이 자료 폴더의 새 행으로 길을 낸다 — JSON 이 깨졌으면 알리고 받은 맵만 쓴다', () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'game-route-new-'));
    const 찍음 = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      writeFileSync(join(폴더, 'game-route.txt'), 맵);
      expect(실행([폴더, 'game:Main/Canvas/Shop/Upgrade'])).toBe(1);
      writeFileSync(join(폴더, 'game-route.json'), JSON.stringify({ rows: [{ kind: 'MOVE', fromKey: 'game:Main', action: '상점 버튼', toKey: 'game:Main/Canvas/Shop', status: 'OK', buildNo: '16' }] }));
      expect(실행([폴더, 'game:Main/Canvas/Shop/Upgrade'])).toBe(0);
      expect(찍음.mock.calls.at(-1)?.[0]).toContain('1. [이동 · 조작] game:Main → 상점 버튼 → game:Main/Canvas/Shop · 확인 · 빌드 16');
      writeFileSync(join(폴더, 'game-route.json'), '{');
      expect(실행([폴더, 'game:Main/Canvas/Shop/Upgrade'])).toBe(1);
      expect(오류.mock.calls.some(([x]) => String(x).includes('game-route.json 을 JSON 으로 못 읽었다'))).toBe(true);
      rmSync(join(폴더, 'game-route.txt'));
      writeFileSync(join(폴더, 'game-route.json'), JSON.stringify({ rows: [{ kind: 'MOVE', fromKey: 'game:Main', action: '가기', toKey: 'zone:A', status: 'OK' }] }));
      expect(실행([폴더, 'zone:A'])).toBe(0);
    } finally {
      찍음.mockRestore();
      오류.mockRestore();
      rmSync(폴더, { recursive: true, force: true });
    }
  });
});

describe('목표풀기', () => {
  it('상태 묶음을 합치고 자리는 하나만 — 비었거나 자리가 둘이거나 같은 이름에 값이 둘이면 null', () => {
    expect(목표풀기(['state:레벨=1,몬스터 없음', 'state:직업=탱커', 'zone:Dungeon'])).toEqual({ 상태: ['레벨=1', '몬스터 없음', '직업=탱커'], 자리: 'zone:Dungeon' });
    expect(목표풀기([])).toBeNull();
    expect(목표풀기(['zone:A', 'zone:B'])).toBeNull();
    expect(목표풀기(['state:레벨=1', 'state:레벨=2'])).toBeNull();
  });
});
