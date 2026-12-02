// 게임 빠른 검사의 가림 기다리기 짚기 — 직접 만든 가림 확인 · 사라질 때까지 반복과, 학습에서 가림을 본 게임인데 kit 가림이걷힐때까지를 안 부르는 폴더
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 가림검사 } from './authoring-check-game-cover.js';
import { 게임형식 } from './authoring-check-game.js';

const 머리 = "import type { GameDriver } from '@platform/kit';\n";
const 본다 = (글: string, 경로 = 'tests/x/helpers/menu.helper.ts') => 게임형식([{ 경로, 글 }], new Set());

describe('게임형식 — 가림 기다리기를 직접 만든 자리', () => {
  it('blocksRaycasts 를 직접 읽으면 짚는다', () => {
    const 글 = `${머리}export const 가렸나 = async (game: GameDriver) => String(await game.get('/Cover', 'CanvasGroup.blocksRaycasts')) === 'true';\n`;
    expect(본다(글)).toEqual([expect.stringMatching(/^tests\/x\/helpers\/menu\.helper\.ts:2 — 가림 확인\(blocksRaycasts\)을 직접 읽는다\. .*가림이걷힐때까지/)]);
  });

  it('찾아지는 동안 쉬기만 되풀이하는 반복을 짚는다 — for · while · do, catch 로 감싼 찾기도', () => {
    const 반복들 = [
      "for (let i = 0; i < 10 && (await game.find('/Cover/Logo').catch(() => null)) !== null; i++) await 쉬기(400);",
      "while ((await game.find('/Popup')) != null) { await 쉬기(200); }",
      "do { await 쉬기(200); } while (null !== (await game.find('/Popup')));",
      "while (await game.find('/Popup')) await 쉬기(200);",
    ];
    for (const 반복 of 반복들) {
      const 글 = `${머리}const 쉬기 = (ms: number) => new Promise((r) => setTimeout(r, ms));\nexport async function 기다리기(game: GameDriver) {\n  ${반복}\n}\n`;
      expect(본다(글)).toEqual([expect.stringMatching(/^tests\/x\/helpers\/menu\.helper\.ts:4 — 오브젝트가 사라질 때까지 쉬기만 되풀이하는 반복을 직접 만들었다\. .*gone: true.*가림이걷힐때까지/)]);
    }
  });

  it('blocksRaycasts 읽기와 반복이 한 줄에 있으면 둘 다 짚고, 케이스 파일의 blocksRaycasts 읽기(막힘 검증)는 안 짚는다', () => {
    const 한줄 = `${머리}const 쉬기 = (ms: number) => new Promise((r) => setTimeout(r, ms));\nexport async function 기다리기(game: GameDriver) {\n  while ((await game.find('/L')) !== null && String(await game.get('/L', 'CanvasGroup.blocksRaycasts')) === 'true') await 쉬기(200);\n}\n`;
    expect(본다(한줄)).toHaveLength(2);
    const 검증 = `${머리}export const 막힘 = async (game: GameDriver) => game.get('/Popup', 'CanvasGroup.blocksRaycasts');\n`;
    expect(게임형식([{ 경로: 'tests/x/X-FN-001.spec.ts', 글: 검증 }], new Set())).toEqual([]);
  });

  it('누르며 닫기 · 도우미 부르기 · 주소를 늘려 가며 세기 · 나타날 때까지 기다리는 반복 · kit 기다림은 안 짚는다', () => {
    const 글 = [
      머리,
      "import { 가림이걷힐때까지 } from '@platform/kit/parts';",
      'export async function 닫기(game: GameDriver, 고르기: (주소: string) => Promise<void>) {',
      "  while ((await game.find('/Popup')) !== null) await game.key('Escape');",
      "  while ((await game.find('/Boss')) !== null) { await 고르기('/Boss'); }",
      "  while ((await game.find('/Fx')) !== null) await 쉬어보기();",
      '  let 수 = 0;',
      '  while ((await game.find(`/List/Row[${수}]`)) !== null) 수 += 1;',
      "  for (let i = 0; i < 10 && (await game.find('/Hud')) === null; i++) await game.waitFor('/Hud');",
      "  await game.waitFor('/Popup', { gone: true });",
      "  await 가림이걷힐때까지(game, ['/Cover']);",
      '}',
    ].join('\n');
    expect(본다(글)).toEqual([]);
  });
});

describe('가림검사 — 학습에서 가림을 본 게임은 폴더 어딘가에서 가림이걷힐때까지를 부른다', () => {
  let 자리들: string[] = [];
  afterEach(() => {
    for (const d of 자리들) rmSync(d, { recursive: true, force: true });
    자리들 = [];
  });
  const 만들기 = (기록들: Record<string, unknown>, 파일들: Record<string, string>) => {
    const 자료 = mkdtempSync(join(tmpdir(), 'cover-data-'));
    const 트리 = mkdtempSync(join(tmpdir(), 'cover-tree-'));
    자리들.push(자료, 트리);
    mkdirSync(join(자료, 'game-play'));
    for (const [이름, 몸] of Object.entries(기록들)) writeFileSync(join(자료, 'game-play', `${이름}.json`), JSON.stringify(몸));
    writeFileSync(join(자료, 'game-play', '20261202000000000-깨짐.json'), '{');
    for (const [경로, 글] of Object.entries(파일들)) {
      mkdirSync(join(트리, 경로, '..'), { recursive: true });
      writeFileSync(join(트리, 경로), 글);
    }
    return { 트리, 경로들: Object.keys(파일들), 자료 };
  };
  const 가림오류 = (버튼: string, 가린: string) => ({ 함수: '판', 오류: `${버튼} 을 누를 자리 (600, 282) 를 ${가린} 가 덮고 있습니다 — 3초 기다려도 그대로입니다. 페이드 · 팝업이 걷히길 wait 로 기다리거나, 덮은 것을 누르는 게 맞으면 그것을 누릅니다` });
  const 기록들 = {
    '20261202000000001-판': 가림오류('StartBtn', '/Cover/Logo'),
    '20261202000000002-판': 가림오류('StartBtn', '/Cover/Logo'),
    '20261202000000003-판': 가림오류('OkBtn', '/Panel/Dim'),
    '20261202000000004-판': { 함수: '판', 오류: '다른 오류' },
  };
  const 누르기만 = { 'tests/x/helpers/menu.helper.ts': `${머리}export const 시작 = (game: GameDriver) => game.click('StartBtn');\n` };

  it('가림을 본 게임인데 폴더에서 가림이걷힐때까지를 안 부르면 본 주소와 횟수를 달아 짚는다', () => {
    const { 트리, 경로들, 자료 } = 만들기(기록들, 누르기만);
    const r = 가림검사(트리, 경로들, 자료, true);
    expect(r?.ok).toBe(false);
    expect(r?.줄들).toEqual([expect.stringMatching(/\/Cover\/Logo 2번 · \/Panel\/Dim 1번.*가림이걷힐때까지/)]);
    expect(가림검사(트리, 경로들, 자료, false)).toMatchObject({ ok: true, 경고: true });
  });

  it('본 가림 주소를 폴더가 모두 글자로 다루면(눌러 닫는 창) 지난다 · 하나라도 빠지면 짚는다', () => {
    const 닫기 = (주소들: string[]) => ({ 'tests/x/helpers/menu.helper.ts': `${머리}export const 닫기 = async (game: GameDriver) => { ${주소들.map((a) => `await game.click('${a}');`).join(' ')} };\n` });
    const 다 = 만들기(기록들, 닫기(['/Cover/Logo', '/Panel/Dim']));
    expect(가림검사(다.트리, 다.경로들, 다.자료, true)?.ok).toBe(true);
    const 하나 = 만들기(기록들, 닫기(['/Panel/Dim']));
    expect(가림검사(하나.트리, 하나.경로들, 하나.자료, true)?.ok).toBe(false);
  });

  it('폴더 어딘가에서 kit 가림이걷힐때까지를 부르면 지난다(별칭도) · 가림을 못 본 게임 · 게임 작성이 아니면 줄을 안 낸다', () => {
    const 부름 = { ...누르기만, 'tests/x/helpers/cover.helper.ts': `${머리}import { 가림이걷힐때까지 as 걷힘 } from '@platform/kit/parts';\nexport const 가림들 = ['/Cover'];\nexport const 걷히기 = (game: GameDriver) => 걷힘(game, 가림들);\n` };
    const 된 = 만들기(기록들, 부름);
    expect(가림검사(된.트리, 된.경로들, 된.자료, true)?.ok).toBe(true);
    const 가져오기만 = 만들기(기록들, { 'tests/x/helpers/cover.helper.ts': `${머리}import { 가림이걷힐때까지 } from '@platform/kit/parts';\nexport type 기다림 = typeof 가림이걷힐때까지;\n` });
    expect(가림검사(가져오기만.트리, 가져오기만.경로들, 가져오기만.자료, true)?.ok).toBe(false);
    const 안봄 = 만들기({ '20261202000000004-판': { 함수: '판', 오류: '다른 오류' } }, 누르기만);
    expect(가림검사(안봄.트리, 안봄.경로들, 안봄.자료, true)).toBeNull();
    expect(가림검사(안봄.트리, 안봄.경로들, undefined, true)).toBeNull();
  });
});
