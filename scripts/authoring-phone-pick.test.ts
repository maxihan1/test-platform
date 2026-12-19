// 폰에서 실행할 케이스 선택 검사. 표본 짝 · 함수 단위 표본 · 앱과 게임의 다시 실행 시각 (도메인/작성-기획서.md "도우미를 고치면 기존 케이스는 표본만 돈다")
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import type { 돌린판 } from './authoring-gate3.js';
import { 폰고르기, 표본고르기 } from './authoring-phone-pick.js';

describe('표본고르기: 도우미가 바뀐 기존 케이스는 바뀐 파일 · 화면마다 1개만', () => {
  const 닿는것: Record<string, string[]> = {
    'm/새.spec.ts': ['m/새.spec.ts', 'm/helpers/login.ts', 'm/pages/home.page.ts'],
    'm/A.spec.ts': ['m/A.spec.ts', 'm/helpers/login.ts', 'm/pages/home.page.ts'],
    'm/B.spec.ts': ['m/B.spec.ts', 'm/helpers/login.ts', 'm/pages/profile.page.ts'],
    'm/C.spec.ts': ['m/C.spec.ts', 'm/helpers/login.ts', 'm/pages/profile.page.ts'],
    'm/D.spec.ts': ['m/D.spec.ts', 'm/helpers/login.ts'],
    'm/E.spec.ts': ['m/E.spec.ts', 'm/helpers/login.ts'],
  };
  const 닿음 = (f: string) => 닿는것[f] ?? [f];
  const 바로 = (f: string) => (닿는것[f] ?? []).filter((p) => p !== f);

  it('이번 케이스는 다 돌고, 기존 케이스는 이번 케이스가 안 지난 짝(바뀐 파일 · 화면)마다 1개만 돌고 나머지는 뺀다', () => {
    const 바뀐 = new Set(['m/새.spec.ts', 'm/helpers/login.ts']);
    expect(표본고르기(Object.keys(닿는것), 바뀐, 닿음, 바로)).toEqual({ 표본: ['m/B.spec.ts', 'm/D.spec.ts', 'm/새.spec.ts'], 뺀: ['m/A.spec.ts', 'm/C.spec.ts', 'm/E.spec.ts'] });
  });

  it('앞서 빨갰던 기존 케이스는 짝과 상관없이 돌고, 이미 돈 기존 케이스를 표본으로 먼저 쓴다', () => {
    const 바뀐 = new Set(['m/새.spec.ts', 'm/helpers/login.ts']);
    expect(표본고르기(Object.keys(닿는것), 바뀐, 닿음, 바로, { 꼭: (f) => f === 'm/A.spec.ts', 돈것: (f) => f === 'm/C.spec.ts' || f === 'm/E.spec.ts' })).toEqual({
      표본: ['m/A.spec.ts', 'm/C.spec.ts', 'm/E.spec.ts', 'm/새.spec.ts'],
      뺀: ['m/B.spec.ts', 'm/D.spec.ts'],
    });
  });

  it('화면은 케이스가 바로 쓰는 것만 센다. 도우미 너머로 닿은 화면은 짝이 아니다', () => {
    const 바뀐 = new Set(['m/helpers/login.ts']);
    const 깊은 = (f: string) => [f, 'm/helpers/login.ts', 'm/pages/login.page.ts', 'm/pages/home.page.ts'];
    expect(표본고르기(['m/X.spec.ts', 'm/Y.spec.ts'], 바뀐, 깊은, () => ['m/helpers/login.ts'])).toEqual({ 표본: ['m/X.spec.ts'], 뺀: ['m/Y.spec.ts'] });
  });

  it('첫 작성처럼 다 바뀐 케이스면 다 돌고 뺄 것이 없다', () => {
    const 케이스들 = Object.keys(닿는것);
    expect(표본고르기(케이스들, new Set([...케이스들, 'm/helpers/login.ts']), 닿음, 바로)).toEqual({ 표본: [...케이스들].sort(), 뺀: [] });
  });

  it('닿음이 함수 단위라 바뀐 것을 안 쓰는 기존 케이스는 짝이 없어 표본에도 뺀 것에도 안 든다. 앞서 빨갰으면 그래도 돈다', () => {
    const 바뀐 = new Set(['m/helpers/login.ts']);
    const 함수닿음 = (f: string) => (f === 'm/B.spec.ts' ? [f, 'm/helpers/login.ts'] : [f]);
    expect(표본고르기(['m/A.spec.ts', 'm/B.spec.ts', 'm/C.spec.ts'], 바뀐, 함수닿음, () => [], { 꼭: (f) => f === 'm/C.spec.ts' })).toEqual({ 표본: ['m/B.spec.ts', 'm/C.spec.ts'], 뺀: [] });
  });
});

describe('폰고르기: 앱은 케이스가 쓰는 함수를 마지막으로 수정한 때, 게임은 가져다 쓰는 파일을 마지막으로 수정한 때', () => {
  let 폴더들: string[] = [];
  afterEach(() => {
    for (const d of 폴더들) rmSync(d, { recursive: true, force: true });
    폴더들 = [];
  });
  const 쓰기 = (트리: string, 경로: string, 글: string, 때: Date) => {
    const 길 = join(트리, 'tests', 경로);
    mkdirSync(dirname(길), { recursive: true });
    writeFileSync(길, 글);
    utimesSync(길, 때, 때);
  };
  const 도우미 = (로그아웃: string) =>
    `type 앱 = { click(이름: string): Promise<void> };\nexport async function 로그인(app: 앱) { await app.click('로그인'); }\nexport async function 로그아웃(app: 앱) { await app.click('${로그아웃}'); }\n`;
  const 케이스 = `import { 로그인 } from './helpers/login.js';\ndefineCase({ tcId: 'M-FN-001', platforms: ['android'] }, async ({ app }) => { await 로그인(app); });\n`;

  it('기준 글이 없어 표본은 파일 단위로 고르고, 쓰지 않는 함수를 수정하면 앱은 시각이 그대로고 게임은 늦어진다', () => {
    const 쓴때 = new Date('2030-01-01T00:00:00.000Z');
    const 고친때 = new Date('2030-01-03T00:00:00.000Z');
    for (const 게임 of [false, true]) {
      const 트리 = mkdtempSync(join(tmpdir(), 'phone-pick-'));
      const 결과폴더 = mkdtempSync(join(tmpdir(), 'phone-pick-out-'));
      폴더들.push(트리, 결과폴더);
      쓰기(트리, 'm/M-FN-001.spec.ts', 케이스, 쓴때);
      쓰기(트리, 'm/helpers/login.ts', 도우미('로그아웃'), 쓴때);
      const 고르기 = () => 폰고르기(트리, 'm', ['tests/m/helpers/login.ts'], new Map(), 결과폴더, 게임);
      expect(고르기()).toEqual({ 대상: { 'm/M-FN-001.spec.ts': 쓴때.getTime() }, 뺀기존: [], 초록유지: [], 옛: { 'm/M-FN-001.spec.ts': [] } });
      쓰기(트리, 'm/helpers/login.ts', 도우미('나가기'), 고친때);
      expect(고르기().대상).toEqual({ 'm/M-FN-001.spec.ts': (게임 ? 고친때 : 쓴때).getTime() });
    }
  });

  const 날 = (일: string) => new Date(`2030-01-${일}T00:00:00.000Z`);
  const 들어가기 = 도우미('로그아웃').replace("click('로그인')", "click('들어가기')");
  const 판 = (시작: Date, 상태: string): 돌린판 => ({ 기록: 'gate3-app-1.json', 시작: 시작.getTime(), 느림: false, 끝: false, 상태들: [상태], 시간들: [1000], 오류: 상태 === 'unexpected' ? '검증 실패: 맞다' : null });
  const 판짜기 = () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'phone-pick-'));
    const 결과폴더 = mkdtempSync(join(tmpdir(), 'phone-pick-out-'));
    폴더들.push(트리, 결과폴더);
    return { 트리, 결과폴더 };
  };

  it('도우미를 이전 내용으로 복원하면 케이스가 닿는 파일 · 함수가 모두 지금 내용과 같던 구간을 옛으로 준다. 그 사이 케이스 파일도 수정했으면 그 구간이 없다', () => {
    for (const [게임, 케이스도] of [[false, false], [true, false], [false, true], [true, true]] as const) {
      const { 트리, 결과폴더 } = 판짜기();
      const 고르기 = () => 폰고르기(트리, 'm', ['tests/m/helpers/login.ts'], new Map(), 결과폴더, 게임);
      쓰기(트리, 'm/M-FN-001.spec.ts', 케이스, 날('01'));
      쓰기(트리, 'm/helpers/login.ts', 도우미('로그아웃'), 날('01'));
      expect(고르기().옛).toEqual({ 'm/M-FN-001.spec.ts': [] });
      쓰기(트리, 'm/helpers/login.ts', 들어가기, 날('03'));
      if (케이스도) 쓰기(트리, 'm/M-FN-001.spec.ts', `${케이스}export const 표시 = 1;\n`, 날('03'));
      expect(고르기().옛).toEqual({ 'm/M-FN-001.spec.ts': [] });
      쓰기(트리, 'm/helpers/login.ts', 도우미('로그아웃'), 날('05'));
      expect(고르기()).toMatchObject({ 대상: { 'm/M-FN-001.spec.ts': 날('05').getTime() }, 옛: { 'm/M-FN-001.spec.ts': 케이스도 ? [] : [[날('01').getTime(), 날('03').getTime()]] } });
    }
  });

  it('앱에서 복원한 내용일 때 Fail 이던 케이스는 쓰지 않는 함수를 수정해도 지금처럼 가져다 쓰는 파일을 수정한 때로 다시 실행한다', () => {
    const { 트리, 결과폴더 } = 판짜기();
    const 판들 = new Map([['m/M-FN-001.spec.ts', [판(날('02'), 'unexpected')]]]);
    const 고르기 = () => 폰고르기(트리, 'm', ['tests/m/helpers/login.ts'], 판들, 결과폴더, false);
    쓰기(트리, 'm/M-FN-001.spec.ts', 케이스, 날('01'));
    쓰기(트리, 'm/helpers/login.ts', 도우미('로그아웃'), 날('01'));
    고르기();
    쓰기(트리, 'm/helpers/login.ts', 들어가기, 날('03'));
    고르기();
    쓰기(트리, 'm/helpers/login.ts', 도우미('로그아웃'), 날('05'));
    expect(고르기()).toMatchObject({ 대상: { 'm/M-FN-001.spec.ts': 날('05').getTime() }, 옛: { 'm/M-FN-001.spec.ts': [[날('01').getTime(), 날('03').getTime()]] } });
    쓰기(트리, 'm/helpers/login.ts', 도우미('나가기'), 날('06'));
    expect(고르기()).toMatchObject({ 대상: { 'm/M-FN-001.spec.ts': 날('06').getTime() }, 옛: { 'm/M-FN-001.spec.ts': [] } });
  });

  it('기존 케이스 표본도 복원한 내용일 때 기록으로 선택한다. 그 내용으로 실행한 케이스를 이미 실행한 표본으로 먼저 쓰고, 다른 내용일 때 Fail 로는 꼭 실행하지 않는다', () => {
    const { 트리, 결과폴더 } = 판짜기();
    const 판들 = new Map([['m/M-FN-002.spec.ts', [{ ...판(날('02'), 'expected'), 기록: 'gate3-game-1.json' }]]]);
    const 고르기 = (...더: string[]) => 폰고르기(트리, 'm', ['tests/m/helpers/login.ts', ...더], 판들, 결과폴더, true);
    for (const t of ['M-FN-001', 'M-FN-002']) 쓰기(트리, `m/${t}.spec.ts`, 케이스.replace('M-FN-001', t), 날('01'));
    쓰기(트리, 'm/helpers/login.ts', 도우미('로그아웃'), 날('01'));
    고르기();
    쓰기(트리, 'm/helpers/login.ts', 도우미('나가기'), 날('03'));
    고르기();
    쓰기(트리, 'm/helpers/login.ts', 도우미('로그아웃'), 날('05'));
    const 복원뒤 = 고르기();
    expect(복원뒤.대상).toEqual({ 'm/M-FN-002.spec.ts': 날('05').getTime() });
    expect(복원뒤.뺀기존).toEqual(['m/M-FN-001.spec.ts']);
    판들.get('m/M-FN-002.spec.ts')!.push({ ...판(날('04'), 'unexpected'), 기록: 'gate3-game-2.json' });
    쓰기(트리, 'm/M-FN-003.spec.ts', 케이스.replace('M-FN-001', 'M-FN-003'), 날('06'));
    const 새케이스 = 고르기('tests/m/M-FN-003.spec.ts');
    expect(새케이스.대상).toEqual({ 'm/M-FN-003.spec.ts': 날('06').getTime() });
    expect(새케이스.뺀기존).toEqual(['m/M-FN-001.spec.ts', 'm/M-FN-002.spec.ts']);
  });

  it('게임에서 Pass 한 케이스 파일을 다른 내용으로 수정했다가 복원하면, 그 사이 도우미를 수정했어도 그 Pass 를 쓰는 초록유지다', () => {
    const { 트리, 결과폴더 } = 판짜기();
    const 판들 = new Map([['m/M-FN-001.spec.ts', [{ ...판(날('02'), 'expected'), 기록: 'gate3-game-1.json' }]]]);
    const 고르기 = () => 폰고르기(트리, 'm', ['tests/m/M-FN-001.spec.ts', 'tests/m/helpers/login.ts'], 판들, 결과폴더, true);
    쓰기(트리, 'm/M-FN-001.spec.ts', 케이스, 날('01'));
    쓰기(트리, 'm/helpers/login.ts', 도우미('로그아웃'), 날('01'));
    고르기();
    쓰기(트리, 'm/helpers/login.ts', 도우미('나가기'), 날('03'));
    expect(고르기()).toMatchObject({ 대상: { 'm/M-FN-001.spec.ts': 날('01').getTime() }, 초록유지: ['m/M-FN-001.spec.ts'] });
    쓰기(트리, 'm/M-FN-001.spec.ts', `${케이스}export const 표시 = 1;\n`, 날('04'));
    expect(고르기()).toMatchObject({ 대상: { 'm/M-FN-001.spec.ts': 날('04').getTime() }, 초록유지: [] });
    쓰기(트리, 'm/M-FN-001.spec.ts', 케이스, 날('06'));
    expect(고르기()).toEqual({ 대상: { 'm/M-FN-001.spec.ts': 날('06').getTime() }, 뺀기존: [], 초록유지: ['m/M-FN-001.spec.ts'], 옛: { 'm/M-FN-001.spec.ts': [[날('01').getTime(), 날('04').getTime()]] } });
  });
});
