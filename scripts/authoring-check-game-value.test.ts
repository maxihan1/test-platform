// 게임 빠른 검사의 값 표 필드 누락 짚기. 요구사항 필드를 빼고 비교하는 값 표 · 기대 결과를 함수로 줄이는 비교 · 꺼진 인스턴스 읽기 · 요구사항 필드 셈
import { describe, expect, it } from 'vitest';

import { 게임형식 } from './authoring-check-game.js';
import { 요구필드표 } from './authoring-check-game-value.js';

const 요구 = new Map([['Walker_Level1', new Set(['Status.Data.MaxHP', 'Status.Data.Speed', 'Brain.Radius'])]]);
const 본다 = (글: string, 경로 = 'tests/x/X-TP-001.spec.ts') => 게임형식([{ 경로, 글 }], new Set(), 'android', 요구);
const 머리 = "import { verify } from '@platform/kit';\n";

describe('게임형식 — 값 표가 요구사항 필드를 빼고 비교', () => {
  it('값 표 항목이 요구사항 필드 일부를 빼면 짚는다 · 빠진 칸 이름을 보인다', () => {
    const 글 = `${머리}const 값 = {\n  "Walker_Level1": {"Status.Data.MaxHP": 5, "Status.Data.Speed": 2},\n};\n`;
    expect(본다(글)).toEqual([expect.stringMatching(/^tests\/x\/X-TP-001\.spec\.ts:3 — Walker_Level1 값 표가 요구사항 필드 3건 중 1건\(Brain\.Radius\)을 빼고 비교한다\. .*활성화된 인스턴스/)]);
  });

  it('verify.element 기대 결과를 값 표 항목을 받는 함수로 줄이면 짚는다 · 변수를 거쳐도 짚는다', () => {
    const 표 = 'const 값 = { "Walker_Level1": {"Status.Data.MaxHP": 5, "Status.Data.Speed": 2, "Brain.Radius": 0.5} };\n';
    const 줄임 = 'const 읽을칸만 = (v: Record<string, number>) => Object.fromEntries(Object.entries(v).filter(([k]) => !k.startsWith("Brain.")));\n';
    const 바로 = `${머리}${표}${줄임}async function f(읽음: unknown) { await verify.element('값 비교', 'monster:Walker_Level1', 읽음, 읽을칸만(값['Walker_Level1'])); }\n`;
    expect(본다(바로)).toEqual([expect.stringMatching(/:4 — verify\.element 기대 결과를 값 표 항목을 받는 함수로 줄여 넘긴다\(읽을칸만\(값\['Walker_Level1'\]\)\)/)]);
    const 변수 = `${머리}${표}${줄임}async function f(읽음: unknown) {\n  const 기대 = 읽을칸만(값.Walker_Level1);\n  await verify.element('값 비교', 'monster:Walker_Level1', 읽음, 기대);\n}\n`;
    expect(본다(변수)).toHaveLength(1);
  });

  it('verify.element 안에 칸 객체를 바로 적으면 열쇠 끝의 종류로 보고 · 값 표 항목을 나머지(...) 구조 분해로 칸을 떼면 짚는다', () => {
    const 바로 = `${머리}async function f(읽음: unknown) { await verify.element('값 비교', 'monster:Walker_Level1', 읽음, { 'Status.Data.MaxHP': 5, 'Status.Data.Speed': 2 }); }\n`;
    expect(본다(바로)).toEqual([expect.stringMatching(/:2 — Walker_Level1 값 표가 요구사항 필드 3건 중 1건\(Brain\.Radius\)/)]);
    const 떼기 = `${머리}const 값 = { "Walker_Level1": {"Status.Data.MaxHP": 5, "Status.Data.Speed": 2, "Brain.Radius": 0.5} };\nasync function f(읽음: unknown) {\n  const { 'Brain.Radius': _, ...나머지 } = 값.Walker_Level1;\n  await verify.element('값 비교', 'monster:Walker_Level1', 읽음, 나머지);\n}\n`;
    expect(본다(떼기)).toEqual([expect.stringMatching(/:4 — 값 표 항목에서 칸을 떼어 나머지\(\.\.\.\)만 쓴다/)]);
  });

  it('칸 하나를 꺼내 바꾸는 비교(Number(값.X[칸]))는 안 짚는다', () => {
    const 글 = `${머리}const 값 = { "Walker_Level1": {"Status.Data.MaxHP": 5, "Status.Data.Speed": 2, "Brain.Radius": 0.5} };\nasync function f(읽음: unknown) { await verify.element('최대 체력', 'monster:Walker_Level1', 읽음, Number(값.Walker_Level1['Status.Data.MaxHP'])); }\n`;
    expect(본다(글)).toEqual([]);
  });

  it('요구사항 필드를 다 담아 그대로 넘기거나 · 요구사항 필드 표가 없거나 · 값 파일에 없는 종류 · 칸 이름이 하나도 안 맞는 객체는 안 짚는다', () => {
    const 다 = `${머리}const 값 = { "Walker_Level1": {"Status.Data.MaxHP": 5, "Status.Data.Speed": 2, "Brain.Radius": 0.5, "Extra.Field": 1} };\nasync function f(읽음: unknown) { await verify.element('값 비교', 'monster:Walker_Level1', 읽음, 값['Walker_Level1']); }\n`;
    expect(본다(다)).toEqual([]);
    expect(게임형식([{ 경로: 'tests/x/X-TP-001.spec.ts', 글: `${머리}const 값 = { "Walker_Level1": {"Status.Data.MaxHP": 5} };\n` }], new Set())).toEqual([]);
    expect(본다(`${머리}const 값 = { "Other_Kind": {"Status.Data.MaxHP": 5} };\n`)).toEqual([]);
    expect(본다(`${머리}const 옵션 = { "Walker_Level1": { timeoutMs: 3000 } };\n`)).toEqual([]);
  });
});

describe('게임형식 — 꺼진 인스턴스에서 값을 읽는 자리', () => {
  const 도우미 = (글: string) => 게임형식([{ 경로: 'tests/x/helpers/table.helper.ts', 글 }], new Set());
  it('game.get · game.members 에 inactive: true 를 넘기면 짚는다 · 옵션 변수를 거쳐도 짚는다', () => {
    const 글 = [
      "import type { GameDriver } from '@platform/kit';",
      'export async function 값오브젝트(game: GameDriver, 종류: string) {',
      "  const 풀 = await game.findAll(`/Pool/${종류}/*`, { inactive: true });",
      '  return 풀[0]?.path ?? null;',
      '}',
      'export async function 칸읽기(game: GameDriver, 주소: string, 칸: string) {',
      '  return game.get(주소, 칸, { inactive: true });',
      '}',
      'const 꺼진것도 = { inactive: true };',
      "export const 펼치기 = (game: GameDriver, 주소: string) => game.members(주소, 'Brain', 꺼진것도);",
    ].join('\n');
    expect(도우미(글)).toEqual([
      expect.stringMatching(/^tests\/x\/helpers\/table\.helper\.ts:7 — 꺼진 인스턴스에서 값을 읽는다\(game\.get .*inactive: true\)\. .*활성화된 인스턴스/),
      expect.stringMatching(/^tests\/x\/helpers\/table\.helper\.ts:10 — 꺼진 인스턴스에서 값을 읽는다\(game\.members/),
    ]);
  });

  it('찾기(findAll · find · waitFor)의 inactive · inactive: false · 옵션 없는 get 은 안 짚는다', () => {
    const 글 = [
      "import type { GameDriver } from '@platform/kit';",
      'export async function f(game: GameDriver) {',
      "  const 풀 = await game.findAll('/Pool/Walker/*', { inactive: true });",
      "  await game.waitFor('/Hero', { inactive: true });",
      "  await game.get('/Hero', 'Status.MaxHP', { inactive: false });",
      "  return [풀, await game.get('/Hero', 'Status.MaxHP')];",
      '}',
    ].join('\n');
    expect(도우미(글)).toEqual([]);
  });
});

describe('요구필드표 — 값 파일 숫자 칸에서 받는 이유의 안옮김칸을 뺀다', () => {
  const 줄 = (data: Record<string, unknown>) => ({ kind: 'MONSTER', key: 'monster:Walker_Level1', name: 'Walker_Level1', learned: { text: 'Walker_Level1 값', belief: 'CONFIRMED', data } }) as never;
  const 기록 = [{ 이름: '값파일 Walker_Level1.json', 값파일: { 종류: 'Walker_Level1', 칸: { 'Status.Data.MaxHP': 5, 'Brain.Radius': 0.5, 'Status.Name': 'walker', 'Status.Live': 3 } } }];

  it('숫자 칸만 · 안옮김칸에 이유가 있는 칸은 뺀다', () => {
    const 표 = 요구필드표([줄({ 대봄: { 값파일: 'Walker_Level1' }, 안옮김칸: { 'Status.Live': '판마다 바뀌는 칸이다' } })], 기록);
    expect([...표.get('Walker_Level1')!]).toEqual(['Status.Data.MaxHP', 'Brain.Radius']);
  });

  it('같은 종류 값 파일이 둘이면 칸을 모은다', () => {
    const 둘 = [...기록, { 이름: '값파일 Walker_Level1-2.json', 값파일: { 종류: 'Walker_Level1', 칸: { 'Status.Data.Speed': 2 } } }];
    expect([...요구필드표([줄({ 대봄: { 값파일: 'Walker_Level1' } })], 둘).get('Walker_Level1')!].sort()).toEqual(['Brain.Radius', 'Status.Data.MaxHP', 'Status.Data.Speed', 'Status.Live']);
  });

  it('종류 통째 안옮김이면 요구사항이 아니라 표에 없다', () => {
    expect(요구필드표([줄({ 대봄: { 값파일: 'Walker_Level1' }, 안옮김: '튜토리얼 전용 값이다' })], 기록).has('Walker_Level1')).toBe(false);
  });
});
