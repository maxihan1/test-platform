// 작성 모니터링 집계 검사 — 요구사항 진척(맡은 번호 · 전체 셈 · 60초 캐시)과 실행 확인 회차(지금 회차 · 케이스별 마지막 판정 · RESULT 줄) (도메인/작성 §7 「작성 모니터링」)
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 실행집계기, 요구집계기 } from './authoring-monitor-count.js';
import { 빨강줄적기 } from './authoring-proc-rerun.js';

const 폴더들: string[] = [];
const 새폴더 = () => {
  const f = mkdtempSync(join(tmpdir(), 'mon-count-'));
  폴더들.push(f);
  return f;
};
afterEach(() => {
  for (const f of 폴더들.splice(0)) rmSync(f, { recursive: true, force: true });
});

const 표 = (요구줄: string[], 제외줄: string[]) =>
  ['## 요구사항', '', '| 요구 | 축 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |', '|---|---|---|---|---|---|---|---|', ...요구줄, '', '## 제외', '', '| 요구 | 종류 | 사유 |', '|---|---|---|', ...제외줄, ''].join('\n');
const 줄 = (출처: string, tcId: string) => `| 1 | 정상 | 전 | 조 | 결 | ${출처} | ${tcId} | 2026-12-01 |`;
const 케이스 = (tcId: string) => `export const spec = defineCase({ tcId: '${tcId}', name: 'n' });\ntest(spec, async () => {});\n`;
const 원장 = {
  항목: ['REQ-A-1', 'REQ-A-2', 'REQ-A-3', 'REQ-A-4', 'REQ-A-5'].map((번호) => ({ 번호, 자료: 'a', 지문: '0000000000000000' })),
  가족: { 'REQ-A': 5 },
  모드: { a: '번호' as const },
  경고: [],
  빠진자료: [],
  형태: { a: '.md/그대로' },
};
const 기준 = { 사람이뺌: new Set<string>(), 다음요청: new Set<string>() };

function 트리만들기(표글: string | null, 케이스들: string[]) {
  const 트리 = 새폴더();
  mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
  mkdirSync(join(트리, 'tests', 'x'), { recursive: true });
  if (표글 !== null) writeFileSync(join(트리, 'docs', 'cases', 'X.md'), 표글);
  for (const id of 케이스들) writeFileSync(join(트리, 'tests', 'x', `${id}.spec.ts`), 케이스(id));
  return 트리;
}

describe('요구집계기', () => {
  it('맡은 번호가 없으면 원장 전체가 대상 · 케이스 파일이 있는 요구 줄과 제외가 done · 케이스 파일 없는 줄은 안 센다', () => {
    const 트리 = 트리만들기(표([줄('REQ-A-1', 'X-001'), 줄('REQ-A-2', 'X-002')], ['| REQ-A-3 | 요구 아님 | 머리말 |']), ['X-001']);
    const 세기 = 요구집계기({ 트리, 서비스: 'X', 폴더: 'x', 원장, 기준 });
    expect(세기()).toEqual({ target: 5, done: 2, total: 5, covered: 1, excluded: 1 });
  });

  it('맡은 번호가 있으면 target · done 은 그 번호만, total · covered · excluded 는 전체 기준', () => {
    const 트리 = 트리만들기(표([줄('REQ-A-1', 'X-001'), 줄('REQ-A-4', 'X-004')], ['| REQ-A-3 | 요구 아님 | 머리말 |']), ['X-001', 'X-004']);
    const 세기 = 요구집계기({ 트리, 서비스: 'X', 폴더: 'x', 원장, 기준, 맡은: ['REQ-A-4', 'REQ-A-5'] });
    expect(세기()).toEqual({ target: 2, done: 1, total: 5, covered: 2, excluded: 1 });
  });

  it('표가 아직 없으면 done · covered 0 · 원장이 없으면 안 싣는다', () => {
    const 트리 = 트리만들기(null, []);
    expect(요구집계기({ 트리, 서비스: 'X', 폴더: 'x', 원장, 기준 })()).toEqual({ target: 5, done: 0, total: 5, covered: 0, excluded: 0 });
    expect(요구집계기({ 트리, 서비스: 'X', 폴더: 'x', 원장: { 없음: '자료 없음' }, 기준 })()).toBeUndefined();
  });

  it('60초 안에는 앞 값을 그대로 · 지나면 다시 센다', () => {
    const 트리 = 트리만들기(표([줄('REQ-A-1', 'X-001')], []), ['X-001']);
    let t = 0;
    const 세기 = 요구집계기({ 트리, 서비스: 'X', 폴더: 'x', 원장, 기준, 지금: () => t });
    expect(세기()?.done).toBe(1);
    writeFileSync(join(트리, 'docs', 'cases', 'X.md'), 표([줄('REQ-A-1', 'X-001'), 줄('REQ-A-2', 'X-002')], []));
    writeFileSync(join(트리, 'tests', 'x', 'X-002.spec.ts'), 케이스('X-002'));
    t = 59_000;
    expect(세기()?.done).toBe(1);
    t = 60_000;
    expect(세기()?.done).toBe(2);
  });
});

const 기록글 = (파일들: Record<string, string[]>, 시작 = '2026-12-01T09:00:00.000Z') =>
  JSON.stringify({
    config: { workers: 1 },
    stats: { startTime: 시작 },
    suites: Object.entries(파일들).map(([file, 상태들]) => ({
      file,
      specs: [{ tests: 상태들.map((status) => ({ projectName: 'desktop', status, results: [{ duration: 5 }] })) }],
    })),
  });

describe('실행집계기', () => {
  const 쓰기 = (임시: string, 이름: string, 글: string, 초: number) => {
    writeFileSync(join(임시, 이름), 글);
    utimesSync(join(임시, 이름), 초, 초);
  };

  it('회차는 부른 수 · 가장 늦게 고친 기록의 부름 기록만 케이스별 마지막 판정으로 센다 · 보조 한 판은 안 센다', () => {
    const 임시 = 새폴더();
    쓰기(임시, 'gate3-final-1.json', 기록글({ 'x/A.spec.ts': ['unexpected'], 'x/B.spec.ts': ['unexpected'] }), 1_000);
    쓰기(임시, 'gate3-final-2.json', 기록글({ 'x/A.spec.ts': ['expected'], 'x/B.spec.ts': ['unexpected'] }), 2_000);
    쓰기(임시, 'gate3-final-2-mobile.json', 기록글({ 'x/C.spec.ts': ['expected', 'expected'] }), 2_001);
    쓰기(임시, 'gate3-part-a-1.json', 기록글({ 'x/D.spec.ts': ['unexpected'] }), 3_000);
    쓰기(임시, 'gate3-final-2.log', '로그', 4_000);
    expect(실행집계기(임시, { 결과: () => undefined, 한가함: () => true })()).toEqual({ round: 2, pass: 2, fail: 1, total: 3 });
  });

  it('폰 기록은 차례 · 폰 꼬리를 떼고 같은 회차로 · 최종 확인도 한 번 부른 것으로 센다', () => {
    const 임시 = 새폴더();
    쓰기(임시, 'gate3-final-3.json', 기록글({ 'x/A.spec.ts': ['expected'] }), 1_000);
    쓰기(임시, 'gate3-game-2~폰~1.json', 기록글({ 'x/A.spec.ts': ['unexpected'] }), 2_000);
    쓰기(임시, 'gate3-game-2_1~폰~2.json', 기록글({ 'x/B.spec.ts': ['expected'] }), 2_100);
    expect(실행집계기(임시, { 결과: () => undefined, 한가함: () => true })()).toEqual({ round: 2, pass: 1, fail: 1, total: 2 });
    쓰기(임시, 'gate3-game-끝-1~폰~1.json', 기록글({ 'x/A.spec.ts': ['expected'] }), 3_000);
    expect(실행집계기(임시, { 결과: () => undefined, 한가함: () => true })()).toEqual({ round: 3, pass: 1, fail: 0, total: 1 });
  });

  it('한 번 부른 게임 돌려 보기가 한 디바이스에 묶음 여럿 · 혼자 다시 돌기로 기록을 여럿 남겨도 한 회차이고 그 기록을 다 센다', () => {
    const 임시 = 새폴더();
    쓰기(임시, 'gate3-game-1~폰A~1.json', 기록글({ 'g/TP-001.spec.ts': ['expected'], 'g/TP-002.spec.ts': ['unexpected'], 'g/TP-003.spec.ts': ['unexpected'] }, '2026-12-01T09:00:00Z'), 1_000);
    쓰기(임시, 'gate3-game-1.1~폰A~1.json', 기록글({ 'g/TP-004.spec.ts': ['unexpected'], 'g/TP-005.spec.ts': ['expected'] }, '2026-12-01T09:10:00Z'), 2_000);
    쓰기(임시, 'gate3-game-1.2~폰A~1.json', 기록글({ 'g/TP-002.spec.ts': ['expected'] }, '2026-12-01T09:20:00Z'), 3_000);
    쓰기(임시, 'gate3-game-1.3_순서~폰A~1.json', 기록글({ 'g/TP-003.spec.ts': ['expected'] }, '2026-12-01T09:30:00Z'), 4_000);
    expect(실행집계기(임시, { 결과: () => undefined, 한가함: () => true })()).toEqual({ round: 1, pass: 3, fail: 2, total: 5 });
  });

  it('기록이 없으면 안 싣는다 · 처음 본 회차는 RESULT 없이 싣고, 바뀐 값은 명령이 끝난 뒤에만 싣고 RESULT 를 한 번 남긴다', () => {
    const 임시 = 새폴더();
    쓰기(임시, 'gate3-final-1.json', 기록글({ 'x/A.spec.ts': ['unexpected'] }), 1_000);
    const 결과들: string[] = [];
    let 한가 = false;
    const 세기 = 실행집계기(임시, { 결과: (글) => 결과들.push(글), 한가함: () => 한가 });
    expect(세기()).toEqual({ round: 1, pass: 0, fail: 1, total: 1 });
    쓰기(임시, 'gate3-final-2.json', 기록글({ 'x/A.spec.ts': ['expected'] }), 2_000);
    expect(세기()).toEqual({ round: 1, pass: 0, fail: 1, total: 1 });
    expect(결과들).toEqual([]);
    한가 = true;
    expect(세기()).toEqual({ round: 2, pass: 1, fail: 0, total: 1 });
    세기();
    expect(결과들).toEqual(['2회차 실행 완료 · Pass 1 · Fail 0']);
    expect(실행집계기(새폴더(), { 결과: () => undefined, 한가함: () => true })()).toBeUndefined();
  });

  it('디바이스 실행이면 RESULT 문구는 실행 명령이 찍는 반복 횟수 줄과 같다. run 값의 형태는 그대로고 기획서와 다름 표시가 바뀌면 다시 센다 (ARL D8)', () => {
    const 임시 = 새폴더();
    const 결과들: string[] = [];
    const 세기 = 실행집계기(임시, { 결과: (글) => 결과들.push(글), 한가함: () => true });
    세기();
    쓰기(임시, 'gate3-app-1~폰~1.json', 기록글({ 'g/A.spec.ts': ['unexpected'] }), 1_000);
    빨강줄적기(임시, 'gate3-app', [1, 2].map((실행) => ({ 파일: 'g/A.spec.ts', tcId: null, 수정: 1, 오류: '깨짐', 실행 })));
    expect(세기()).toEqual({ round: 1, pass: 0, fail: 1, total: 1 });
    expect(결과들).toEqual(['2회차 실행 완료 · Pass 0 · Fail 1 · 2번째 Fail 1건']);
    빨강줄적기(임시, 'gate3-app', [{ 파일: 'g/B.spec.ts', tcId: 'B', 수정: 1, 오류: '검증 실패: 금액', 실행: 2 }]);
    세기();
    expect(결과들.at(-1)).toBe('2회차 실행 완료 · Pass 0 · Fail 2 · 1번째 Fail 1건 · 2번째 Fail 1건');
    writeFileSync(join(임시, 'spec-differs.txt'), 'B\n');
    세기();
    expect(결과들.at(-1)).toBe('2회차 실행 완료 · Pass 0 · Fail 2 · 2번째 Fail 1건 · 기획서와 다름 1건');
  });

  it('웹 · API 도 RESULT 문구는 실행 명령이 찍는 반복 횟수 줄과 같다. 보조 한 판 호출도 회차에 든다 (ARL-F3-01)', () => {
    const 임시 = 새폴더();
    const 결과들: string[] = [];
    const 세기 = 실행집계기(임시, { 결과: (글) => 결과들.push(글), 한가함: () => true });
    세기();
    쓰기(임시, 'gate3-final-1.json', 기록글({ 'w/A.spec.ts': ['unexpected', 'expected', 'expected'] }), 2_000);
    빨강줄적기(임시, 'gate3-web', [1, 2].map((실행) => ({ 파일: 'w/A.spec.ts', tcId: null, 수정: 1, 오류: '요소 없음', 실행 })));
    세기();
    expect(결과들).toEqual(['2회차 실행 완료 · Pass 0 · Fail 1 · 2번째 Fail 1건']);
  });

  it('웹 · API 는 기획서와 다름 표시 케이스의 확인 문장 Fail 도 n번째 Fail 로 센다. 실행 명령의 반복 횟수 줄과 같다', () => {
    const 임시 = 새폴더();
    const 결과들: string[] = [];
    const 세기 = 실행집계기(임시, { 결과: (글) => 결과들.push(글), 한가함: () => true });
    세기();
    쓰기(임시, 'gate3-final-1.json', 기록글({ 'w/A.spec.ts': ['unexpected', 'expected', 'expected'] }), 2_000);
    writeFileSync(join(임시, 'spec-differs.txt'), 'A\n');
    빨강줄적기(임시, 'gate3-web', [1, 2].map((실행) => ({ 파일: 'w/A.spec.ts', tcId: null, 수정: 1, 오류: '검증 실패: 금액', 실행 })));
    세기();
    expect(결과들).toEqual(['2회차 실행 완료 · Pass 0 · Fail 1 · 2번째 Fail 1건']);
  });
});
