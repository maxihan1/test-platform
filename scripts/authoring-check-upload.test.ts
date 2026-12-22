// 빠른 검사의 업로드 막힘 검사 — 업로드가 거절할 사유를 같은 판정 함수로 미리 보는지 · 업로드 거절 자리가 표와 맞는지 (작성-에이전트 "빠른 검사 명령")
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 업로드거절자리, 업로드막힘사유들, type 미리보기재료 } from './authoring-check-upload.js';
import { 가림표 } from './authoring-reverse.js';

const 자리들: string[] = [];
afterEach(() => {
  for (const 자리 of 자리들.splice(0)) rmSync(자리, { recursive: true, force: true });
});

const 케이스 = (tcId: string, 덧 = '') => `import { defineCase } from '@platform/kit';\nexport const spec = defineCase({\n  tcId: '${tcId}',\n  name: 'n',\n${덧}});\n`;
const 번호 = (i: number) => `X-FN-${String(i).padStart(3, '0')}`;

/** 트리(tests/x 케이스 n 개) · 결과 폴더 · 자료 폴더 */
function 차림(케이스수: number) {
  const 뿌리 = mkdtempSync(join(tmpdir(), 'authoring-check-upload-'));
  자리들.push(뿌리);
  const 트리 = join(뿌리, 'tree');
  const 결과폴더 = join(뿌리, 'tmp');
  const 자료 = join(뿌리, 'data');
  for (const 폴더 of [join(트리, 'tests', 'x'), join(트리, 'docs', 'cases'), 결과폴더, 자료]) mkdirSync(폴더, { recursive: true });
  for (let i = 1; i <= 케이스수; i += 1) writeFileSync(join(트리, 'tests', 'x', `${번호(i)}.spec.ts`), 케이스(번호(i)));
  const 재료: 미리보기재료 = { 트리, 원장사본: '없음', 접두사: 'X', 폴더: 'x', 바뀐: null, 결과폴더, 테스트수정: false, 디바이스: null, 비밀번호들: [], 피그마토큰: undefined, 팜토큰: undefined };
  return { 트리, 결과폴더, 자료, 재료 };
}

/** 돌려 보기 기록 하나 — 앞 깨짐수 건은 예외로 끝난 Fail, 나머지는 Pass */
function 기록쓰기(결과폴더: string, 케이스수: number, 깨짐수: number): void {
  const suites = Array.from({ length: 케이스수 }, (_, i) => ({
    file: `x/${번호(i + 1)}.spec.ts`,
    specs: [{ tests: [{ projectName: 'desktop', status: i < 깨짐수 ? 'unexpected' : 'expected', results: [{ duration: 5, ...(i < 깨짐수 ? { error: { message: 'TimeoutError: 30000ms' } } : {}) }] }] }],
  }));
  writeFileSync(join(결과폴더, 'gate3-final-1.json'), JSON.stringify({ config: { workers: 1 }, stats: { startTime: '2026-12-14T09:00:00.000Z' }, suites }));
}

describe('업로드거절자리 — 업로드의 거절 자리를 빠짐없이 가른다', () => {
  it('업로드 코드의 손.끝내기(거절(…)) 자리 수와 표의 줄 수가 같다 — 거절 자리가 늘면 표와 미리 보기를 같이 정한다', () => {
    const 글 = readFileSync(join(import.meta.dirname, 'authoring-upload.ts'), 'utf8');
    const 자리수 = 글.split('\n').filter((l) => /손\.끝내기\(.*거절\(/.test(l)).length;
    expect(업로드거절자리).toHaveLength(자리수);
  });
});

describe('업로드막힘사유들', () => {
  it('돌려 보기에서 깨진 케이스가 받아들임 기준을 넘으면 업로드와 같은 사유로 막는다(BRMO #16840)', async () => {
    const { 결과폴더, 재료 } = 차림(12);
    기록쓰기(결과폴더, 12, 11);
    const { 막힘 } = await 업로드막힘사유들(재료);
    expect(막힘).toHaveLength(1);
    expect(막힘[0]).toMatch(/^돌려 보기에서 깨지거나 막힌 케이스가 많다 — 돈 케이스 12건 가운데 깨짐 11건/);
  });

  it('테스트 수정 묶음은 PR 에서 뺄 케이스를 몰라 받아들임 기준을 안 본다', async () => {
    const { 결과폴더, 재료 } = 차림(12);
    기록쓰기(결과폴더, 12, 11);
    expect((await 업로드막힘사유들({ ...재료, 테스트수정: true })).막힘).toEqual([]);
  });

  it('기준 안이면 막지 않고, 돌려 보기 기록이 없으면(첫 실행 전) 아무것도 막지 않는다', async () => {
    const 안 = 차림(12);
    기록쓰기(안.결과폴더, 12, 2);
    expect((await 업로드막힘사유들(안.재료)).막힘).toEqual([]);
    expect(await 업로드막힘사유들(차림(12).재료)).toEqual({ 막힘: [], 못봄: [] });
  });

  it('디바이스 작성은 디바이스에서 한 번이라도 실행한 뒤에만 held 없이 안 돈 디바이스 케이스를 업로드와 같은 사유로 막는다', async () => {
    const { 트리, 결과폴더, 재료 } = 차림(0);
    for (const t of ['X-FN-001', 'X-FN-002']) writeFileSync(join(트리, 'tests', 'x', `${t}.spec.ts`), 케이스(t, "  platforms: ['android'],\n"));
    const 디바이스재료 = { ...재료, 디바이스: '앱' as const, 바뀐: ['tests/x/X-FN-001.spec.ts', 'tests/x/X-FN-002.spec.ts'] };
    expect((await 업로드막힘사유들(디바이스재료)).막힘).toEqual([]);

    writeFileSync(join(결과폴더, 'gate3-app-차수.jsonl'), JSON.stringify({ 번: 1, 시작: 1, 대상: {} }));
    const suites = [{ file: 'x/X-FN-001.spec.ts', specs: [{ tests: [{ projectName: 'android', status: 'expected', results: [{ duration: 5 }] }] }] }];
    writeFileSync(join(결과폴더, 'gate3-app-1.json'), JSON.stringify({ config: { workers: 1 }, stats: { startTime: '2999-01-01T00:00:00.000Z' }, suites }));
    const { 막힘 } = await 업로드막힘사유들(디바이스재료);
    expect(막힘).toHaveLength(1);
    expect(막힘[0]).toMatch(/^held 없이 디바이스에서 실행하지 못한 앱 케이스가 1건 남았다\..* x\/X-FN-002\.spec\.ts 이다$/);
    expect((await 업로드막힘사유들({ ...디바이스재료, 디바이스: null })).막힘).toEqual([]);
  });

  it('원장 요구가 남았는데 케이스 파일이 0건이면 케이스 0건으로 막는다', async () => {
    const { 트리, 자료, 재료 } = 차림(0);
    const 원장 = { 항목: [{ 번호: 'REQ-A-1', 자료: 'a', 지문: '0000000000000000' }], 가족: {}, 모드: {}, 경고: [], 빠진자료: [], 형태: {} };
    writeFileSync(join(자료, 'ledger.json'), JSON.stringify({ 원장, 사람이뺌: [], 다음요청: [], 제거함: [], 칸재료: { 접두사: 'X', 기준줄: [], 칸: {}, 쓰인: [] } }));
    writeFileSync(join(트리, 'docs', 'cases', 'X.md'), '## 요구사항\n\n| 요구 | 축 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |\n|---|---|---|---|---|---|---|---|\n| 1 | 정상 | 전 | 조 | 결 | a REQ-A-1 | X-FN-001 | 2026-12-14 |\n');
    const { 막힘 } = await 업로드막힘사유들({ ...재료, 원장사본: join(자료, 'ledger.json') });
    expect(막힘).toHaveLength(1);
    expect(막힘[0]).toMatch(/^케이스가 0건이다 — 요구 1개/);
  });

  it('이어 작성이 맡은 [다음에 작성] 케이스를 다시 쓰지 않았으면 업로드와 같은 사유로 막는다', async () => {
    const { 트리, 자료, 재료 } = 차림(1);
    const 원장 = { 항목: ['REQ-A-1', 'REQ-A-2'].map((번호) => ({ 번호, 자료: 'a', 지문: '0000000000000000' })), 가족: {}, 모드: {}, 경고: [], 빠진자료: [], 형태: {} };
    writeFileSync(join(자료, 'ledger.json'), JSON.stringify({ 원장, 사람이뺌: [], 다음요청: [], 제거함: [], 칸재료: { 접두사: 'X', 기준줄: [], 칸: {}, 쓰인: ['X-FN-001', 'X-FN-004'] }, 다시쓸: [{ tcId: 'X-FN-004', 번호들: ['REQ-A-2'] }], 다시쓸없음: [] }));
    writeFileSync(join(트리, 'docs', 'cases', 'X.md'), '## 요구사항\n\n| 요구 | 축 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |\n|---|---|---|---|---|---|---|---|\n| 1 | 정상 | 전 | 조 | 결 | a REQ-A-1 | X-FN-001 | 2026-12-14 |\n| 2 | 정상 | 전 | 조 | 결 | a REQ-A-2 · 보류 — 시간 | 제거함(X-FN-004) | 2026-12-14 |\n');
    const { 막힘 } = await 업로드막힘사유들({ ...재료, 원장사본: join(자료, 'ledger.json') });
    expect(막힘).toHaveLength(1);
    expect(막힘[0]).toMatch(/^\[다음에 작성\]으로 넘긴 케이스 1건을 아직 다시 쓰지 않았다\(X-FN-004\(REQ-A-2\)\)/);
  });

  it('업로드할 수 없는 tests 파일을 막고 .gitignore 이름이 든 경로는 업로드처럼 안 본다', async () => {
    const { 트리, 재료 } = 차림(1);
    writeFileSync(join(트리, '.gitignore'), '# 메모\n.DS_Store\ntest-results/\n.claude/worktrees/\n');
    writeFileSync(join(트리, 'tests', 'x', 'util.ts'), 'export const a = 1;\n');
    const { 막힘 } = await 업로드막힘사유들({ ...재료, 바뀐: ['tests/x/X-FN-001.spec.ts', 'tests/x/util.ts', 'tests/x/.DS_Store', 'tests/x/test-results/a.json'] });
    expect(막힘).toHaveLength(1);
    expect(막힘[0]).toMatch(/^테스트만 바뀐 것이 아니다 — .* 만 올린다: tests\/x\/X-FN-001\.spec\.ts · tests\/x\/util\.ts$/);
  });

  it('바뀐 케이스에 남은 가림표와 환경의 피그마 토큰을 업로드와 같은 문장으로 막는다', async () => {
    const { 트리, 재료 } = 차림(1);
    writeFileSync(join(트리, 'tests', 'x', 'X-FN-001.spec.ts'), 케이스('X-FN-001', `  params: { password: '${가림표}', figma: 'figd_secret_12345' },\n`));
    const { 막힘 } = await 업로드막힘사유들({ ...재료, 바뀐: ['tests/x/X-FN-001.spec.ts'], 비밀번호들: ['pw-123456'], 피그마토큰: 'figd_secret_12345' });
    expect(막힘).toHaveLength(2);
    expect(막힘[0]).toMatch(/^케이스 · 안내도 파일에 가린 비밀번호 표시/);
    expect(막힘[1]).toBe('올릴 파일이나 PR 본문에 피그마 토큰이 들어 있다 — 올리지 않는다');
  });
});
