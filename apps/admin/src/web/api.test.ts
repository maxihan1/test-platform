// api.ts 가 서버에 무엇을 어떻게 묻는지 (SPEC §7). fetch 를 가로채 요청만 들여다본다
// 화면 조각(JSX)은 vitest include 가 apps/**/*.test.ts 라 잡히지 않는다. 여기서는 요청만 본다
//
// jsdom 을 설치하지 않았다. api.ts 가 location·sessionStorage 를 전역으로 쓰므로
// fetch 와 같은 방식으로 가짜를 끼운다 — 브라우저에서는 window 의 그것과 같은 객체다

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { api, ApiError, 나가는중이다, 돌아갈자리를꺼낸다, 돌아갈자리를적는다, 돌아갈자리를지운다, 로그인으로가는길을정한다, 세션끊김을받는다 } from './api.js';

interface 부른것 {
  url: string;
  init: RequestInit | undefined;
}

let 부름: 부른것[] = [];
let 답: { status: number; body: unknown } = { status: 200, body: {} };
let 해시 = '';
let 보관: Record<string, string> = {};

beforeEach(() => {
  부름 = [];
  답 = { status: 200, body: {} };
  해시 = '#/runs/123';
  보관 = {};

  vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
    부름.push({ url, init });
    return Promise.resolve({
      ok: 답.status >= 200 && 답.status < 300,
      status: 답.status,
      json: () => Promise.resolve(답.body),
    } as Response);
  });

  vi.stubGlobal('location', {
    get hash() {
      return 해시;
    },
    set hash(값: string) {
      해시 = 값;
    },
  });

  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => 보관[key] ?? null,
    setItem: (key: string, value: string) => {
      보관[key] = value;
    },
    removeItem: (key: string) => {
      delete 보관[key];
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('로그인 세 함수', () => {
  it('로그인은 아이디와 비밀번호를 본문에 싣는다', async () => {
    답 = { status: 200, body: { user: { username: 'kim', displayName: '김철수', role: 'member', dashboard: 'read', mustChangePassword: false, services: [] } } };
    await api.login('kim', 'hunter2');

    expect(부름[0]?.url).toBe('/api/auth/login');
    expect(부름[0]?.init?.method).toBe('POST');
    expect(JSON.parse(String(부름[0]?.init?.body))).toEqual({ username: 'kim', password: 'hunter2' });
  });

  it('나를 묻는 것은 GET 이다', async () => {
    답 = { status: 200, body: { user: { username: 'kim', displayName: '김철수', role: 'member', dashboard: 'read', mustChangePassword: false, services: [] } } };
    await api.me();
    expect(부름[0]?.url).toBe('/api/auth/me');
  });

  it('로그아웃은 POST 이고 본문이 없다', async () => {
    답 = { status: 204, body: null };
    await api.logout();
    expect(부름[0]?.url).toBe('/api/auth/logout');
    expect(부름[0]?.init?.method).toBe('POST');
  });
});

describe('돌아갈 자리 (WEB-F8-01)', () => {
  it('해시 주소만 적고, 로그인 · 가입 · 비밀번호 화면과 빈 주소는 적지 않는다', () => {
    for (const 주소 of ['#/login', '#/signup', '#/password', '#/login?x=1', '', '#', 'https://evil.example', 'javascript:alert(1)']) {
      돌아갈자리를적는다(주소);
      expect(보관['돌아갈자리']).toBeUndefined();
    }
    돌아갈자리를적는다('#/runs/fn?run=7');
    expect(보관['돌아갈자리']).toBe('#/runs/fn?run=7');
    돌아갈자리를적는다('#/loginx');
    expect(보관['돌아갈자리']).toBe('#/loginx');
  });

  it('꺼낼 때 해시 주소가 아닌 값은 받지 않고 지운다 — 저장소는 믿을 수 없다', () => {
    보관['돌아갈자리'] = 'https://evil.example/#/runs/1';
    expect(돌아갈자리를꺼낸다()).toBeNull();
    expect(보관['돌아갈자리']).toBeUndefined();
    보관['돌아갈자리'] = '#/login';
    expect(돌아갈자리를꺼낸다()).toBeNull();
    보관['돌아갈자리'] = '#/prd/MKT-REQ-001';
    expect(돌아갈자리를꺼낸다()).toBe('#/prd/MKT-REQ-001');
    expect(돌아갈자리를꺼낸다()).toBeNull();
  });

  it('지우면 다음 로그인이 이 자리를 쓰지 않는다 — 로그아웃이 부른다', () => {
    돌아갈자리를적는다('#/runs/9');
    돌아갈자리를지운다();
    expect(돌아갈자리를꺼낸다()).toBeNull();
  });

  it('세션이 끊길 때는 먼저 적힌 것이 이긴다 — 로그인 화면이 고쳐 적는 것은 덮는다 (WEB-F8-01 검토 9)', async () => {
    보관['돌아갈자리'] = '#/prd/MKT-REQ-001';
    답 = { status: 401, body: { error: 'UNAUTHENTICATED' } };
    await expect(api.run(123)).rejects.toThrow(ApiError);
    expect(보관['돌아갈자리']).toBe('#/prd/MKT-REQ-001');

    돌아갈자리를적는다('#/runs/9');
    expect(보관['돌아갈자리']).toBe('#/runs/9');
  });

  it('로그인 화면으로 가는 길을 갈아 끼울 수 있다 — 앱 뿌리가 칸을 바꿔 끼운다 (WEB-F8-01 검토 12)', async () => {
    const 이동 = vi.fn();
    로그인으로가는길을정한다(이동);
    try {
      답 = { status: 401, body: { error: 'UNAUTHENTICATED' } };
      await expect(api.run(123)).rejects.toThrow(ApiError);
      expect(이동).toHaveBeenCalledExactlyOnceWith('#/login');
      expect(해시).toBe('#/runs/123');
    } finally {
      로그인으로가는길을정한다((주소) => {
        location.hash = 주소;
      });
    }
  });

  it('저장소가 막혀도 던지지 않는다', () => {
    vi.stubGlobal('sessionStorage', {
      getItem: () => {
        throw new Error('막힘');
      },
      setItem: () => {
        throw new Error('막힘');
      },
      removeItem: () => {
        throw new Error('막힘');
      },
    });
    expect(() => 돌아갈자리를적는다('#/runs/9')).not.toThrow();
    expect(() => 돌아갈자리를지운다()).not.toThrow();
    expect(돌아갈자리를꺼낸다()).toBeNull();
  });
});

describe('세션이 끊기면 로그인 화면으로 보낸다', () => {
  it('아무 요청이나 401 을 받으면 로그인 화면으로 보내고 있던 자리를 기억한다', async () => {
    답 = { status: 401, body: { error: 'UNAUTHENTICATED' } };

    await expect(api.run(123)).rejects.toThrow(ApiError);
    expect(해시).toBe('#/login');
    expect(보관['돌아갈자리']).toBe('#/runs/123');
  });

  it('로그인 요청 자신의 401 은 가로채지 않는다. 로그인 화면에서 또 로그인 화면으로 보내면 무한이다', async () => {
    해시 = '#/login';
    답 = { status: 401, body: { error: 'INVALID_CREDENTIALS' } };

    await expect(api.login('kim', '틀린것')).rejects.toThrow(ApiError);
    expect(해시).toBe('#/login');
    // 로그인 화면은 돌아갈 자리를 남기지 않는다 — 앞 테스트가 남긴 것이 있으면 안 된다
    expect(보관['돌아갈자리']).toBeUndefined();
  });

  it('나를 묻는 것의 401 도 가로채지 않는다. 처음 열 때 한 번은 401 이 정상이다', async () => {
    답 = { status: 401, body: { error: 'UNAUTHENTICATED' } };
    await expect(api.me()).rejects.toThrow(ApiError);
    expect(해시).toBe('#/runs/123');
  });

  it('나가기의 401 도 가로채지 않는다. 이미 끊긴 세션으로 나가면 돌아갈 자리가 남는다', async () => {
    답 = { status: 401, body: { error: 'UNAUTHENTICATED' } };
    await expect(api.logout()).rejects.toThrow(ApiError);
    expect(보관['돌아갈자리']).toBeUndefined();
  });

  it('주소만 바꾸지 않고 화면에도 알린다. 알리지 않으면 로그인 화면이 끝내 안 뜬다', async () => {
    let 알림받음 = 0;
    세션끊김을받는다(() => {
      알림받음 += 1;
    });
    답 = { status: 401, body: { error: 'UNAUTHENTICATED' } };

    await expect(api.run(123)).rejects.toThrow(ApiError);
    expect(알림받음).toBe(1);
  });

  it('로그아웃 중에는 다른 요청의 401 을 가로채지 않는다 — 해시를 바꾸면 Auth_platform 로그아웃으로 떠나는 이동이 끊긴다', async () => {
    let 알림받음 = 0;
    세션끊김을받는다(() => {
      알림받음 += 1;
    });
    답 = { status: 401, body: { error: 'UNAUTHENTICATED' } };

    나가는중이다(true);
    try {
      await expect(api.run(123)).rejects.toThrow(ApiError);
    } finally {
      나가는중이다(false);
    }
    expect(해시).toBe('#/runs/123');
    expect(보관['돌아갈자리']).toBeUndefined();
    expect(알림받음).toBe(0);

    await expect(api.run(123)).rejects.toThrow(ApiError);
    expect(해시).toBe('#/login');
  });
});

describe('실행 요청 (SPEC §7 · §8.2)', () => {
  const 케이스하나 = {
    tcId: 'DEMO-003',
    platforms: ['desktop' as const],
    params: {},
    expected: {},
  };

  it('대상 서버를 싣는다. 안 실으면 서버가 400 을 낸다', async () => {
    답 = { status: 200, body: { runId: 7 } };
    await api.createRun({ env: 'qa', items: [케이스하나] });

    const 본문 = JSON.parse(String(부름[0]?.init?.body)) as Record<string, unknown>;
    expect(본문.env).toBe('qa');
    // 제목은 서버가 짓는다 (도메인/실행 §7 「자동 제목」)
    expect(본문).not.toHaveProperty('title');
  });

  it('반복 횟수와 Slack 알림도 싣는다', async () => {
    답 = { status: 200, body: { runId: 8 } };
    await api.createRun({ env: 'qa', repeat: 3, notifySlack: true, items: [케이스하나] });

    const 본문 = JSON.parse(String(부름[0]?.init?.body)) as Record<string, unknown>;
    expect(본문.repeat).toBe(3);
    expect(본문.notifySlack).toBe(true);
  });

  it('실행자는 싣지 않는다. 로그인한 세션에서 서버가 채운다 (SPEC §3.5)', async () => {
    답 = { status: 200, body: { runId: 9 } };
    await api.createRun({ env: 'qa', items: [케이스하나] });

    const 본문 = JSON.parse(String(부름[0]?.init?.body)) as Record<string, unknown>;
    expect(본문).not.toHaveProperty('triggeredBy');
  });
});

describe('실행 멈추기', () => {
  it('중단은 POST 이고 본문이 없다', async () => {
    답 = { status: 200, body: { aborted: 3 } };
    await api.abortRun(123);
    expect(부름[0]?.url).toBe('/api/runs/123/abort');
    expect(부름[0]?.init?.method).toBe('POST');
  });

  it('케이스 이력은 목록이 아니라 상세가 부른다 — 주소가 카탈로그 쪽이 아니다', async () => {
    답 = { status: 200, body: { items: [], total: 0, page: 1, pageSize: 20 } };
    await api.caseHistory('ZZD-001');

    // 상세 검사는 이 통로를 가짜로 갈아 끼우므로 주소가 틀려도 Pass 다. 주소는 여기서만 본다
    expect(부름[0]?.url).toBe('/api/cases/ZZD-001/history');
  });
});

describe('목록 두 곳은 보고 있는 애플리케이션을 서버에 보낸다', () => {
  it('케이스 목록에 service 가 실린다', async () => {
    답 = { status: 200, body: { items: [], total: 0, totalIsExact: true, sort: 'tcId', page: 1, pageSize: 50 } };
    await api.cases({ service: 'PAY', q: '장바구니', page: 2 });

    const url = String(부름[0]?.url);
    expect(url).toContain('service=PAY');
    expect(url).toContain(`q=${encodeURIComponent('장바구니')}`);
    expect(url).toContain('page=2');
  });

  it('설계 기법은 번역 글자가 아니라 kit 원문 값으로 싣는다', async () => {
    답 = { status: 200, body: { items: [], total: 0, page: 1, pageSize: 50 } };
    await api.cases({ service: 'PAY', technique: '경계값 분석' });
    await api.cases({ service: 'PAY', technique: 'none' });
    await api.cases({ service: 'PAY' });

    const 기법 = 부름.map(({ url }) => new URL(url, 'http://x').searchParams.get('technique'));
    expect(기법).toEqual(['경계값 분석', 'none', null]);
  });

  it('실행 기록 목록에도 service 가 실린다', async () => {
    답 = { status: 200, body: { items: [], total: 0, page: 1, pageSize: 50 } };
    await api.runs('PAY', 1);
    expect(String(부름[0]?.url)).toContain('service=PAY');
  });
});

describe('작성 대기줄 (SPEC §7 · 도메인/작성 §7)', () => {
  it('줄 목록에 service 가 실린다', async () => {
    답 = { status: 200, body: { items: [], total: 0, page: 1, pageSize: 50 } };
    await api.authoringRequests('PAY', 1);
    expect(String(부름[0]?.url)).toContain('service=PAY');
  });

  it('작성 요청을 넣을 때도 service 가 실린다. 어느 애플리케이션의 줄인지는 주소가 말한다', async () => {
    답 = { status: 201, body: { id: 7 } };
    await api.createAuthoringRequest('PAY', { kind: 'AUTHOR', figma: [] });
    expect(String(부름[0]?.url)).toContain('service=PAY');
    expect(부름[0]?.init?.method).toBe('POST');
  });

  it('작성 요청 본문은 피그마 주소 목록이다. 기획서 본문은 안 싣는다 — 파일로 따로 올린다', async () => {
    답 = { status: 201, body: { id: 7 } };
    await api.createAuthoringRequest('PAY', { kind: 'AUTHOR', figma: ['https://www.figma.com/design/AbC/?node-id=1-2'] });
    const 본문 = JSON.parse(String(부름[0]?.init?.body)) as Record<string, unknown>;
    expect(본문).toEqual({ kind: 'AUTHOR', figma: ['https://www.figma.com/design/AbC/?node-id=1-2'] });
    expect(본문).not.toHaveProperty('specText');
  });

  it('자료 올리기는 파일 바이트를 그대로 보내고 이름은 주소에 인코딩해 싣는다', async () => {
    답 = { status: 200, body: { id: 3 } };
    const 파일 = new File(['%PDF'], '결제 기획서.pdf');
    await api.uploadAuthoringAsset('PAY', 7, 파일);

    const url = String(부름[0]?.url);
    expect(url).toContain('/api/authoring/requests/7/assets?');
    expect(url).toContain('service=PAY');
    expect(url).toContain(`name=${encodeURIComponent('결제 기획서.pdf')}`);
    expect(부름[0]?.init?.method).toBe('POST');
    expect(new Headers(부름[0]?.init?.headers).get('content-type')).toBe('application/octet-stream');
    expect(부름[0]?.init?.body).toBe(파일);
  });

  it('줄에 세우기는 POST 이고 JSON 머리글을 안 단다. 빈 본문에 JSON 머리글이면 서버가 400 을 낸다', async () => {
    답 = { status: 200, body: { ok: true } };
    await api.submitAuthoringRequest('PAY', 7);
    expect(String(부름[0]?.url)).toContain('/api/authoring/requests/7/submit');
    expect(부름[0]?.init?.method).toBe('POST');
    expect(new Headers(부름[0]?.init?.headers).get('content-type')).toBeNull();
  });

  it('자료 내려받기 주소는 요청 번호와 자료 번호로 짓는다', () => {
    expect(api.authoringAssetUrl(7, 3)).toBe('/api/authoring/requests/7/assets/3');
  });

  it('머지는 경로가 갈린다. 같은 경로에 얹으면 등급이 본문 값에 따라 갈려야 한다', async () => {
    답 = { status: 201, body: { id: 8 } };
    await api.createAuthoringMerge('PAY', 7);
    expect(String(부름[0]?.url)).toContain('/authoring/merges');
  });

  it('케이스 고치기는 고칠 것만 담아 자기 통로로 보낸다', async () => {
    답 = { status: 201, body: { id: 9 } };
    const 답받음 = await api.createAuthoringEdit('PAY', [{ tcId: 'PAY-001', delete: true }]);
    expect(답받음).toEqual({ id: 9 });
    expect(String(부름[0]?.url)).toBe('/api/authoring/edits?service=PAY');
    expect(부름[0]?.init?.method).toBe('POST');
    expect(JSON.parse(String(부름[0]?.init?.body))).toEqual({ edits: [{ tcId: 'PAY-001', delete: true }] });
  });

  it('한 건 상세는 번호로 부른다', async () => {
    답 = { status: 200, body: { id: 7 } };
    await api.authoringRequest('PAY', 7);
    expect(String(부름[0]?.url)).toContain('/authoring/requests/7');
  });
});

describe('애플리케이션 설정의 피그마 토큰 (도메인/인증 §8.8)', () => {
  it('애플리케이션을 만들 때 피그마 토큰을 싣는다', async () => {
    답 = { status: 201, body: { id: 1 } };
    await api.createService({
      projectId: 1,
      prefix: 'PAY',
      name: '결제',
      color: '#2F6F8F',
      testsRepo: 'r',
      testsDir: 'd',
      envs: [],
      figmaToken: 'figd_abc',
    });
    const 본문 = JSON.parse(String(부름[0]?.init?.body)) as Record<string, unknown>;
    expect(본문.figmaToken).toBe('figd_abc');
  });

  it('애플리케이션을 고칠 때도 피그마 토큰을 싣는다', async () => {
    답 = { status: 200, body: { ok: true } };
    await api.updateService(1, { figmaToken: 'figd_new' });
    const 본문 = JSON.parse(String(부름[0]?.init?.body)) as Record<string, unknown>;
    expect(본문.figmaToken).toBe('figd_new');
  });
});

describe('앱 대시보드 (도메인/리포팅 §7 · §8.12)', () => {
  it('시간대를 이름표 그대로 싣는다. 슬래시가 주소를 깨지 않게 인코딩한다', async () => {
    답 = { status: 200, body: {} };
    await api.dashboard('Asia/Seoul');
    expect(부름[0]?.url).toBe('/api/dashboard?tz=Asia%2FSeoul');
    expect(부름[0]?.init?.method ?? 'GET').toBe('GET');
  });

  it('실행 중 줄만 새로 받을 때는 only=running 을 붙인다', async () => {
    답 = { status: 200, body: { running: [] } };
    await api.dashboard('Asia/Seoul', 'running');
    expect(부름[0]?.url).toBe('/api/dashboard?tz=Asia%2FSeoul&only=running');
  });

  it('애플리케이션 번호와 기간을 고르면 service · days 를 붙이고, 안 고르면 안 붙인다', async () => {
    답 = { status: 200, body: {} };
    await api.dashboard('Asia/Seoul', undefined, { service: 3, days: 7 });
    expect(부름[0]?.url).toBe('/api/dashboard?tz=Asia%2FSeoul&service=3&days=7');
    await api.dashboard('Asia/Seoul', 'running', { service: 3 });
    expect(부름[1]?.url).toBe('/api/dashboard?tz=Asia%2FSeoul&only=running&service=3');
    await api.dashboard('Asia/Seoul', undefined, { project: 10 });
    expect(부름[2]?.url).toBe('/api/dashboard?tz=Asia%2FSeoul&project=10');
  });
});
