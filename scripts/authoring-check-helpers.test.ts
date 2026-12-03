// 도우미 인수인계 검사. 목록을 안 보고 도우미를 고치면 막고, draft 가 남으면 막고, 이름이 겹친 신규 도우미는 짚는다
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 겹친이름, 남은draft, 목록안봄, 목록표시, 목록표시남기기 } from './authoring-check-helpers.js';

const 자리들: string[] = [];
const 임시 = () => {
  const d = mkdtempSync(join(tmpdir(), 'check-helpers-'));
  자리들.push(d);
  return d;
};
afterEach(() => {
  for (const d of 자리들.splice(0)) rmSync(d, { recursive: true, force: true });
});

const 도우미 = { 경로: 'tests/cat/helpers/map.helper.ts', 글: 'export async function 맵들어가기() {}' };
const 케이스 = { 경로: 'tests/cat/CAT-TP-001.spec.ts', 글: 'await 맵들어가기(game);' };

describe('목록안봄', () => {
  it('도우미를 고쳤는데 목록 표시가 없으면 막고, 목록을 실행하면 지나간다', () => {
    const 자료 = 임시();
    expect(목록안봄([도우미, 케이스], 자료)).toEqual([expect.stringContaining('tests/cat/helpers/map.helper.ts:1 이번 작성에서 도우미 목록을 한 번도 안 보고 도우미 파일 1개')]);
    목록표시남기기(자료, 'cat', new Date('2026-12-03T00:00:00Z'));
    expect(readFileSync(join(자료, 목록표시), 'utf8')).toBe('2026-12-03T00:00:00.000Z cat\n');
    expect(목록안봄([도우미, 케이스], 자료)).toEqual([]);
  });

  it('도우미를 안 고쳤거나 자료 폴더를 모르면 안 본다', () => {
    expect(목록안봄([케이스], 임시())).toEqual([]);
    expect(목록안봄([도우미], undefined)).toEqual([]);
  });

  it('자료 폴더가 링크면 표시를 남기지 않는다', () => {
    const 밖 = 임시();
    const 링크 = join(임시(), '자료');
    symlinkSync(밖, 링크);
    목록표시남기기(링크, 'cat');
    expect(목록안봄([도우미], 밖)).toHaveLength(1);
  });
});

describe('남은draft', () => {
  it('helpers/draft-*.helper.ts 가 남으면 막는다', () => {
    expect(남은draft([도우미, { 경로: 'tests/cat/helpers/draft-plant.helper.ts', 글: '' }])).toEqual([expect.stringMatching(/^tests\/cat\/helpers\/draft-plant\.helper\.ts:1 보조가 남긴 draft 도우미가 남았다/)]);
    expect(남은draft([도우미])).toEqual([]);
  });
});

describe('겹친이름', () => {
  it('신규 도우미 이름이 이미 있는 이름을 품으면 짚고, 짧은 이름 · 기준에 있던 이름은 안 짚는다', () => {
    const 바뀐 = { 경로: 'tests/cat/helpers/stage.helper.ts', 글: 'export async function 걷기() {}\nexport async function 셋째맵들어가기() {}\nexport async function 보스치기() {}' };
    const 기준 = new Map([[바뀐.경로, 'export async function 보스치기() {}']]);
    const 줄 = 겹친이름([바뀐], [도우미, 바뀐, 케이스], 기준);
    expect(줄).toEqual(['tests/cat/helpers/stage.helper.ts:2 신규 도우미 셋째맵들어가기 의 이름이 맵들어가기(tests/cat/helpers/map.helper.ts)과 겹친다. 같은 일이면 있는 것을 인자로 넓혀 쓴다']);
  });

  it('새 파일의 이름도 신규로 보고, 기준 글을 못 읽으면 안 본다', () => {
    const 새파일 = { 경로: 'tests/cat/helpers/draft-a.helper.ts', 글: 'export const 맵들어가기2 = async () => {};' };
    expect(겹친이름([새파일], [도우미, 새파일], new Map())).toHaveLength(1);
    expect(겹친이름([새파일], [도우미, 새파일], null)).toEqual([]);
  });
});
