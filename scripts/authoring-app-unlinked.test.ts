// 탐색을 지난 앱 이어서 작성이 표에 안 옮긴 확인 줄을 케이스 세션에 넘기는지 — 더볼것 · 프롬프트 절 · 탐색 세션 연결
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { 배운것글짓기 } from '../apps/admin/src/prd/appLearned.js';
import { 앱맞대기자리 } from './authoring-app-compare.js';
import { 앱탐색절, 앱탐색잇기 } from './authoring-app-explore.js';
import { 앱더볼것, 앱빠진줄절 } from './authoring-app-unlinked.js';

const 확인 = { text: '501자째부터 안 들어간다', belief: 'CONFIRMED' as const, seen: 2, build: '59', data: { 한도: 500 } };
const 줄 = (key: string) => ({ kind: 'RULE' as const, key, name: `${key} 이름`, screen_key: 'app:.A/글쓰기', learned: 확인 });

let 자료 = '';
beforeEach(() => {
  자료 = mkdtempSync(join(tmpdir(), 'app-unlinked-'));
  writeFileSync(join(자료, 'app-learned.txt'), 배운것글짓기([줄('rule:글'), 줄('rule:제목')]));
  writeFileSync(join(자료, 'app-learn-build.txt'), '59');
  writeFileSync(join(자료, 'prd-current.json'), JSON.stringify({ version: 1, items: [] }));
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(자료, { recursive: true, force: true });
});

describe('앱더볼것', () => {
  it('표에도 PRD 에도 안 이은 확인 줄이 있으면 개수와 열쇠를 한 줄로 돌려준다', () => {
    writeFileSync(join(자료, 앱맞대기자리.표), JSON.stringify({ 항목: [], 앱에만: [] }));
    expect(앱더볼것(자료, 'MTA')).toEqual([expect.stringMatching(/^확인 줄 2개를 기획서 맞대기 표에 안 이었다 — rule:글 · rule:제목$/)]);
  });

  it('표에 다 있거나 표를 못 읽으면 빈 목록 — 못 읽는 것으로 막지 않는다', () => {
    writeFileSync(join(자료, 앱맞대기자리.표), JSON.stringify({ 항목: [], 앱에만: [{ 배운줄: 'rule:글', 안옮김: '요구가 아님' }, { 배운줄: 'rule:제목', 안옮김: '요구가 아님' }] }));
    expect(앱더볼것(자료, 'MTA')).toEqual([]);
    writeFileSync(join(자료, 앱맞대기자리.표), '깨진 글');
    expect(앱더볼것(자료, 'MTA')).toEqual([]);
  });

  it('앱 탐색 갈래에 달려 있어 탐색을 지난 이어서 작성이 부른다', () => {
    writeFileSync(join(자료, 앱맞대기자리.표), JSON.stringify({ 항목: [], 앱에만: [] }));
    const 손 = 앱탐색잇기({ 주소기지: 'http://s', 토큰: 't', 번호: 1 }, 자료, [], () => '59', true, false, 'MTA');
    expect(손.더볼것()).toHaveLength(1);
  });
});

describe('앱탐색절 — 빠진 줄', () => {
  it('빠진 줄이 있으면 케이스 목록보다 먼저 표를 채우라고 싣고 없으면 안 싣는다', () => {
    const 있음 = 앱탐색절({ 끝: '앱 탐색: 목표 1개', 빠진: ['확인 줄 2개를 기획서 맞대기 표에 안 이었다 — rule:글 · rule:제목'] }, '/w/d', 'MTA').join('\n');
    expect(있음).toContain('npx tsx scripts/authoring-app-compare.ts /w/d MTA');
    expect(있음).toContain('/w/d/app-compare.json');
    expect(있음).toContain('rule:글 · rule:제목');
    expect(있음).toContain('늘어난 요구사항의 설계 · 케이스');
    expect(앱탐색절({ 끝: '앱 탐색: 목표 1개' }, '/w/d', 'MTA').join('\n')).not.toContain('authoring-app-compare.ts');
    expect(앱빠진줄절('/w/d', 'MTA', ['x'])).toHaveLength(2);
  });
});
