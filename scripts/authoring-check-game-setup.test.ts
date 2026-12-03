// 게임 케이스의 준비 함수(setupCall) 검사 — 게임 배우기의 웨이브 넘기기(정보 모으기)가 실제로 불러 본 함수만 받는다
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 배운준비함수, 준비함수검사, 준비함수틀림 } from './authoring-check-game-setup.js';

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
});

function 자료(기록들: Record<string, unknown>): string {
  const d = mkdtempSync(join(tmpdir(), 'setup-'));
  자리들.push(d);
  mkdirSync(join(d, 'game-play'));
  for (const [이름, 몸] of Object.entries(기록들)) writeFileSync(join(d, 'game-play', `${이름}.json`), JSON.stringify(몸));
  return d;
}

const 모음 = (단계: number, call: string[]): unknown => ({ 함수: '정보모으기', 치트: true, call, 곳: 'stage:넷째', 값: { 정보모으기: { 곳: 'stage:넷째', 단계, 돈단계: 단계 } } });

const 케이스 = (...줄: string[]): string => ['test(procedure, async ({ game }) => {', ...줄, '});'].join('\n');

describe('배운준비함수', () => {
  it('웨이브를 한 단계라도 넘긴 정보 모으기 기록의 call 만 받는다 — 하나도 안 먹힌 기록 · 다른 판 기록은 뺀다', () => {
    const d = 자료({
      '20261130004328070-정보모으기': 모음(6, ['/MonsterSpawner|MonsterSpawner.ClearLiveMonsters', '/MonsterSpawner|MonsterSpawner.SkipWave']),
      '20261130004428070-정보모으기': 모음(0, ['/MonsterSpawner|MonsterSpawner.KillBoss']),
      '20261130004528070-판': { 함수: '판', call: ['/Cheat|Cheat.AddGold'], 값: {} },
    });
    expect(배운준비함수(d)).toEqual({ 배운: ['/MonsterSpawner|MonsterSpawner.ClearLiveMonsters', '/MonsterSpawner|MonsterSpawner.SkipWave'], 못읽음: [] });
  });

  it('돈 단계마다 실패한 함수는 같이 넘긴 함수가 먹혔어도 빼고, 못 읽은 기록은 이름을 남긴다', () => {
    const d = 자료({
      '20261130004328070-정보모으기': {
        ...(모음(2, ['/MonsterSpawner|MonsterSpawner.SkipWave', '/MonsterSpawner|MonsterSpawner.KillBoss']) as object),
        못한것: ['1단계 /MonsterSpawner|MonsterSpawner.KillBoss: 메서드가 없습니다', '2단계 /MonsterSpawner|MonsterSpawner.KillBoss: 메서드가 없습니다'],
      },
    });
    writeFileSync(join(d, 'game-play', '20261130004428070-정보모으기.json'), '{ 잘린');
    const r = 배운준비함수(d);
    expect(r.배운).toEqual(['/MonsterSpawner|MonsterSpawner.SkipWave']);
    expect(r.못읽음).toHaveLength(1);
    expect(r.못읽음[0]).toContain('game-play/20261130004428070-정보모으기.json');
  });
});

describe('배운준비함수 — 상태 설정 행', () => {
  it('확인된 상태 설정 행 가운데 동작이 게임 함수인 것을 받는다 — GM · 재확인 필요 · 진행 불가 행은 안 받는다', () => {
    const d = 자료({});
    writeFileSync(join(d, 'game-route.txt'), [
      '## 상태 설정 (SETUP) — 4행',
      '- game:Stage4 → /Lumikantle|Lumikantle.SetInvincible|true → state:무적 · 확인 · 도우미 무적켜기 · ⚠ "Lumikantle.Invincible false → true · 되돌림 무적끄기"',
      '- game:Stage4 → /MonsterAI|MonsterAI.SpawnSlime → state:슬라임 · 재확인 필요',
      '- game:Stage4 → /MonsterAI|MonsterAI.SpawnBeholder → state:비홀더 · 진행 불가 — 메서드가 없다',
      '- game:Lobby → gm level 5 → state:레벨=5 · 확인',
    ].join('\n'));
    writeFileSync(join(d, 'game-route.json'), JSON.stringify({ rows: [{ kind: 'SETUP', fromKey: 'game:Stage4', action: '/Lumikantle|Lumikantle.SetInvincible|false', toKey: 'state:무적 아님', status: 'OK', helper: '무적끄기', warning: 'Lumikantle.Invincible true → false' }] }));
    expect(배운준비함수(d).배운.sort()).toEqual(['/Lumikantle|Lumikantle.SetInvincible|false', '/Lumikantle|Lumikantle.SetInvincible|true']);
  });
});

describe('준비함수틀림', () => {
  const 배운 = ['/MonsterSpawner|MonsterSpawner.ClearLiveMonsters', '/MonsterSpawner|MonsterSpawner.SkipWave|1'];

  it('불러 본 주소 · 함수면 인자가 달라도 받는다', () => {
    const 글 = 케이스("  await game.setupCall('/MonsterSpawner', 'MonsterSpawner.ClearLiveMonsters');", "  await game.setupCall('/MonsterSpawner', 'MonsterSpawner.SkipWave', [2]);");
    expect(준비함수틀림([{ 경로: 'tests/cgp/CGP-TP-031.spec.ts', 글 }], 배운)).toEqual([]);
  });

  it('불러 본 적 없는 함수 · 글자가 아닌 주소는 걸린다', () => {
    const 글 = 케이스("  await game.setupCall('/MonsterSpawner', 'MonsterSpawner.KillBoss');", '  await game.setupCall(주소, 함수);');
    expect(준비함수틀림([{ 경로: 'tests/cgp/helpers/wave.helper.ts', 글 }], 배운)).toEqual([
      'tests/cgp/helpers/wave.helper.ts:2 — setupCall 로 부른 /MonsterSpawner|MonsterSpawner.KillBoss 는 게임 배우기 · 케이스 작성이 불러 본 함수가 아니다(웨이브 넘기기 · 함수 부르기 기록 · 확인된 상태 설정 행). 먼저 npx tsx scripts/authoring-game-call.ts 로 불러 본다. 불러 본 것: /MonsterSpawner|MonsterSpawner.ClearLiveMonsters · /MonsterSpawner|MonsterSpawner.SkipWave|1',
      'tests/cgp/helpers/wave.helper.ts:3 — setupCall 의 주소 · 함수는 글자 리터럴로 적는다(변수 · 식이면 불러 본 함수인지 못 본다)',
    ]);
  });

  it('꺼내 담기 · 대괄호 · 함수째 넘기기는 무엇을 부르는지 못 봐서 걸린다', () => {
    const 글 = 케이스('  const { setupCall } = game;', "  await game['setupCall']('/MonsterSpawner', 'MonsterSpawner.SkipWave');", '  const f = game.setupCall;');
    expect(준비함수틀림([{ 경로: 'tests/cgp/x.spec.ts', 글 }], 배운).map((x) => x.split(' — ')[0])).toEqual(['tests/cgp/x.spec.ts:2', 'tests/cgp/x.spec.ts:3', 'tests/cgp/x.spec.ts:4']);
  });

  it('정보 모으기 기록이 없으면 setupCall 이 다 걸린다', () => {
    const 글 = 케이스("  await game.setupCall('/MonsterSpawner', 'MonsterSpawner.SkipWave');");
    expect(준비함수틀림([{ 경로: 'tests/cgp/CGP-TP-031.spec.ts', 글 }], [])[0]).toContain('불러 본 것: 없음');
  });
});

describe('준비함수검사', () => {
  it('게임 작성이 아니거나 setupCall 이 없으면 줄을 안 낸다', () => {
    expect(준비함수검사('/없음', [], {})).toBeNull();
    const d = 자료({});
    expect(준비함수검사('/없음', [], { AUTHORING_GAME_DIR: d })).toBeNull();
  });
});
