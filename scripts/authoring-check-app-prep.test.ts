// 앱 준비 도우미 검사 — 준비 도우미 근거(불러 본 기록 · 확인된 데이터 세팅 행)와 도우미 경로(가이드 · 앱 조작 맵)
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { 가이드밖경로, 경로칸, 근거도우미들, 근거없는준비, 아는경로들, 준비부름들 } from './authoring-check-app-prep.js';

let 자료 = '';
beforeEach(() => {
  자료 = mkdtempSync(join(tmpdir(), 'app-prep-'));
});
afterEach(() => rmSync(자료, { recursive: true, force: true }));

const 맵 = [
  '## 데이터 세팅 (SETUP) — 3줄',
  '- 다른 계정이 API 로 글 올리기 → 남의 글 있음 → app:.StatusActivity/글 상세 · 확인 · 도우미 남의글올리기(request, 글) · ⚠ 먼저 팔로우',
  '- 알림 만들기 → 알림 있음 → app:.MainActivity/알림 · 다시 확인 · 도우미 알림만들기',
  '- 신고 만들기 → 신고 있음 → app:.AdminActivity/신고 · 진행 불가 — 관리 API 없음 · 도우미 신고만들기',
  '## API (API) — 1줄',
  '- app:.MainActivity/알림 → GET /api/v1/notifications · 확인',
].join('\n');

describe('준비부름들', () => {
  it('첫 인자가 request · admin 인 맨이름 부르기만 — 속성 부르기 · 화살표 함수 · 다른 첫 인자는 아니다', () => {
    const 글 = [
      "test.case('가', async ({ request, admin, driver }) => {",
      "  await 글올리기(request, '가');",
      '  await 신고만들기(admin);',
      '  await request.get("/x");',
      '  await 화면.열기(request);',
      '  await 로그인(driver, request);',
      '  const f = async (request) => request;',
      '});',
    ].join('\n');
    expect(준비부름들(글)).toEqual([{ 이름: '글올리기', 줄: 2 }, { 이름: '신고만들기', 줄: 3 }]);
  });
});

describe('근거없는준비', () => {
  it('확인된 데이터 세팅 행 · 던지지 않은 불러 본 기록은 근거이고, 다시 확인 · 진행 불가 행과 던진 기록은 아니다', () => {
    writeFileSync(join(자료, 'app-route.txt'), 맵);
    mkdirSync(join(자료, 'app-state'));
    writeFileSync(join(자료, 'app-state', '20261204000000000-글올리기.json'), JSON.stringify({ 함수: '글올리기', 인자: [], 걸린ms: 3, 값: 200 }));
    writeFileSync(join(자료, 'app-state', '20261204000000001-팔로우.json'), JSON.stringify({ 함수: '팔로우', 인자: [], 걸린ms: 3, 오류: '404' }));
    const 근거 = 근거도우미들(자료);
    expect([...근거].sort()).toEqual(['글올리기', '남의글올리기'].sort());
    const 케이스 = { 경로: 'tests/mta/a.spec.ts', 글: ['await 남의글올리기(request, 1);', 'await 글올리기(request);', 'await 알림만들기(request);', 'await 팔로우(request);', 'await 팔로우(request);'].join('\n') };
    const 도우미 = new Set(['남의글올리기', '글올리기', '알림만들기', '팔로우']);
    expect(근거없는준비([{ 경로: 'tests/mta/b.spec.ts', 글: 'await traced(request, 1);' }], 근거, 'mta', (x) => 도우미.has(x))).toEqual([]);
    expect(근거없는준비([케이스], 근거, 'mta', (x) => 도우미.has(x))).toEqual([
      expect.stringMatching(/^tests\/mta\/a\.spec\.ts:3 알림만들기 — .*authoring-app-state\.ts mta 알림만들기/),
      expect.stringMatching(/^tests\/mta\/a\.spec\.ts:4 팔로우 — /),
    ]);
  });

  it('자료 폴더에 맵 · 기록이 없으면 근거가 없다', () => {
    expect(근거도우미들(자료).size).toBe(0);
  });
});

describe('경로칸', () => {
  it('바뀌는 칸은 * 이고 주소 앞 · 물음표 뒤는 뺀다', () => {
    expect(경로칸('/api/v1/accounts/${id}/follow?x=1')).toEqual(['api', 'v1', 'accounts', '*', 'follow']);
    expect(경로칸('https://m.example.com/api/v1/statuses/:id')).toEqual(['api', 'v1', 'statuses', '*']);
    expect(경로칸('/api/v1/statuses/{id}')).toEqual(['api', 'v1', 'statuses', '*']);
    expect(경로칸('/api/v1/statuses/109876543210')).toEqual(['api', 'v1', 'statuses', '*']);
    expect(경로칸('code')).toBeNull();
  });
});

describe('가이드밖경로', () => {
  it('가이드 요약 · 가이드 원본 첨부 · 받은 맵 API 줄 · 이번 줄 API 줄에 있는 경로는 지나고 없는 경로는 짚는다', () => {
    writeFileSync(join(자료, 'app-route.txt'), 맵);
    mkdirSync(join(자료, 'guide'));
    writeFileSync(join(자료, 'guide', 'api.txt'), '글 올리기: POST https://m.example.com/api/v1/statuses\n팔로우: POST /api/v1/accounts/:id/follow');
    writeFileSync(join(자료, 'app-route.json'), JSON.stringify({ rows: [{ kind: 'API', fromKey: 'app:.A/b', action: 'DELETE /api/v1/statuses/:n' }] }));
    const 아는 = 아는경로들(자료, '- 신고는 `POST /api/v1/reports` 로 만든다');
    const 도우미 = {
      경로: 'tests/mta/helpers/data.helper.ts',
      글: [
        "export const a = (request) => request.post('/api/v1/statuses', {});",
        'export const b = (request, id) => request.post(`/api/v1/accounts/${id}/follow`);',
        "export const c = (admin) => admin.post('/api/v1/reports');",
        'export const d = (request) => request.get("/api/v1/notifications?limit=5");',
        'export const e = (request, id) => request.delete(`/api/v1/statuses/${id}`);',
        "export const f = (admin) => admin.post('/api/v1/admin/accounts/1/action');",
        "export const g = (driver) => driver.url('/x');",
        "export const h = (req) => req.post('/api/v9/guessed');",
        'export const i = (req, base) => req.get(`${base}/api/v1/statuses`);',
      ].join('\n'),
    };
    expect(가이드밖경로([도우미], 아는)).toEqual([
      expect.stringMatching(/^tests\/mta\/helpers\/data\.helper\.ts:6 \/api\/v1\/admin\/accounts\/1\/action — /),
      expect.stringMatching(/:8 \/api\/v9\/guessed — /),
    ]);
  });

  it('가이드 글의 날짜 · 한 칸짜리 · 끝 문장 부호는 아는 경로로 안 친다', () => {
    const 아는 = 아는경로들(자료, '2026/12/04 기준. 신고는 /api/v1/reports. 그리고 and/or 도.');
    expect(아는).toEqual([['api', 'v1', 'reports']]);
    expect(가이드밖경로([{ 경로: 'h.ts', 글: "request.post('/foo/bar')" }], 아는)).toHaveLength(1);
  });
});
