// 도우미 목록 검사. 내보낸 함수의 서명 · 실행 기록 · 쓰는 케이스를 한 줄로 찍고, 가장 새 기록을 고르며, 타입만 내보낸 것은 뺀다
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 게임기록줄이기, 기록글, 기록모으기, 목록, 빈목록, 쓰는곳, 쓰는곳글, 앱기록줄이기, 줄이기 } from './authoring-helper-list.js';

const 자리들: string[] = [];
const 임시 = () => {
  const d = mkdtempSync(join(tmpdir(), 'helper-list-'));
  자리들.push(d);
  return d;
};
afterEach(() => {
  for (const d of 자리들.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe('기록모으기', () => {
  it('함수마다 건수를 세고 가장 새 기록만 줄인다', () => {
    const d = 임시();
    writeFileSync(join(d, '20261201000000000-맵들어가기.json'), JSON.stringify({ 장면들: ['Old'], 걸린ms: 1000, 게임오류: [] }));
    writeFileSync(join(d, '20261202000000000-맵들어가기.json'), JSON.stringify({ 장면들: ['Menu', 'BossRoom3'], 걸린ms: 12168, 게임오류: ['x'] }));
    writeFileSync(join(d, '20261202000000000-맵들어가기.jpg'), '');
    writeFileSync(join(d, 'trials.json'), '{}');
    const r = 기록모으기(d, 게임기록줄이기);
    expect([...r.keys()]).toEqual(['맵들어가기']);
    expect(r.get('맵들어가기')).toEqual({ 건수: 2, 장면: 'BossRoom3', ms: 12168, 오류: 1, 결과: '완료' });
  });

  it('도우미가 던진 기록은 던졌다로 줄이고 오류에 센다', () => {
    expect(게임기록줄이기({ 장면들: ['Menu'], 걸린ms: 30000, 게임오류: [], 오류: '맵에 못 들어갔다 시간 초과' })).toEqual({ 장면: 'Menu', ms: 30000, 오류: 1, 결과: '던졌다(맵에 못 들어갔다 시간 초과)' });
  });

  it('자리가 없으면 빈 목록이고 깨진 기록은 이유를 남긴다', () => {
    expect(기록모으기(join(임시(), '없음'), 게임기록줄이기).size).toBe(0);
    const d = 임시();
    writeFileSync(join(d, '20261202000000000-걷기.json'), '{');
    expect(기록모으기(d, 게임기록줄이기).get('걷기')?.결과).toMatch(/^기록을 못 읽음/);
  });
});

describe('줄 글', () => {
  it('앱 기록은 불렀다 · 던졌다로 줄인다', () => {
    expect(앱기록줄이기({ 걸린ms: 300, 값: { id: 1 } })).toEqual({ ms: 300, 오류: 0, 결과: '불렀다' });
    expect(앱기록줄이기({ 걸린ms: 50, 오류: '404' })).toEqual({ ms: 50, 오류: 1, 결과: '던졌다' });
  });

  it('기록 칸과 쓰는 곳 칸', () => {
    expect(기록글(undefined)).toBe('실행 기록 없음');
    expect(기록글({ 건수: 3, 장면: 'BossRoom3', ms: 12168, 오류: 0, 결과: '완료' })).toBe('실행 3번 · 마지막 장면 BossRoom3 · 12.2초 · 완료 · 오류 0');
    expect(쓰는곳글({ 케이스: [], 다른도우미: 0 })).toBe('케이스 0');
    expect(쓰는곳글({ 케이스: ['A', 'B', 'C', 'D'], 다른도우미: 2 })).toBe('케이스 4 (A, B, C 외) · 도우미 2');
  });

  it('game: GameDriver 를 빼고 길면 자른다', () => {
    expect(줄이기('(game: GameDriver, 한도초?: number) => Promise<boolean>')).toBe('(한도초?: number) => Promise<boolean>');
    expect(줄이기('(game: GameDriver) => void')).toBe('() => void');
    expect(줄이기(`() => ${'x'.repeat(200)}`)).toHaveLength(120);
  });
});

describe('쓰는곳', () => {
  it('이름이 단어로 나온 파일만 세고 정의 파일은 뺀다', () => {
    const 글 = new Map([
      ['/t/helpers/map.helper.ts', 'export async function 맵들어가기() {}'],
      ['/t/CAT-TP-002.spec.ts', 'await 맵들어가기(game);'],
      ['/t/CAT-TP-001.spec.ts', 'await 맵들어가기(game, 2);'],
      ['/t/CAT-TP-003.spec.ts', 'await 셋째맵들어가기(game);'],
      ['/t/helpers/stage.helper.ts', 'import { 맵들어가기 } from "./map.helper.js";'],
      ['/t/CAT-TP-004.spec.ts', 'await 메뉴.맵들어가기();'],
    ]);
    expect(쓰는곳('맵들어가기', '/t/helpers/map.helper.ts', 글)).toEqual({ 케이스: ['CAT-TP-001', 'CAT-TP-002'], 다른도우미: 1 });
  });
});

describe('목록', () => {
  it('함수 서명 · 실행 기록 · 쓰는 케이스를 찍고 타입만 내보낸 것은 뺀다', () => {
    const 뿌리 = 임시();
    writeFileSync(join(뿌리, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ES2022', module: 'NodeNext', moduleResolution: 'NodeNext', strict: true, noEmit: true } }));
    const 폴더 = join(뿌리, 'tests', 'cat');
    mkdirSync(join(폴더, 'helpers'), { recursive: true });
    writeFileSync(
      join(폴더, 'helpers', 'combat.helper.ts'),
      ['export type 줄 = { 주소: string };', 'export async function 보스가나올때까지(한도초 = 90): Promise<string | null> {', '  return 한도초 > 0 ? "boss" : null;', '}', 'export const 보스이름 = /_boss/;'].join('\n'),
    );
    writeFileSync(join(폴더, 'CAT-TP-009.spec.ts'), 'await 보스가나올때까지(30);');
    const 자료 = 임시();
    mkdirSync(join(자료, 'game-play'));
    writeFileSync(join(자료, 'game-play', '20261202000000000-보스가나올때까지.json'), JSON.stringify({ 장면들: ['Winter'], 걸린ms: 4000, 게임오류: [] }));

    mkdirSync(join(뿌리, 'docs', 'cases'), { recursive: true });
    writeFileSync(join(뿌리, 'docs', 'cases', 'CAT.helpers.md'), '## 보스가나올때까지\n- 언제: 단계\n- 어디서: 웨이브 중인 맵\n- 완료: 보스 주소를 돌려준다. 한도까지 안 나오면 null\n');
    const 글 = 목록(뿌리, 'cat', 자료);
    expect(글).toContain('      언제 단계 · 어디서 웨이브 중인 맵 · 완료 보스 주소를 돌려준다. 한도까지 안 나오면 null');
    expect(글).toContain('tests/cat/helpers/combat.helper.ts');
    expect(글).toContain(':2 보스가나올때까지 (한도초?: number) => Promise<string | null> · 실행 1번 · 마지막 장면 Winter · 4.0초 · 완료 · 오류 0 · 케이스 1 (CAT-TP-009)');
    expect(글).toContain(':5 보스이름 RegExp · 실행 기록 없음 · 케이스 0');
    expect(글).not.toMatch(/^ {2}:\d+ 줄 /m);
  });

  it('웹 실행 기록 자리를 주면 웹 준비 도우미에 닿는 케이스의 표본 실행 기록을 싣는다', () => {
    const 뿌리 = 임시();
    writeFileSync(join(뿌리, 'tsconfig.json'), '{"compilerOptions":{"strict":true}}');
    mkdirSync(join(뿌리, 'tests', 'mtw', 'helpers'), { recursive: true });
    writeFileSync(
      join(뿌리, 'tests', 'mtw', 'helpers', 'data.helper.ts'),
      "export async function 글만들기(page: { request: { post(u: string): Promise<void> } }) {\n  await page.request.post('/api/v1/statuses');\n}\nexport function 제목() {\n  return '홈';\n}",
    );
    writeFileSync(join(뿌리, 'tests', 'mtw', 'home.spec.ts'), "import { 글만들기 } from './helpers/data.helper.js';\nawait 글만들기(page);");
    const 자료 = 임시();
    const 기록 = 임시();
    // 파일 수정 시각은 1ms 보다 잘고 이 시각은 ms 로 잘린다. 1ms 를 더하지 않으면 같은 ms 안에 쓴 기록이 파일보다 옛것으로 보인다
    const 시작 = new Date(Date.now() + 1).toISOString();
    const 몸 = { stats: { startTime: 시작 }, suites: [{ file: 'mtw/home.spec.ts', specs: [{ tests: [{ projectName: 'desktop', status: 'expected', results: [{ duration: 10, startTime: 시작 }] }] }] }] };
    writeFileSync(join(기록, 'once-a-1.json'), JSON.stringify(몸));
    const 글 = 목록(뿌리, 'mtw', 자료, 기록);
    expect(글).toMatch(/:1 글만들기 .* · 실행 1번 · 표본 실행 마지막 Pass · 오류 0 · 케이스 1 \(home\)/);
    expect(글).toMatch(/:4 제목 .* · 실행 기록 없음 · 케이스 0/);
  });

  it('자료 폴더가 없으면 실행 기록 칸을 비우고, 도우미가 없으면 그렇게 말한다', () => {
    const 뿌리 = 임시();
    writeFileSync(join(뿌리, 'tsconfig.json'), '{"compilerOptions":{"strict":true}}');
    mkdirSync(join(뿌리, 'tests', 'app', 'helpers'), { recursive: true });
    writeFileSync(join(뿌리, 'tests', 'app', 'helpers', 'api.helper.ts'), 'export async function 로그인(id: string) { return id; }');
    expect(목록(뿌리, 'app')).toContain(':1 로그인 (id: string) => Promise<string> · 케이스 0\n      가이드 없음.');
    expect(목록(뿌리, 'none')).toBe(빈목록('none'));
    const 설정없음 = 임시();
    mkdirSync(join(설정없음, 'tests', 'app', 'helpers'), { recursive: true });
    writeFileSync(join(설정없음, 'tests', 'app', 'helpers', 'api.helper.ts'), 'export const a = 1;');
    expect(목록(설정없음, 'app')).toMatch(/tsconfig\.json 을 못 읽었다/);
  });
});
