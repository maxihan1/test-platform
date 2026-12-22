// 케이스 코드 품질 검사 묶음 — 바뀐 파일만 보기 · 못 읽으면 폴더 전체를 경고로 · 기준 글 읽기 · 서비스 종류 (도메인/작성 §3.6 「프로시저 짜기」)
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { 기준글묶기, 기준목록이름 } from './authoring-base-list.js';
import { 기준글이름, 기준글읽기 } from './authoring-base-text.js';
import { 서비스종류읽기, 자료폴더환경, 품질검사들 } from './authoring-check-quality.js';

const 밖 = mkdtempSync(join(tmpdir(), 'authoring-quality-'));
afterAll(() => rmSync(밖, { recursive: true, force: true }));

const 절차글 = (정리: string) => `import { defineCase, defineProcedure, test, verify } from '@platform/kit';
const 가 = defineCase({ tcId: 'X-FN-001', name: '가', platforms: ['android'], precondition: [], params: null, expected: null });
export const procedure = defineProcedure({ procId: 'X-TP-001', name: '흐름', platforms: ['android'], precondition: [], cases: [가] });
test(procedure, async ({ game }) => {
  ${정리}
  await test.case(가, async () => {
    await test.step('연다', async () => {
      await verify('열려 있다', await game.열렸나(), true, { blocker: true });
      await verify('값이 맞다', await game.값(), 3);
    });
  });
});
`;

function 트리만들기(이름: string, 파일들: Record<string, string>): string {
  const 트리 = join(밖, 이름);
  for (const [경로, 글] of Object.entries(파일들)) {
    mkdirSync(join(트리, 경로, '..'), { recursive: true });
    writeFileSync(join(트리, 경로), 글);
  }
  return 트리;
}

/** 실제 작성처럼 기준은 트리 밖 git 에 두고(작성 트리에는 .git 이 없다) 에이전트가 자료 폴더에 두는 기준 목록 자리를 돌려준다 */
function 기준자료(이름: string, 파일들: Record<string, string>): string {
  const 저장소 = 트리만들기(이름, 파일들);
  const git = (...인자: string[]) => execFileSync('git', ['-c', 'user.email=a@b.c', '-c', 'user.name=t', ...인자], { cwd: 저장소, encoding: 'utf8' });
  git('init', '-q');
  git('add', '.');
  git('commit', '-q', '-m', 'base');
  const 자료 = join(밖, `${이름}-자료`);
  mkdirSync(자료, { recursive: true });
  const 목록 = join(자료, 기준목록이름);
  const 목록글 = git('ls-tree', '-r', '-z', 'HEAD', '--', 'tests');
  writeFileSync(목록, 목록글);
  writeFileSync(join(자료, 기준글이름), JSON.stringify(기준글묶기(목록글, 'x', (입력) => ({ ok: true, 낸것: execFileSync('git', ['cat-file', '--batch'], { cwd: 저장소, input: 입력, encoding: 'utf8' }), 이유: '' }))));
  return 목록;
}

describe('품질검사들', () => {
  const 정리없는글 = 절차글('');

  it('바뀐 파일의 어긋남은 막는 결과로 낸다 — 안 바뀐 파일은 안 본다', () => {
    const 트리 = 트리만들기('좁힘', { 'tests/x/X-TP-001.spec.ts': 정리없는글, 'tests/x/X-TP-002.spec.ts': 정리없는글.replace('X-TP-001', 'X-TP-002') });
    const r = 품질검사들(트리, 'x', ['tests/x/X-TP-001.spec.ts'], {});
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ 이름: '정리 없는 프로시저', ok: false });
    expect(r[0]!.줄들).toHaveLength(1);
  });

  it('고칠 것이 없으면 결과 줄을 안 낸다', () => {
    const 트리 = 트리만들기('깨끗', { 'tests/x/X-TP-001.spec.ts': 절차글("await test.cleanup('치운다', async () => undefined);") });
    expect(품질검사들(트리, 'x', ['tests/x/X-TP-001.spec.ts'], {})).toEqual([]);
  });

  it('바뀐 파일을 못 읽으면 폴더 전체를 보되 경고로만 낸다', () => {
    const 트리 = 트리만들기('못좁힘', { 'tests/x/X-TP-001.spec.ts': 정리없는글 });
    const r = 품질검사들(트리, 'x', { 이유: '목록이 없다' }, {});
    expect(r[0]).toMatchObject({ 이름: '정리 없는 프로시저', ok: true, 경고: true });
    expect(r[0]!.머리).toMatch(/폴더 전체를 봤다 — 목록이 없다/);
  });

  it('웹 자료 폴더가 있으면 도우미 목록을 안 보고 도우미를 손본 것을 막는다', () => {
    const 트리 = 트리만들기('웹목록', { 'tests/x/helpers/data.helper.ts': 'export const 가 = 1;\n' });
    const 자료 = join(밖, '웹목록-자료');
    mkdirSync(자료, { recursive: true });
    const r = 품질검사들(트리, 'x', ['tests/x/helpers/data.helper.ts'], { AUTHORING_WEB_DIR: 자료 });
    expect(r.find((x) => x.이름 === '도우미 목록을 안 보고 도우미 손봄')).toMatchObject({ ok: false });
    expect(서비스종류읽기({ AUTHORING_WEB_DIR: 자료 })).toBe('웹');
  });

  it('API 자료 폴더가 있어도 도우미 목록을 안 보고 도우미를 손본 것을 막고 종류는 API 다', () => {
    const 트리 = 트리만들기('API목록', { 'tests/x/helpers/api.helper.ts': 'export const 가 = 1;\n' });
    const 자료 = join(밖, 'API목록-자료');
    mkdirSync(자료, { recursive: true });
    const r = 품질검사들(트리, 'x', ['tests/x/helpers/api.helper.ts'], { AUTHORING_API_DIR: 자료 });
    expect(r.find((x) => x.이름 === '도우미 목록을 안 보고 도우미 손봄')).toMatchObject({ ok: false });
    expect(서비스종류읽기({ AUTHORING_API_DIR: 자료 })).toBe('API');
  });
});

describe('품질 경고 머리 — 기준 글을 못 읽은 이유', () => {
  it('기준 목록이 없으면 그 이유를 경고 머리에 싣는다', () => {
    const 트리 = 트리만들기('기준없음', { 'tests/x/X-TP-001.spec.ts': 절차글("await test.cleanup('치운다', async () => undefined);\n  try { await game.값(); } catch {}") });
    const 경고 = 품질검사들(트리, 'x', ['tests/x/X-TP-001.spec.ts'], {}).find((r) => r.이름 === '품질 경고');
    expect(경고?.머리).toContain('기준 글을 못 읽어');
    expect(경고?.머리).toContain('기준 목록 파일이 없다');
  });
});

describe('키 목록 누르기 — 이번 작성이 신규로 쓰거나 변경한 반복만 막는다', () => {
  const 도우미경로 = 'tests/x/helpers/menu.helper.ts';
  const 반복 = (키들: string) => `  for (const 키 of [${키들}]) { await game.key(키); await 쉬기(1000); }\n`;
  const 도우미글 = (몸: string) => `export async function 들어가기(game: G) {\n${몸}}\n`;
  const 케이스 = { 'tests/x/X-TP-001.spec.ts': 절차글("await test.cleanup('치운다', async () => undefined);\n  await 들어가기(game);").replace("import {", "import { 들어가기 } from './helpers/menu.helper.js';\nimport {") };

  function 기준두고(이름: string, 기준글: string, 지금글: string) {
    const 트리 = 트리만들기(이름, { ...케이스, [도우미경로]: 지금글 });
    const 목록 = 기준자료(`${이름}-기준`, { ...케이스, [도우미경로]: 기준글 });
    return 품질검사들(트리, 'x', [도우미경로], { AUTHORING_BASE_LIST: 목록 });
  }

  it('신규로 쓴 반복은 그 줄을 짚어 막는다', () => {
    const r = 기준두고('키목록신규', 도우미글(''), 도우미글(반복("'Return', 'RightArrow', 'Return'")));
    expect(r.find((x) => x.이름 === '화면 확인 없이 키 목록 누르기')).toMatchObject({ ok: false, 줄들: [expect.stringMatching(/^tests\/x\/helpers\/menu\.helper\.ts:2 /)] });
    expect(r.find((x) => x.이름 === '품질 경고')?.줄들.join('\n') ?? '').not.toContain('키 목록');
  });

  it('키를 변경한 반복도 막고, 기준에 그대로 있던 반복은 안 짚는다', () => {
    expect(기준두고('키목록변경', 도우미글(반복("'Return'")), 도우미글(반복("'Return', 'Return'"))).find((x) => x.이름 === '화면 확인 없이 키 목록 누르기')?.ok).toBe(false);
    const 그대로 = 기준두고('키목록그대로', 도우미글(반복("'Return'")), `// 다른 줄만 변경\n${도우미글(반복("'Return'"))}`);
    expect(그대로.map((x) => x.이름)).not.toContain('화면 확인 없이 키 목록 누르기');
  });

  it('기준에 있던 반복을 복사해 하나 더 쓰면 더 쓴 것을 막고, 맨 위 상수 배열의 키만 변경해도 막는다', () => {
    const 복사 = 기준두고('키목록복사', 도우미글(반복("'Return'")), 도우미글(반복("'Return'") + 반복("'Return'")));
    expect(복사.find((x) => x.이름 === '화면 확인 없이 키 목록 누르기')?.줄들).toEqual([expect.stringMatching(/menu\.helper\.ts:3 /)]);
    const 상수 = (키들: string) => `const 차례 = [${키들}];\n${도우미글('  for (const 키 of 차례) { await game.key(키); await 쉬기(1000); }\n')}`;
    expect(기준두고('키목록상수', 상수("'Return'"), 상수("'Return', 'RightArrow'")).find((x) => x.이름 === '화면 확인 없이 키 목록 누르기')?.ok).toBe(false);
  });

  it('변경 파일 목록을 못 읽으면 막지 않고 품질 경고로만 낸다', () => {
    const 트리 = 트리만들기('키목록못좁힘', { ...케이스, [도우미경로]: 도우미글(반복("'Return'")) });
    const 목록 = join(밖, '키목록못좁힘-목록.z');
    writeFileSync(목록, '');
    const r = 품질검사들(트리, 'x', { 이유: '목록이 없다' }, { AUTHORING_BASE_LIST: 목록 });
    expect(r.map((x) => x.이름)).not.toContain('화면 확인 없이 키 목록 누르기');
    expect(r.find((x) => x.이름 === '품질 경고')?.줄들.join('\n')).toContain('키 목록을 화면 확인 없이 차례로 누르기');
  });

  it('기준 글을 못 읽으면 막지 않고 품질 경고로만 낸다', () => {
    const 트리 = 트리만들기('키목록기준없음', { ...케이스, [도우미경로]: 도우미글(반복("'Return'")) });
    const r = 품질검사들(트리, 'x', [도우미경로], {});
    expect(r.map((x) => x.이름)).not.toContain('화면 확인 없이 키 목록 누르기');
    expect(r.find((x) => x.이름 === '품질 경고')?.줄들.join('\n')).toContain('키 목록을 화면 확인 없이 차례로 누르기');
  });
});

describe('기준글읽기 · 서비스종류읽기', () => {
  it('에이전트가 둔 기준 글 파일에서 읽고, 목록에 없는 파일은 새 파일이라 뺀다 · 못 읽으면 이유를 돌려준다', () => {
    const 목록 = 기준자료('기준-git', { 'tests/x/a.ts': '옛 글\n', 'tests/x/d.ts': '둘째 글 한글 ✓\n', 'tests/y/b.ts': '다른 폴더\n', 'tests/x/c.png': 'png' });
    expect(JSON.parse(readFileSync(join(밖, '기준-git-자료', 기준글이름), 'utf8'))).toEqual({ 'tests/x/a.ts': '옛 글\n', 'tests/x/d.ts': '둘째 글 한글 ✓\n' });
    const 읽음 = 기준글읽기(목록, ['tests/x/a.ts', 'tests/x/새것.ts']);
    expect(읽음 instanceof Map && 읽음.get('tests/x/a.ts')).toBe('옛 글\n');
    expect(읽음 instanceof Map && 읽음.has('tests/x/새것.ts')).toBe(false);
    expect(기준글읽기(목록, ['tests/y/b.ts'])).toEqual({ 이유: '기준 글 파일에 tests/y/b.ts이 없다' });
    expect(기준글읽기(undefined, ['tests/x/a.ts'])).toEqual({ 이유: '기준 목록 파일이 없다' });
    expect(기준글읽기(join(밖, '없다'), ['tests/x/a.ts'])).toMatchObject({ 이유: expect.stringContaining('기준 목록을 못 읽었다') });
    rmSync(join(밖, '기준-git-자료', 기준글이름));
    expect(기준글읽기(목록, ['tests/x/a.ts'])).toMatchObject({ 이유: expect.stringContaining('기준 글 파일을 못 읽었다') });
  });

  it('환경으로 서비스 종류를 가른다 — 게임 · 앱 · API · 웹', () => {
    expect(서비스종류읽기({ AUTHORING_GAME_DIR: '/g' })).toBe('게임');
    expect(서비스종류읽기({ AUTHORING_APP_DIR: '/a' })).toBe('앱');
    expect(서비스종류읽기({ PLATFORM_API_AUTHS: '[{}]' })).toBe('API');
    expect(서비스종류읽기({})).toBe('웹');
  });

  it('작성 실행이 종류별 자료 폴더 환경값을 하나만 넘기고, 빠른 검사가 그 값으로 같은 종류를 읽는다 (PR #1216 남은 것)', () => {
    expect(자료폴더환경({ 종류: 'API' }, '/자료')).toEqual({ AUTHORING_API_DIR: '/자료' });
    expect(자료폴더환경({ 종류: 'APP' }, '/자료')).toEqual({ AUTHORING_APP_DIR: '/자료' });
    expect(자료폴더환경({ 종류: 'SCREEN' }, '/자료')).toEqual({ AUTHORING_WEB_DIR: '/자료' });
    expect(자료폴더환경({ 종류: 'GAME', 게임: true }, '/자료')).toEqual({ AUTHORING_GAME_DIR: '/자료' });
    expect(자료폴더환경({}, '/자료')).toEqual({});
    expect(서비스종류읽기(자료폴더환경({ 종류: 'API' }, '/자료'))).toBe('API');
    expect(서비스종류읽기(자료폴더환경({ 종류: 'APP' }, '/자료'))).toBe('앱');
    expect(서비스종류읽기(자료폴더환경({ 종류: 'SCREEN' }, '/자료'))).toBe('웹');
    expect(서비스종류읽기(자료폴더환경({ 종류: 'GAME', 게임: true }, '/자료'))).toBe('게임');
  });
});

describe('본문이 같은 신규 도우미 — 품질 경고', () => {
  it('신규 도우미 본문이 기준에 있던 도우미와 같으면 품질 경고에 싣는다', () => {
    const 몸 = [
      '(game: G, 최대 = 6): Promise<void> {',
      '  for (let 번 = 0; 번 < 최대; 번 += 1) {',
      "    if (await game.보이나('홈')) return;",
      "    await game.key('Escape');",
      '    await 쉬기(500);',
      '  }',
      "  throw new Error('홈이 안 보인다');",
      '}',
    ].join('\n');
    const 있던경로 = 'tests/x/helpers/home.helper.ts';
    const 신규경로 = 'tests/x/helpers/back.helper.ts';
    const 트리 = 트리만들기('닮은도우미', { [있던경로]: `export async function 홈으로${몸}\n`, [신규경로]: `export async function 돌아가기${몸}\n` });
    const 목록 = 기준자료('닮은도우미-기준', { [있던경로]: `export async function 홈으로${몸}\n` });
    const 경고 = 품질검사들(트리, 'x', [신규경로], { AUTHORING_BASE_LIST: 목록 }).find((r) => r.이름 === '품질 경고');
    expect(경고?.줄들).toContainEqual(expect.stringContaining('tests/x/helpers/back.helper.ts:1 신규 도우미 돌아가기 의 본문이 홈으로(tests/x/helpers/home.helper.ts:1)과 100% 같다'));
  });
});
