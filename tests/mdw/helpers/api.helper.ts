import type { Page } from '@playwright/test';

export type 공개범위 = 'public' | 'unlisted' | 'private' | 'direct';

export interface 올린글 {
  id: string;
  url: string;
}

interface 글설정 {
  공개범위?: 공개범위;
  내용경고?: string;
  답글대상?: string;
  언어?: string;
  투표?: { 선택지: string[]; 초: number; 여럿?: boolean };
}

const 토큰기억 = new WeakMap<Page, string>();

export async function 접근토큰(page: Page): Promise<string> {
  const 있던 = 토큰기억.get(page);
  if (있던) return 있던;
  const 응답 = await page.request.get('/home');
  const 찾음 = /<script id="initial-state" type="application\/json">([\s\S]*?)<\/script>/.exec(await 응답.text());
  if (!찾음?.[1]) throw new Error('홈 화면에서 시작 상태를 못 찾았다. 로그인한 창인지 본다');
  const 토큰 = (JSON.parse(찾음[1]) as { meta?: { access_token?: string } }).meta?.access_token;
  if (!토큰) throw new Error('시작 상태에 접근 토큰이 없다. 로그인한 창인지 본다');
  토큰기억.set(page, 토큰);
  return 토큰;
}

export async function API(page: Page, 메서드: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', 경로: string, 본문?: unknown): Promise<unknown> {
  const 응답 = await page.request.fetch(경로, {
    method: 메서드,
    headers: { Authorization: `Bearer ${await 접근토큰(page)}` },
    ...(본문 === undefined ? {} : { data: 본문 }),
  });
  if (!응답.ok()) throw new Error(`${메서드} ${경로} 가 ${String(응답.status())} 로 끝났다: ${(await 응답.text()).slice(0, 200)}`);
  const 글 = await 응답.text();
  return 글 === '' ? null : (JSON.parse(글) as unknown);
}

export async function 글올리기(page: Page, 내용: string, 설정: 글설정 = {}): Promise<올린글> {
  const 본문: Record<string, unknown> = { status: 내용, visibility: 설정.공개범위 ?? 'public' };
  if (설정.내용경고 !== undefined) 본문.spoiler_text = 설정.내용경고;
  if (설정.답글대상 !== undefined) 본문.in_reply_to_id = 설정.답글대상;
  if (설정.언어 !== undefined) 본문.language = 설정.언어;
  if (설정.투표 !== undefined) 본문.poll = { options: 설정.투표.선택지, expires_in: 설정.투표.초, multiple: 설정.투표.여럿 ?? false };
  const 글 = (await API(page, 'POST', '/api/v1/statuses', 본문)) as 올린글;
  return { id: 글.id, url: 글.url };
}

export async function 글지우기(page: Page, 글번호: string): Promise<void> {
  const 응답 = await page.request.delete(`/api/v1/statuses/${글번호}`, { headers: { Authorization: `Bearer ${await 접근토큰(page)}` } });
  if (!응답.ok() && 응답.status() !== 404) throw new Error(`글 ${글번호} 를 지우지 못했다: ${String(응답.status())}`);
}

export async function 내번호(page: Page): Promise<string> {
  return ((await API(page, 'GET', '/api/v1/accounts/verify_credentials')) as { id: string }).id;
}

export async function 계정번호(page: Page, 사용자명: string): Promise<string> {
  return ((await API(page, 'GET', `/api/v1/accounts/lookup?acct=${encodeURIComponent(사용자명)}`)) as { id: string }).id;
}

export async function 계정글찾기(page: Page, 사용자명: string, 글자: string): Promise<올린글 | null> {
  const 번호 = await 계정번호(page, 사용자명);
  const 글들 = (await API(page, 'GET', `/api/v1/accounts/${번호}/statuses?limit=40`)) as { id: string; url: string; content: string }[];
  const 찾은 = 글들.find((g) => g.content.includes(글자));
  return 찾은 ? { id: 찾은.id, url: 찾은.url } : null;
}

export async function 내글지우기(page: Page, 글자: string): Promise<void> {
  const 번호 = await 내번호(page);
  const 글들 = (await API(page, 'GET', `/api/v1/accounts/${번호}/statuses?limit=40`)) as { id: string; content: string }[];
  for (const 글 of 글들.filter((g) => g.content.includes(글자))) await 글지우기(page, 글.id);
}

export function 표식(머리: string): string {
  return `${머리} ${Date.now().toString(36)}${Math.floor(Math.random() * 1000).toString(36)}`;
}
