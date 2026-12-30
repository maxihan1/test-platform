import { 서버 } from './app.helper.js';
import { 토큰받기 } from './login-inject.helper.js';
import type { 계정 } from './mastodon-api.helper.js';

type 방법 = 'GET' | 'POST' | 'PATCH' | 'DELETE';

async function 부르기(누구: 계정, 어떻게: 방법, 경로: string, 본문?: Record<string, unknown>): Promise<{ 코드: number; 값: unknown }> {
  const { token } = await 토큰받기(누구.아이디, 누구.암호);
  const res = await fetch(new URL(경로, `https://${서버}`), {
    method: 어떻게,
    headers: { authorization: `Bearer ${token}`, ...(본문 !== undefined && { 'content-type': 'application/json' }) },
    ...(본문 !== undefined && { body: JSON.stringify(본문) }),
    signal: AbortSignal.timeout(15_000),
  });
  const 받은글 = await res.text();
  return { 코드: res.status, 값: 받은글 === '' ? null : (JSON.parse(받은글) as unknown) };
}

async function api<T>(누구: 계정, 어떻게: 방법, 경로: string, 본문?: Record<string, unknown>): Promise<T> {
  const { 코드, 값 } = await 부르기(누구, 어떻게, 경로, 본문);
  if (코드 < 200 || 코드 >= 300) throw new Error(`${어떻게} ${경로} 실패 — HTTP ${String(코드)} ${JSON.stringify(값).slice(0, 200)}`);
  return 값 as T;
}

async function 계정번호(누구: 계정, 사용자명: string): Promise<string> {
  return (await api<{ id: string }>(누구, 'GET', `/api/v1/accounts/lookup?acct=${encodeURIComponent(사용자명)}`)).id;
}

export async function 계정잠그기(누구: 계정, 켜기 = true): Promise<boolean> {
  return (await api<{ locked?: boolean }>(누구, 'PATCH', '/api/v1/accounts/update_credentials', { locked: 켜기 })).locked === true;
}


export type 읽음위치 = { 홈: string; 알림: string };

export async function 읽음위치읽기(누구: 계정): Promise<읽음위치> {
  const 값 = await api<{ home?: { last_read_id?: string }; notifications?: { last_read_id?: string } }>(
    누구,
    'GET',
    '/api/v1/markers?timeline[]=home&timeline[]=notifications',
  );
  return { 홈: 값.home?.last_read_id ?? '', 알림: 값.notifications?.last_read_id ?? '' };
}

export async function 알림읽음위치저장(누구: 계정, 번호: string): Promise<void> {
  await api<unknown>(누구, 'POST', '/api/v1/markers', { notifications: { last_read_id: 번호 } });
}

export type 알림정책 = Record<'for_not_following' | 'for_not_followers' | 'for_new_accounts' | 'for_private_mentions' | 'for_limited_accounts', string>;

export async function 알림정책읽기(누구: 계정): Promise<알림정책> {
  return api<알림정책>(누구, 'GET', '/api/v2/notifications/policy');
}

export async function 알림요청보낸이들(누구: 계정): Promise<string[]> {
  return (await api<{ account: { acct: string } }[]>(누구, 'GET', '/api/v1/notifications/requests?limit=80')).map((하나) => 하나.account.acct);
}

export async function 알림정책바꾸기(누구: 계정, 값: Partial<알림정책>): Promise<알림정책> {
  return api<알림정책>(누구, 'PATCH', '/api/v2/notifications/policy', 값);
}

export async function 흐림필터만들기(누구: 계정, 제목: string, 낱말: string, 자리: string[] = ['home']): Promise<string> {
  const 값 = await api<{ id: string }>(누구, 'POST', '/api/v2/filters', {
    title: 제목,
    context: 자리,
    filter_action: 'blur',
    keywords_attributes: [{ keyword: 낱말, whole_word: false }],
  });
  return 값.id;
}

export async function 필터지우기(누구: 계정, 번호: string): Promise<void> {
  const { 코드, 값 } = await 부르기(누구, 'DELETE', `/api/v2/filters/${번호}`);
  if (코드 !== 404 && (코드 < 200 || 코드 >= 300)) throw new Error(`DELETE /api/v2/filters/${번호} 실패 — HTTP ${String(코드)} ${JSON.stringify(값).slice(0, 200)}`);
}

export async function 컬렉션만들기(누구: 계정, 이름: string, 사용자명들: string[]): Promise<string> {
  const 번호들 = await Promise.all(사용자명들.map((이) => 계정번호(누구, 이)));
  const 값 = await api<{ collection?: { id?: string } }>(누구, 'POST', '/api/v1/collections', {
    name: 이름,
    description: 이름,
    account_ids: 번호들,
    sensitive: false,
    discoverable: true,
  });
  const 번호 = 값.collection?.id;
  if (번호 === undefined) throw new Error(`POST /api/v1/collections 응답에 id 가 없다 — ${JSON.stringify(값).slice(0, 200)}`);
  return 번호;
}

export async function 컬렉션지우기(누구: 계정, 번호: string): Promise<void> {
  const { 코드, 값 } = await 부르기(누구, 'DELETE', `/api/v1/collections/${번호}`);
  if (코드 !== 404 && (코드 < 200 || 코드 >= 300)) throw new Error(`DELETE /api/v1/collections/${번호} 실패 — HTTP ${String(코드)} ${JSON.stringify(값).slice(0, 200)}`);
}

export async function 글신고보내기(누구: 계정, 사용자명: string, 글번호: string, 분류: 'spam' | 'other'): Promise<string> {
  return (await api<{ id: string }>(누구, 'POST', '/api/v1/reports', { account_id: await 계정번호(누구, 사용자명), status_ids: [글번호], category: 분류 })).id;
}

export async function 중재알림지우기(누구: 계정, 조치들: readonly string[]): Promise<void> {
  const 알림들 = await api<{ id: string; moderation_warning?: { action?: string } }[]>(누구, 'GET', '/api/v1/notifications?types[]=moderation_warning&limit=40');
  for (const 하나 of 알림들) if (조치들.includes(하나.moderation_warning?.action ?? '')) await api<unknown>(누구, 'POST', `/api/v1/notifications/${하나.id}/dismiss`);
}

export async function 프로필글바꾸기(누구: 계정, 값: { 표시이름?: string; 자기소개?: string }): Promise<void> {
  await api<unknown>(누구, 'PATCH', '/api/v1/accounts/update_credentials', {
    ...(값.표시이름 !== undefined && { display_name: 값.표시이름 }),
    ...(값.자기소개 !== undefined && { note: 값.자기소개 }),
  });
}

export async function 발견허용바꾸기(누구: 계정, 켜기: boolean): Promise<boolean> {
  return (await api<{ discoverable?: boolean | null }>(누구, 'PATCH', '/api/v1/accounts/update_credentials', { discoverable: 켜기 })).discoverable === true;
}

export async function 사람잠겼나(누구: 계정, 사용자명: string): Promise<boolean> {
  return (await api<{ locked?: boolean }>(누구, 'GET', `/api/v1/accounts/lookup?acct=${encodeURIComponent(사용자명)}`)).locked === true;
}
