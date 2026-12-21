// 기획서와 다름 표시 정리가 판단하는 사이에 다른 쪽이 적은 표시 줄을 잃지 않는지 보는 테스트(code-review · 웹 보조 넷이 동시에 실행 명령을 부른다)
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 다름파일, 다름표시거르기 } from './authoring-app-differs.js';
import { 빨강줄적기 } from './authoring-proc-rerun.js';

vi.mock('node:fs', async (원본) => {
  const fs = await 원본<typeof import('node:fs')>();
  return { ...fs, readFileSync: vi.fn(fs.readFileSync) };
});

let 폴더 = '';
afterEach(() => rmSync(폴더, { recursive: true, force: true }));

describe('다름표시거르기 — 판단하는 사이에 적힌 표시 줄', () => {
  it('표시 파일을 읽은 뒤 쓰기 전에 AI 나 같은 때 완료된 다른 실행이 적은 줄은 남기고, 뺄 케이스만 뺀다', () => {
    폴더 = mkdtempSync(join(tmpdir(), 'app-differs-reread-'));
    const [결과폴더, 트리] = [join(폴더, 'gate3'), join(폴더, 'tree')];
    mkdirSync(결과폴더, { recursive: true });
    mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
    빨강줄적기(결과폴더, 'gate3-app', [{ 파일: 'mda/MDA-TP-001.spec.ts', tcId: 'MDA-FN-A-001', 수정: 1, 오류: null, 실행: 1 }]);
    writeFileSync(다름파일(결과폴더), 'MDA-FN-A-001\n');

    const 원래 = vi.mocked(readFileSync).getMockImplementation() as (...a: unknown[]) => unknown;
    let 적음 = false;
    vi.mocked(readFileSync).mockImplementation(((...a: unknown[]) => {
      const 글 = 원래(...a);
      if (a[0] === 다름파일(결과폴더) && !적음) {
        적음 = true;
        appendFileSync(다름파일(결과폴더), 'MDA-FN-A-002 다른 실행이 막 적은 표시\n');
      }
      return 글;
    }) as typeof readFileSync);

    expect(다름표시거르기(결과폴더, 트리, 'gate3-app')).toEqual(['MDA-FN-A-001 — 마지막 판정이 Pass 다']);
    expect(readFileSync(다름파일(결과폴더), 'utf8')).toBe('MDA-FN-A-002 다른 실행이 막 적은 표시\n');
  });
});
