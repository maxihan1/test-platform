// 게임 빠른 검사의 웨이브 넘기기 짚기 — setupCall 로 넘긴 뒤 waitForValue 로 번호가 앞+N 과 같아지길 기다리는 형태
import { describe, expect, it } from 'vitest';

import { 게임형식 } from './authoring-check-game.js';

const 머리 = "import type { GameDriver } from '@platform/kit';\nconst 출현기 = '/Pool/Spawner';\n";
const 본다 = (글: string) => 게임형식([{ 경로: 'tests/x/helpers/wave.helper.ts', 글 }], new Set());

describe('게임형식 — 웨이브 넘기기를 직접 만든 자리', () => {
  it('같은 파일의 넘기기 함수를 부른 뒤 번호가 앞+1 이 되길 waitForValue 로 기다리면 짚는다 · setupCall 을 같은 함수에서 불러도 짚는다', () => {
    const 따로 = [
      머리,
      "async function 한번넘기기(game: GameDriver) { await game.setupCall(출현기, 'Spawner.SkipWave'); }",
      'export async function 넘기기(game: GameDriver) {',
      "  const 앞 = Number(await game.get(출현기, 'Spawner.waveIndex'));",
      '  await 한번넘기기(game);',
      "  await game.waitForValue(출현기, 'Spawner.waveIndex', 앞 + 1, { timeoutMs: 25_000 });",
      '}',
    ].join('\n');
    expect(본다(따로)).toEqual([expect.stringMatching(/^tests\/x\/helpers\/wave\.helper\.ts:8 — 넘기기 call 뒤 waitForValue 로 번호가 앞\+1 과 같아지길 기다린다\. .*웨이브넘기기/)]);
    const 한함수 = (기다림: string) =>
      `${머리}export async function 넘기기(game: GameDriver) {\n  const 앞 = Number(await game.get(출현기, 'Spawner.waveIndex'));\n  await game.setupCall(출현기, 'Spawner.SkipWave');\n  ${기다림}\n}\n`;
    expect(본다(한함수("await game.waitForValue(출현기, 'Spawner.waveIndex', 1 + 앞);"))).toHaveLength(1);
    expect(본다(한함수("const 다음 = 앞 + 1;\n  await game.waitForValue(출현기, 'Spawner.waveIndex', 다음);"))).toHaveLength(1);
  });

  it('넘기기 없이 값이 하나 늘길 기다리거나 · 골드를 더하고 기다리거나 · 넘긴 뒤에 앞 값을 읽거나 · 정해진 값을 기다리거나 · kit 웨이브넘기기를 쓰면 안 짚는다', () => {
    const 글 = [
      머리,
      "import { 웨이브넘기기 } from '@platform/kit/parts';",
      'export async function 줍기(game: GameDriver, 앞: number) {',
      "  await game.click('/Item');",
      "  await game.waitForValue('/Bag', 'Bag.count', 앞 + 1);",
      '}',
      'export async function 골드준비(game: GameDriver) {',
      "  const 앞 = Number(await game.get('/HUD', 'Gold.amount'));",
      "  await game.setupCall('/Shop', 'Shop.AddGold', [100]);",
      "  await game.waitForValue('/HUD', 'Gold.amount', 앞 + 100);",
      '}',
      'export async function 넘기고줍기(game: GameDriver) {',
      "  await game.setupCall(출현기, 'Spawner.SkipWave');",
      "  const 앞 = Number(await game.get(출현기, 'Spawner.waveIndex'));",
      "  await game.waitForValue(출현기, 'Spawner.waveIndex', 앞 + 1);",
      '}',
      'export async function 보스까지(game: GameDriver) {',
      "  await game.setupCall(출현기, 'Spawner.KillAll');",
      "  await game.waitForValue(출현기, 'Spawner.alive', 0);",
      "  return 웨이브넘기기(game, { 넘기기: [{ 주소: 출현기, 메서드: 'Spawner.SkipWave' }], 웨이브: { 주소: 출현기, 칸: 'Spawner.waveIndex' }, 적수: async () => 0 }, async () => (await game.find('/Boss')) !== null);",
      '}',
    ].join('\n');
    expect(본다(글)).toEqual([]);
  });
});

describe('게임형식 — 반복문 안에서 넘기기 call 을 직접 부르는 자리', () => {
  it('속성 함수 · 같은 파일 함수 · setupCall 을 반복문 안에서 부르면 그 줄을 짚는다', () => {
    const 글 = [
      머리,
      'interface 넘길곳 { 웨이브: () => Promise<number>; 넘기기: () => Promise<void>; 치우기: () => Promise<void> }',
      "async function 남은적치우기(game: GameDriver) { await game.setupCall(출현기, 'Spawner.ClearLive'); }",
      'async function 되풀이(곳: 넘길곳, 목표: number) {',
      '  for (let 지금 = await 곳.웨이브(); 지금 < 목표; 지금 = await 곳.웨이브()) {',
      '    while ((await 곳.웨이브()) <= 지금) {',
      '      await 곳.넘기기();',
      '      await 곳.치우기();',
      '    }',
      '  }',
      '}',
      'export async function 워커까지(game: GameDriver, 목표: number) {',
      '  return 되풀이({',
      "    웨이브: async () => Number(await game.get(출현기, 'Spawner.waveIndex')),",
      "    넘기기: async () => { await game.setupCall(출현기, 'Spawner.SkipWave'); },",
      '    치우기: () => 남은적치우기(game),',
      '  }, 목표);',
      '}',
      'export async function 나올때까지(game: GameDriver) {',
      "  for (;;) {",
      "    if ((await game.find('/Pool/Walker')) !== null) return;",
      '    await 남은적치우기(game);',
      '  }',
      '}',
      'export async function 바로(game: GameDriver) {',
      "  do await game.setupCall(출현기, 'Spawner.SkipWave'); while ((await game.find('/Pool/Walker')) === null);",
      '}',
    ].join('\n');
    expect(본다(글)).toEqual([9, 10, 24, 28].map((줄) => expect.stringMatching(new RegExp(`^tests/x/helpers/wave\\.helper\\.ts:${줄} — 반복문 안에서 넘기기 call\\(setupCall\\)을 부른다\\. .*웨이브넘기기`))));
  });

  it('반복문 밖 · for 초깃값에서 한 번 부르거나 · kit 웨이브넘기기를 부르는 함수를 되풀이하거나 · 이름만 같은 다른 객체 함수 · 읽기만 하면 안 짚는다', () => {
    const 글 = [
      머리,
      "import { 웨이브넘기기 } from '@platform/kit/parts';",
      "async function 한번(game: GameDriver) { await game.setupCall(출현기, 'Spawner.SkipWave'); return 1; }",
      'async function 워커까지(game: GameDriver, 종류: string) {',
      "  await game.setupCall(출현기, 'Spawner.ClearLive');",
      "  return 웨이브넘기기(game, { 넘기기: [{ 주소: 출현기, 메서드: 'Spawner.SkipWave' }], 웨이브: { 주소: 출현기, 칸: 'Spawner.waveIndex' }, 적수: async () => 0 }, async () => (await game.find(`/Pool/${종류}`)) !== null);",
      '}',
      'export async function 종류마다(game: GameDriver, 종류들: string[], 목록: { 한번: () => Promise<void> }) {',
      '  await 한번(game);',
      "  for (let 앞 = await 한번(game); 앞 < 3; 앞 = Number(await game.get(출현기, 'Spawner.waveIndex'))) await 목록.한번();",
      '  for (const 종류 of 종류들) {',
      '    await 워커까지(game, 종류);',
      "    await game.get(출현기, 'Spawner.waveIndex');",
      '  }',
      '}',
    ].join('\n');
    expect(본다(글)).toEqual([]);
  });
});
