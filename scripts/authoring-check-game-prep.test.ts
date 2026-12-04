// 게임 함수 준비 행 검사 — 경고 칸 읽기 · 새 게임 함수 행의 도우미 · 비교 · 되돌림 칸 · 정리에서 되돌리기 · 준비로 바꾼 값 판정 금지
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 경고읽기, 준비행검사, 준비행틀림, 함수행틀림, 행없는함수틀림 } from './authoring-check-game-prep.js';
import { 맵읽기, 맵행읽기 } from './authoring-game-route-map.js';

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
});

const 맵글 = [
  '## 상태 설정 (SETUP) — 3행',
  '- game:Stage4 → /Lumikantle|Lumikantle.SetInvincible|true → state:무적 · 확인 · 도우미 무적켜기 · ⚠ "Lumikantle.Invincible false → true · 되돌림 무적끄기"',
  '- game:Stage4 → /Lumikantle|Lumikantle.SetInvincible|false → state:무적 아님 · 확인 · 도우미 무적끄기 · ⚠ "Lumikantle.Invincible true → false"',
  '- game:Stage4 → /MonsterAI|MonsterAI.SpawnSlime → state:슬라임 · 확인 · 도우미 슬라임놓기 · ⚠ "MonsterAI.Count 0 → 1"',
].join('\n');

function 자료(새행?: unknown[]): string {
  const d = mkdtempSync(join(tmpdir(), 'prep-'));
  자리들.push(d);
  writeFileSync(join(d, 'game-route.txt'), 맵글);
  if (새행 !== undefined) writeFileSync(join(d, 'game-route.json'), JSON.stringify({ rows: 새행 }));
  return d;
}

const 케이스 = (...줄: string[]): string => ['test(procedure, async ({ game }) => {', ...줄, '});'].join('\n');

describe('경고읽기', () => {
  it('비교 항목의 칸과 되돌림 도우미를 가른다', () => {
    expect(경고읽기('Lumikantle.Invincible false → true · 되돌림 무적끄기')).toEqual({ 칸들: ['Lumikantle.Invincible'], 되돌림: '무적끄기' });
    expect(경고읽기('레벨 오름에 주의')).toEqual({ 칸들: [], 되돌림: null });
    expect(경고읽기(null)).toEqual({ 칸들: [], 되돌림: null });
    expect(경고읽기('웨이브 1 → 2 넘긴 뒤 쓴다')).toEqual({ 칸들: [], 되돌림: null });
    expect(경고읽기('Unit.Name  → 슬라임')).toEqual({ 칸들: ['Unit.Name'], 되돌림: null });
  });
});

describe('함수행틀림', () => {
  it('새 게임 함수 행에 함수 부르기 기록 · 도우미 · 비교가 없거나 되돌림 도우미가 행에 없으면 짚는다 — GM 행 · 받은 맵에 있는 행은 안 본다', () => {
    const d = 자료([
      { kind: 'SETUP', fromKey: 'game:Stage4', action: '/MonsterAI|MonsterAI.SpawnBeholder', toKey: 'state:비홀더', status: 'OK' },
      { kind: 'SETUP', fromKey: 'game:Stage4', action: '/Base|Base.SetHP|1', toKey: 'state:기지 체력 1', status: 'OK', helper: '기지체력', warning: 'Base.HP 100 → 1 · 되돌림 기지체력복원' },
      { kind: 'SETUP', fromKey: 'game:Lobby', action: 'gm level 5', toKey: 'state:레벨=5', status: 'OK' },
      { kind: 'SETUP', fromKey: 'game:Stage4', action: '/MonsterAI|MonsterAI.SpawnSlime', toKey: 'state:슬라임', status: 'OK', buildNo: '66' },
    ]);
    mkdirSync(join(d, 'game-play'));
    writeFileSync(join(d, 'game-play', '20261204010000000-함수부르기.json'), JSON.stringify({ 함수: '함수부르기', call: ['/Base|Base.SetHP|1'], 못한것: [] }));
    const 틀림 = 함수행틀림(d, 맵행읽기(d)!.행들);
    expect(틀림.map((x) => x.split(' — ')[0])).toEqual([
      'game-route.json rows.0 (/MonsterAI|MonsterAI.SpawnBeholder)',
      'game-route.json rows.0 (/MonsterAI|MonsterAI.SpawnBeholder)',
      'game-route.json rows.0 (/MonsterAI|MonsterAI.SpawnBeholder)',
      'game-route.json rows.1 (/Base|Base.SetHP|1)',
    ]);
    expect(틀림[0]).toContain('함수 부르기 기록이 없다');
    expect(틀림[1]).toContain('helper 필드');
    expect(틀림[2]).toContain('앞뒤 비교');
    expect(틀림[3]).toContain('되돌림 기지체력복원');
  });
});

describe('준비행틀림', () => {
  const 행들 = 맵읽기(맵글);

  it('효과가 남는 준비 도우미 앞에 끄는 정리를 걸지 않으면 짚는다 — 켠 뒤에 건 정리 · 정리 없음은 걸리고, 앞에 건 정리는 받는다', () => {
    const 없음 = 케이스('  await 무적켜기(game);', "  await verify('기지가 버틴다', true, true);");
    const 뒤 = 케이스('  await 무적켜기(game);', "  await test.cleanup('무적을 끈다', async () => { await 무적끄기(game); });");
    const 앞 = 케이스("  await test.cleanup('무적을 끈다', async () => { await 무적끄기(game); });", '  await 무적켜기(game);');
    expect(준비행틀림([{ 경로: 'tests/cgp/CGP-TP-050.spec.ts', 글: 없음 }], 행들)[0]).toContain('무적켜기 를 부르기 전에 test.cleanup 을 걸고 그 안에서 무적끄기 도우미를 부른다');
    expect(준비행틀림([{ 경로: 'tests/cgp/CGP-TP-050.spec.ts', 글: 뒤 }], 행들)).toHaveLength(1);
    expect(준비행틀림([{ 경로: 'tests/cgp/CGP-TP-050.spec.ts', 글: 앞 }], 행들)).toEqual([]);
  });

  it('준비로 바꾼 칸을 판정하면 짚는다 — blocker 확인 · 정리 안 · 다른 칸은 받는다', () => {
    const 글 = 케이스(
      '  await 슬라임놓기(game);',
      "  await verify('슬라임이 하나 있다', await game.get('/MonsterAI', 'MonsterAI.Count'), 1, { blocker: true });",
      "  const 수 = await game.get('/MonsterAI', 'MonsterAI.Count');",
      "  await verify('슬라임이 하나다', 수, 1);",
      "  await verify('슬라임 체력이 30 이다', await game.get('/Slime', 'Slime.HP'), 30);",
    );
    expect(준비행틀림([{ 경로: 'tests/cgp/CGP-TP-051.spec.ts', 글 }], 행들)).toEqual([
      'tests/cgp/CGP-TP-051.spec.ts:5 — 슬라임놓기 도우미가 준비로 바꾼 MonsterAI.Count 값을 판정한다. 준비로 만든 값은 시작 상태 확인({ blocker: true })으로만 본다',
    ]);
  });

  it('watch 로 읽은 값 · 그 칸을 watch 한 파일의 changes 기록도 그 칸 읽기로 센다', () => {
    const 감시 = 케이스('  await 슬라임놓기(game);', "  await verify('슬라임이 하나다', await game.watch('/MonsterAI', 'MonsterAI.Count'), 1);");
    const 기록 = 케이스(
      '  await 슬라임놓기(game);',
      "  await game.watch('/MonsterAI', 'MonsterAI.Count');",
      '  const 줄 = await game.changes(0);',
      "  await verify('슬라임 수가 한 번 바뀐다', 줄.changes.length, 1);",
    );
    expect(준비행틀림([{ 경로: 'tests/cgp/x.spec.ts', 글: 감시 }], 행들)).toHaveLength(1);
    expect(준비행틀림([{ 경로: 'tests/cgp/x.spec.ts', 글: 기록 }], 행들)).toHaveLength(1);
  });

  it('verify.element 같은 verify.<무엇> 도 판정으로 센다', () => {
    const 글 = 케이스('  await 슬라임놓기(game);', "  await verify.element('슬라임 수', await game.get('/MonsterAI', 'MonsterAI.Count'), 1);");
    expect(준비행틀림([{ 경로: 'tests/cgp/x.spec.ts', 글 }], 행들)).toHaveLength(1);
  });

  it('도우미를 안 부른 파일은 안 본다', () => {
    const 글 = 케이스("  await verify('슬라임이 하나다', await game.get('/MonsterAI', 'MonsterAI.Count'), 1);");
    expect(준비행틀림([{ 경로: 'tests/cgp/x.spec.ts', 글 }], 행들)).toEqual([]);
  });
});

describe('행없는함수틀림', () => {
  it('확인된 게임 함수 행도 웨이브 넘기기 함수도 아닌 setupCall 은 짚는다 — 인자가 달라도 주소 · 함수가 행에 있으면 받는다', () => {
    const 글 = [
      "export async function 무적켜기(game) { await game.setupCall('/Lumikantle', 'Lumikantle.SetInvincible', [true]); }",
      "export async function 넘기기(game) { await game.setupCall('/MonsterSpawner', 'MonsterSpawner.SkipWave'); }",
      "export async function 보스(game) { await game.setupCall('/MonsterAI', 'MonsterAI.SpawnBoss'); }",
    ].join('\n');
    expect(행없는함수틀림([{ 경로: 'tests/cgp/helpers/prep.helper.ts', 글 }], 맵읽기(맵글), ['/MonsterSpawner|MonsterSpawner.SkipWave'])).toEqual([
      'tests/cgp/helpers/prep.helper.ts:3 — setupCall 로 부른 /MonsterAI|MonsterAI.SpawnBoss 는 확인된 상태 설정 행이 없다. 게임 함수 준비는 상태 설정 행(helper · warning)으로 남기고 그 도우미 안에서 부른다',
    ]);
  });
});

describe('준비행검사', () => {
  it('게임 작성이 아니거나 게임 함수 행이 없으면 줄을 안 낸다', () => {
    expect(준비행검사('/없음', [], {}, true)).toBeNull();
    const d = mkdtempSync(join(tmpdir(), 'prep-'));
    자리들.push(d);
    expect(준비행검사('/없음', [], { AUTHORING_GAME_DIR: d }, true)).toBeNull();
  });

  it('행 칸 검사는 마지막 모드에서만 한다', () => {
    const d = 자료([{ kind: 'SETUP', fromKey: 'game:Stage4', action: '/MonsterAI|MonsterAI.SpawnBeholder', toKey: 'state:비홀더', status: 'OK' }]);
    expect(준비행검사('/없음', [], { AUTHORING_GAME_DIR: d }, false)).toMatchObject({ ok: true, 머리: '확인된 게임 함수 행 4개' });
    expect(준비행검사('/없음', [], { AUTHORING_GAME_DIR: d }, true)).toMatchObject({ ok: false });
  });
});
