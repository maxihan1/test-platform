// 프로시저 케이스 줄의 오브젝트 목록 선택 단위 테스트. 케이스가 따로 남긴 목록이 있으면 목록 · 다운로드 경로 둘 다 그것을 game-tree.txt 이름으로 준다. DB 없이 임시 artifacts 폴더만 쓴다

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { FARM_EVIDENCE_DIR, runDir } from '@platform/kit';
import Fastify from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { 실행단위번호, 실행단위자리 } from './execRead.js';
import { 팜증적경로, 팜증적목록, 항목팜증적 } from './farmEvidence.js';

vi.mock('./farmToken.js', () => ({ 실행팜토큰: vi.fn(async () => undefined), 서버팜토큰: vi.fn(async () => undefined), 실행표시: vi.fn(async () => ({})) }));
vi.mock('./execRead.js', () => ({ 실행단위번호: vi.fn(async () => null), 실행단위자리: vi.fn(async () => null) }));

let 임시: string;
// 실행 3 의 실행 단위 9. 케이스 줄 11(DEMO-FN-002)은 가운데서 Fail 해 따로 남긴 목록이 있고, 줄 12(DEMO-FN-003)는 없다
const 팜폴더 = () => join(runDir('3', '9'), FARM_EVIDENCE_DIR);

beforeEach(() => {
  임시 = mkdtempSync(join(tmpdir(), 'farm-case-tree-'));
  process.env.PLATFORM_ARTIFACTS_DIR = 임시;
  mkdirSync(팜폴더(), { recursive: true });
  writeFileSync(join(팜폴더(), 'game-tree.txt'), '/Canvas/상점 창');
  writeFileSync(join(팜폴더(), 'game-tree-DEMO-FN-002.txt'), '/Canvas/가방 창');
  writeFileSync(join(팜폴더(), 'logcat.txt'), 'E/App');
  vi.mocked(실행단위자리).mockImplementation(async (_runId, historyId) =>
    historyId === 11 ? { 번호: 9, 통과: false, tcId: 'DEMO-FN-002' } : historyId === 12 ? { 번호: 9, 통과: false, tcId: 'DEMO-FN-003' } : null,
  );
  vi.mocked(실행단위번호).mockImplementation(async (_runId, historyId) => (historyId === 11 || historyId === 12 ? 9 : null));
});

afterEach(() => {
  delete process.env.PLATFORM_ARTIFACTS_DIR;
  rmSync(임시, { recursive: true, force: true });
});

describe('케이스 줄의 오브젝트 목록', () => {
  it('목록은 그 케이스가 남긴 것을 game-tree.txt 이름으로 싣고, 다른 케이스 것은 어느 줄에도 싣지 않는다', async () => {
    expect(await 항목팜증적(3, 11)).toEqual([
      { name: 'game-tree.txt', bytes: Buffer.byteLength('/Canvas/가방 창') },
      { name: 'logcat.txt', bytes: 5 },
    ]);
    expect(await 항목팜증적(3, 12)).toEqual([
      { name: 'game-tree.txt', bytes: Buffer.byteLength('/Canvas/상점 창') },
      { name: 'logcat.txt', bytes: 5 },
    ]);
    expect((await 팜증적목록(3, 9)).map((f) => f.name)).toEqual(['game-tree.txt', 'logcat.txt']);
  });

  it('다운로드 경로도 그 케이스가 남긴 것을 주고, 없으면 실행 단위 끝의 것을 준다. 케이스 파일 이름으로는 내주지 않는다', async () => {
    const app = Fastify();
    await app.register(팜증적경로, { prefix: '/api' });

    expect((await app.inject({ method: 'GET', url: '/api/runs/3/items/11/farm/game-tree.txt' })).body).toBe('/Canvas/가방 창');
    expect((await app.inject({ method: 'GET', url: '/api/runs/3/items/12/farm/game-tree.txt' })).body).toBe('/Canvas/상점 창');
    expect((await app.inject({ method: 'GET', url: '/api/runs/3/items/12/farm/game-tree-DEMO-FN-002.txt' })).statusCode).toBe(404);
  });
});
