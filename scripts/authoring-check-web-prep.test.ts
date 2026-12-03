// 웹 준비 도우미 검사 — 손본 준비 도우미 가르기 · 표본 실행 Pass 근거 · 지도 · 가이드 경로 대조 · 보류 전 준비 후보 경고
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { 돌린판 } from './authoring-gate3.js';
import { 부른이름들, 손본준비도우미들, 웹준비결과, 준비도우미들, 지도밖경로, 지도줄들, 표본없는준비, 후보있는보류 } from './authoring-check-web-prep.js';

const 도우미글 = [
  "import type { Page } from '@playwright/test';",
  'export async function 글만들기(page: Page, 내용: string) {',
  "  const r = await page.request.post('/api/v1/statuses', { data: { status: 내용 } });",
  '  return (await r.json()).id as string;',
  '}',
  'export const 글지우기 = async (page: Page, id: string) => {',
  '  await page.request.delete(`/api/v1/statuses/${id}`);',
  '};',
  'export async function 로그인(page: Page) {',
  "  await page.goto('/auth/sign_in');",
  '}',
].join('\n');
const 도우미경로 = 'tests/mtw/helpers/data.helper.ts';

describe('준비도우미들 · 손본준비도우미들', () => {
  it('내보낸 함수 가운데 대상 서버 경로를 부르는 것만 준비 도우미다 — page.goto 만 하는 로그인은 아니다', () => {
    const 들 = 준비도우미들({ 경로: 도우미경로, 글: 도우미글 });
    expect(들.map((d) => [d.이름, d.줄, d.길들])).toEqual([
      ['글만들기', 2, [{ 주소: '/api/v1/statuses', 줄: 3 }]],
      ['글지우기', 6, [{ 주소: '/api/v1/statuses/${id}', 줄: 7 }]],
    ]);
  });

  it('기준 글과 같은 함수는 안 손본 것이고, 기준을 못 읽으면 다 손본 것으로 본다', () => {
    const 옛 = 도우미글.replace("{ data: { status: 내용 } }", '{ data: { status: 내용, visibility: "public" } }');
    expect(손본준비도우미들([{ 경로: 도우미경로, 글: 도우미글 }], new Map([[도우미경로, 옛]])).map((d) => d.이름)).toEqual(['글만들기']);
    expect(손본준비도우미들([{ 경로: 도우미경로, 글: 도우미글 }], new Map()).map((d) => d.이름)).toEqual(['글만들기', '글지우기']);
    expect(손본준비도우미들([{ 경로: 도우미경로, 글: 도우미글 }], null)).toHaveLength(2);
  });
});

describe('표본없는준비', () => {
  const 준비 = 준비도우미들({ 경로: 도우미경로, 글: 도우미글 });
  const 케이스들 = [
    { 경로: 'mtw/timeline.spec.ts', 글: "await 글만들기(page, '가');" },
    { 경로: 'mtw/other.spec.ts', 글: 'await 로그인(page);' },
  ];
  const 판 = (시작: number, 상태들: string[]): 돌린판 => ({ 기록: 'once-a-1.json', 시작, 느림: false, 끝: false, 상태들, 시간들: [], 오류: null });
  const 때 = new Map([['mtw/helpers/data.helper.ts', 1000]]);

  it('도우미를 손본 뒤 그 도우미를 부르는 케이스가 Pass 하면 근거다. 부르는 케이스가 없는 도우미(글지우기)는 안 본다', () => {
    expect(표본없는준비(준비, 케이스들, new Map([['mtw/timeline.spec.ts\0desktop', [판(2000, ['expected'])]]]), 때)).toEqual([]);
  });

  it('손보기 전 기록 · 빨간 기록 · 다른 케이스 기록은 근거가 아니다', () => {
    const 판들 = new Map([
      ['mtw/timeline.spec.ts\0desktop', [판(500, ['expected']), 판(2000, ['unexpected'])]],
      ['mtw/other.spec.ts\0desktop', [판(2000, ['expected'])]],
    ]);
    expect(표본없는준비(준비, 케이스들, 판들, 때)).toEqual([expect.stringMatching(/^tests\/mtw\/helpers\/data\.helper\.ts:2 준비 도우미 글만들기 — .*한번 <묶음> tests\/mtw\/timeline\.spec\.ts/)]);
  });

  it('부른이름들은 맨이름 부르기만 센다', () => {
    expect([...부른이름들('await 글만들기(page); await page.goto("/"); obj.글지우기(page);')]).toEqual(['글만들기']);
  });
});

describe('지도줄들 · 지도밖경로', () => {
  const 지도 = ['POST mastodon.test/api/v1/statuses · 케이스 MTW-1', 'GET mastodon.test/api/v1/timelines/home · 화면 홈 https://x/home', '깨진 줄'].join('\n');

  it('지도 줄에서 메서드와 경로 칸을 읽는다', () => {
    expect(지도줄들(지도)).toEqual([
      { 메서드: 'POST', 칸: ['api', 'v1', 'statuses'] },
      { 메서드: 'GET', 칸: ['api', 'v1', 'timelines', 'home'] },
    ]);
  });

  it('지도 · 가이드에 있는 경로(바뀌는 칸은 *)는 통과하고 없는 경로는 짚는다', () => {
    const 준비 = 준비도우미들({ 경로: 도우미경로, 글: 도우미글.replace('/api/v1/statuses/${id}', '/api/v1/admin/accounts/${id}') });
    const 아는 = [...지도줄들(지도).map((r) => r.칸), ['api', 'v1', 'statuses', '*']];
    expect(지도밖경로(준비.slice(0, 1), 아는)).toEqual([]);
    expect(지도밖경로(준비, 아는)).toEqual([expect.stringMatching(/^tests\/mtw\/helpers\/data\.helper\.ts:7 \/api\/v1\/admin\/accounts\/\$\{id\} — 애플리케이션 지도에도/)]);
  });
});

describe('후보있는보류', () => {
  const 표 = [
    '## 요구사항',
    '',
    '| 요구 | tcId | 출처 |',
    '|---|---|---|',
    '| FN-1 | `MTW-FN-001` | 보류 — 신고된 글이 없다 |',
    '| FN-2 | `MTW-FN-002` | 보류 — 관리자 계정 미등록 |',
    '| FN-3 | `MTW-FN-003` | FN-3 |',
    '| FN-4 | `MTW-FN-004` | 보류 — 차단한 계정이 없다 |',
  ].join('\n');

  it('지도에 만들기 · 변경 · 삭제 줄이 있으면 이번에 바뀐 보류 줄을 짚고 계정 미등록은 뺀다', () => {
    const 줄들 = 후보있는보류(표, 'POST h/api/v1/reports\nGET h/api/v1/reports', new Set(['MTW-FN-001', 'MTW-FN-002', 'MTW-FN-003']));
    expect(줄들).toEqual([expect.stringMatching(/^요구 FN-1\(MTW-FN-001\) — .*줄 1개/)]);
  });

  it('지도에 읽기 줄만 있으면 짚지 않는다', () => {
    expect(후보있는보류(표, 'GET h/api/v1/reports')).toEqual([]);
  });
});

describe('웹준비결과', () => {
  let 트리 = '';
  let 자료 = '';
  let 기록 = '';
  beforeEach(() => {
    트리 = mkdtempSync(join(tmpdir(), 'web-prep-'));
    자료 = join(트리, 'data');
    기록 = join(트리, 'gate3');
    mkdirSync(join(트리, 'tests', 'mtw', 'helpers'), { recursive: true });
    mkdirSync(자료);
    mkdirSync(기록);
    writeFileSync(join(트리, 도우미경로), 도우미글);
    writeFileSync(join(트리, 'tests', 'mtw', 'timeline.spec.ts'), "await 글만들기(page, '가');");
    writeFileSync(join(자료, 'api-map.txt'), 'POST h/api/v1/statuses\nDELETE h/api/v1/statuses/:id\n');
  });
  afterEach(() => rmSync(트리, { recursive: true, force: true }));

  const 결과 = (기준: Map<string, string> | { 까닭: string } = new Map()) => 웹준비결과(트리, [도우미경로], 'mtw', 'MTW', 자료, 기록, () => 기준);

  it('표본 실행 기록이 없으면 막고, 경로는 지도에 있어 통과한다', () => {
    const 들 = 결과();
    expect(들.find((r) => r.이름 === '웹 준비 도우미 표본 실행')).toMatchObject({ ok: false });
    expect(들.find((r) => r.이름 === '웹 준비 도우미 경로')).toMatchObject({ ok: true, 줄들: [] });
  });

  it('도우미를 손본 뒤 한번 기록에서 Pass 하면 통과한다', () => {
    const 몸 = { stats: { startTime: new Date(Date.now() + 60_000).toISOString() }, suites: [{ file: 'mtw/timeline.spec.ts', specs: [{ tests: [{ projectName: 'desktop', status: 'expected', results: [{ duration: 10, startTime: new Date().toISOString() }] }] }] }] };
    writeFileSync(join(기록, 'once-a-1.json'), JSON.stringify(몸));
    expect(결과().find((r) => r.이름 === '웹 준비 도우미 표본 실행')).toMatchObject({ ok: true, 줄들: [] });
  });

  it('기준 글을 못 읽으면 경고로만 내고, 바뀐 파일을 못 읽으면 건너뛴다', () => {
    expect(결과({ 까닭: '기준 없음' }).find((r) => r.이름 === '웹 준비 도우미 표본 실행')).toMatchObject({ ok: true, 경고: true });
    expect(웹준비결과(트리, { 까닭: 'x' }, 'mtw', 'MTW', 자료, 기록, () => new Map())).toEqual([expect.objectContaining({ ok: true, 경고: true })]);
  });
});
