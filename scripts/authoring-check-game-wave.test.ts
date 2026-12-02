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
