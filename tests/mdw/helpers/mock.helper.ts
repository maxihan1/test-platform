import type { Page, Route } from '@playwright/test';

export type 요청조건 = (주소: URL, 메서드: string) => boolean;

export interface 가짜응답 {
  상태?: number;
  json?: unknown;
  본문?: string;
  머리?: Record<string, string>;
  끊기?: boolean;
}

export async function 시작상태바꾸기(page: Page, 바꿀값: Record<string, unknown>): Promise<() => Promise<void>> {
  const 처리 = async (route: Route): Promise<void> => {
    if (route.request().resourceType() !== 'document') {
      await route.fallback();
      return;
    }
    const 응답 = await route.fetch({ headers: { ...route.request().headers(), 'accept-language': 'ko' } });
    const 글 = await 응답.text();
    const 바뀐 = 글.replace(/(<script id="initial-state" type="application\/json">)([\s\S]*?)(<\/script>)/, (_전체: string, 앞: string, 상태: string, 뒤: string) => {
      const 값 = JSON.parse(상태) as { meta?: Record<string, unknown> };
      값.meta = { ...(값.meta ?? {}), ...바꿀값 };
      return `${앞}${JSON.stringify(값).replace(/</g, '\\u003c')}${뒤}`;
    });
    await route.fulfill({ response: 응답, body: 바뀐 });
  };
  await page.context().route('**/*', 처리);
  return async () => {
    await page.context().unroute('**/*', 처리);
  };
}

export async function 응답바꾸기(page: Page, 조건: 요청조건, 응답: 가짜응답): Promise<() => Promise<void>> {
  const 처리 = async (route: Route): Promise<void> => {
    const 요청 = route.request();
    if (!조건(new URL(요청.url()), 요청.method())) {
      await route.fallback();
      return;
    }
    if (응답.끊기) {
      await route.abort('failed');
      return;
    }
    if (응답.json !== undefined) {
      await route.fulfill({ status: 응답.상태 ?? 200, contentType: 'application/json', headers: 응답.머리 ?? {}, body: JSON.stringify(응답.json) });
      return;
    }
    await route.fulfill({ status: 응답.상태 ?? 200, contentType: 'text/html; charset=utf-8', headers: 응답.머리 ?? {}, body: 응답.본문 ?? '' });
  };
  await page.context().route('**/*', 처리);
  return async () => {
    await page.context().unroute('**/*', 처리);
  };
}

export async function 다른서버흉내(page: Page, 도메인: string): Promise<() => Promise<void>> {
  const 처리 = async (route: Route): Promise<void> => {
    if (new URL(route.request().url()).pathname === '/.well-known/webfinger') await route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, json: {} });
    else await route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<title>다른 서버</title>' });
  };
  await page.context().route(`https://${도메인}/**`, 처리);
  return async () => {
    await page.context().unroute(`https://${도메인}/**`, 처리);
  };
}

export async function 응답붙잡기(page: Page, 조건: 요청조건): Promise<{ 풀기: () => Promise<void> }> {
  let 놓기: () => void = () => undefined;
  const 대기 = new Promise<void>((r) => {
    놓기 = r;
  });
  const 처리 = async (route: Route): Promise<void> => {
    const 요청 = route.request();
    if (조건(new URL(요청.url()), 요청.method())) await 대기;
    await route.fallback();
  };
  await page.context().route('**/*', 처리);
  return {
    풀기: async () => {
      놓기();
      await page.context().unroute('**/*', 처리);
    },
  };
}

export async function 응답고치기<T = unknown>(page: Page, 조건: 요청조건, 고치기: (본문: T) => unknown): Promise<() => Promise<void>> {
  const 처리 = async (route: Route): Promise<void> => {
    const 요청 = route.request();
    if (!조건(new URL(요청.url()), 요청.method())) {
      await route.fallback();
      return;
    }
    const 응답 = await route.fetch();
    const 본문 = (await 응답.json()) as T;
    await route.fulfill({ response: 응답, contentType: 'application/json', body: JSON.stringify(고치기(본문)) });
  };
  await page.context().route('**/*', 처리);
  return async () => {
    await page.context().unroute('**/*', 처리);
  };
}

export async function 계정응답고치기(page: Page, 사용자명: string, 고칠값: Record<string, unknown>): Promise<() => Promise<void>> {
  const 고치기 = (a: unknown): unknown => {
    if (a === null || typeof a !== 'object') return a;
    const 값 = a as { username?: string; account?: { username?: string } };
    if (값.username === 사용자명) return { ...값, ...고칠값 };
    if (값.account?.username === 사용자명) return { ...값, account: { ...값.account, ...고칠값 } };
    return a;
  };
  const 처리 = async (route: Route): Promise<void> => {
    try {
      const 받음 = await route.fetch();
      const 값 = (await 받음.json().catch(() => undefined)) as unknown;
      if (값 === undefined) {
        await route.fulfill({ response: 받음 });
        return;
      }
      await route.fulfill({ response: 받음, json: Array.isArray(값) ? 값.map(고치기) : 고치기(값) });
    } catch {
      await route.fallback().catch(() => undefined);
    }
  };
  await page.context().route('**/api/v1/accounts/**', 처리);
  return async () => {
    await page.context().unroute('**/api/v1/accounts/**', 처리);
  };
}

export async function 알림묶음붙이기(page: Page, 묶음: Record<string, unknown>, 글?: Record<string, unknown>): Promise<() => Promise<void>> {
  return 응답고치기(
    page,
    (주소, 메서드) => 메서드 === 'GET' && 주소.pathname === '/api/v2/notifications' && !주소.searchParams.has('max_id'),
    (본문) => {
      const 원래 = 본문 as { accounts: unknown[]; statuses: unknown[]; notification_groups: unknown[] };
      const 계정 = 글?.['account'];
      return {
        accounts: 계정 ? [계정, ...원래.accounts] : 원래.accounts,
        statuses: 글 ? [글, ...원래.statuses] : 원래.statuses,
        notification_groups: [묶음, ...원래.notification_groups],
      };
    },
  );
}

export async function 알림권한모름(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(Notification, 'permission', { get: () => 'default' });
  });
}

export async function 공유기능흉내(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: async () => undefined, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
  });
}
