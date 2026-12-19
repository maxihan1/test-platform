// API Fail 줄 밑 요청 · 응답 한 줄 검사. kit 이 남긴 단계 기록에서 Fail 한 단계의 요청과 응답을 한 줄로 만드는지 본다 (도메인/작성-에이전트 "Fail 줄 밑의 이유와 화면 글")
import { describe, expect, it } from 'vitest';

import { 요청응답말, 첫Fail } from './authoring-fail-step.js';

const 기록 = (request: unknown, response: unknown) => ({ request, response });

describe('요청응답말', () => {
  it('메서드 · 물음표 뒤까지 경로 · 인증 · 코드를 적고 4xx · 5xx 는 공백을 접은 본문 앞 120자를 붙인다', () => {
    const 검증 = 기록({ method: 'POST', url: 'https://mastodon.test/api/v2/media?x=1', headers: { Authorization: '********' }, data: {} }, { status: 422, body: '{"error":  "Validation failed:\n File is invalid"}' });
    expect(요청응답말(검증)).toBe('POST /api/v2/media?x=1 · 인증 있음 → 422 {"error": "Validation failed: File is invalid"}');
    expect(요청응답말(기록({ method: 'GET', url: '/api/v1/accounts/7' }, { status: 500, body: 'x'.repeat(200) }))).toBe(`GET /api/v1/accounts/7 · 인증 없음 → 500 ${'x'.repeat(120)}…`);
  });

  it('2xx 는 코드만 적고 본문이 비었을 때만 그것도 적는다. 2xx 본문에는 메일 주소가 들어 있다', () => {
    const 키 = { 'X-Admin-Key': '********' };
    expect(요청응답말(기록({ method: 'GET', url: '/api/v1/accounts/verify_credentials', headers: 키 }, { status: 200, body: '{"email":"qa@mastodon.test"}' }))).toBe('GET /api/v1/accounts/verify_credentials · 인증 있음 → 200');
    expect(요청응답말(기록({ method: 'GET', url: '/api/v1/timelines/home' }, { status: 200, body: ' [] ' }))).toBe('GET /api/v1/timelines/home · 인증 없음 → 200 []');
    expect(요청응답말(기록({ method: 'DELETE', url: '/api/v1/statuses/3' }, { status: 302, body: 'Moved' }))).toBe('DELETE /api/v1/statuses/3 · 인증 없음 → 302');
  });

  it('요청 · 응답 형태가 아니면 null 이다', () => {
    expect(요청응답말(undefined)).toBeNull();
    expect(요청응답말(기록({ url: '/x' }, { status: 200 }))).toBeNull();
  });
});

describe('첫Fail', () => {
  it('요청 기록이 있는 첫 Fail 단계의 요청 · 응답을 싣는다. Pass 한 단계의 요청은 싣지 않는다', () => {
    const 단계들 = [
      { status: 'PASS', assertions: [], httpTrace: 기록({ method: 'GET', url: '/api/v1/a' }, { status: 200, body: '' }) },
      { status: 'FAIL', assertions: [{ statement: '응답 코드가 200 이다', status: 'FAIL', expected: 200, actual: 403 }], httpTrace: 기록({ method: 'POST', url: '/api/v1/b' }, { status: 403, body: '{"error":"forbidden"}' }) },
    ];
    expect(첫Fail(단계들).요청).toBe('POST /api/v1/b · 인증 없음 → 403 {"error":"forbidden"}');
    expect(첫Fail([{ status: 'FAIL', assertions: [] }])).toEqual({});
  });

  it('처음 Fail 한 단계가 요청을 부르지 않았으면 뒤에 Fail 한 단계의 요청은 싣지 않는다', () => {
    const 단계들 = [
      { status: 'FAIL', assertions: [{ statement: '합계가 3 이다', status: 'FAIL', expected: 3, actual: 2 }] },
      { status: 'FAIL', assertions: [], httpTrace: 기록({ method: 'POST', url: '/api/v1/b' }, { status: 401, body: '' }) },
    ];
    expect(첫Fail(단계들).요청).toBeUndefined();
  });
});
