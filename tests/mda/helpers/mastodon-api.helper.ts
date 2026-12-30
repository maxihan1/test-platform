import { 사용자명, 서버 } from './app.helper.js';
import { 토큰받기 } from './login-inject.helper.js';

export type 계정 = { 아이디: string; 암호: string };

type 방법 = 'GET' | 'POST' | 'PUT' | 'DELETE';
type 글 = { id: string; content?: string; application?: { name?: string } | null };
type 사람 = { id: string };


export function 계정꺼내기(아이디: string | undefined, 암호: string | undefined): 계정 {
  if (!아이디 || !암호) throw new Error('계정 칸이 비었다 — 등록된 계정 값이 안 들어왔다');
  return { 아이디, 암호 };
}

function JSON풀기(받은글: string): unknown {
  if (받은글 === '') return null;
  try {
    return JSON.parse(받은글) as unknown;
  } catch (err) {
    if (err instanceof SyntaxError) return 받은글;
    throw err;
  }
}

async function 부르기(누구: 계정, 어떻게: 방법, 경로: string, 본문?: Record<string, unknown>): Promise<{ 코드: number; 값: unknown }> {
  const { token } = await 토큰받기(누구.아이디, 누구.암호);
  const res = await fetch(new URL(경로, `https://${서버}`), {
    method: 어떻게,
    headers: { authorization: `Bearer ${token}`, ...(본문 !== undefined && { 'content-type': 'application/json' }) },
    ...(본문 !== undefined && { body: JSON.stringify(본문) }),
    signal: AbortSignal.timeout(15_000),
  });
  const 받은글 = await res.text();
  return { 코드: res.status, 값: JSON풀기(받은글) };
}

async function api<T>(누구: 계정, 어떻게: 방법, 경로: string, 본문?: Record<string, unknown>): Promise<T> {
  const { 코드, 값 } = await 부르기(누구, 어떻게, 경로, 본문);
  if (코드 < 200 || 코드 >= 300) throw new Error(`${어떻게} ${경로} 실패 — HTTP ${String(코드)} ${JSON.stringify(값).slice(0, 200)}`);
  return 값 as T;
}

async function 내번호(누구: 계정): Promise<string> {
  return (await api<사람>(누구, 'GET', '/api/v1/accounts/verify_credentials')).id;
}

export async function 서버기본공개범위(누구: 계정): Promise<string> {
  const 나 = await api<{ source?: { privacy?: string } }>(누구, 'GET', '/api/v1/accounts/verify_credentials');
  if (나.source?.privacy === undefined) throw new Error(`verify_credentials 응답에 source.privacy 가 없다 — ${JSON.stringify(나).slice(0, 200)}`);
  return 나.source.privacy;
}

export async function 서버가입연도(누구: 계정): Promise<number> {
  const 나 = await api<{ created_at?: string }>(누구, 'GET', '/api/v1/accounts/verify_credentials');
  const 연도 = 나.created_at === undefined ? Number.NaN : new Date(나.created_at).getFullYear();
  if (Number.isNaN(연도)) throw new Error(`verify_credentials 응답에 created_at 이 없다 — ${JSON.stringify(나).slice(0, 200)}`);
  return 연도;
}

export async function 서버검색포함(누구: 계정): Promise<boolean> {
  const 나 = await api<{ indexable?: boolean }>(누구, 'GET', '/api/v1/accounts/verify_credentials');
  if (typeof 나.indexable !== 'boolean') throw new Error(`verify_credentials 응답에 indexable 이 없다 — ${JSON.stringify(나).slice(0, 200)}`);
  return 나.indexable;
}

export async function 서버발견허용(누구: 계정): Promise<boolean> {
  const 나 = await api<{ discoverable?: boolean | null }>(누구, 'GET', '/api/v1/accounts/verify_credentials');
  return 나.discoverable === true;
}

export async function 서버팔로잉수(누구: 계정): Promise<number> {
  const 나 = await api<{ following_count?: number }>(누구, 'GET', '/api/v1/accounts/verify_credentials');
  if (typeof 나.following_count !== 'number') throw new Error(`verify_credentials 응답에 following_count 가 없다 — ${JSON.stringify(나).slice(0, 200)}`);
  return 나.following_count;
}

export async function 서버표시이름(누구: 계정): Promise<string> {
  const 나 = await api<{ display_name?: string }>(누구, 'GET', '/api/v1/accounts/verify_credentials');
  if (typeof 나.display_name !== 'string') throw new Error(`verify_credentials 응답에 display_name 이 없다 — ${JSON.stringify(나).slice(0, 200)}`);
  return 나.display_name;
}

export async function 서버자기소개(누구: 계정): Promise<string> {
  const 나 = await api<{ source?: { note?: string } }>(누구, 'GET', '/api/v1/accounts/verify_credentials');
  if (typeof 나.source?.note !== 'string') throw new Error(`verify_credentials 응답에 source.note 가 없다 — ${JSON.stringify(나).slice(0, 200)}`);
  return 나.source.note;
}

export async function 서버프로필항목(누구: 계정): Promise<{ name: string; value: string }[]> {
  const 나 = await api<{ source?: { fields?: { name: string; value: string }[] } }>(누구, 'GET', '/api/v1/accounts/verify_credentials');
  if (나.source?.fields === undefined) throw new Error(`verify_credentials 응답에 source.fields 가 없다 — ${JSON.stringify(나).slice(0, 200)}`);
  return 나.source.fields;
}

export async function 글올리기(
  누구: 계정,
  본문: string,
  설정: { 공개범위?: 'public' | 'unlisted' | 'private' | 'direct'; 답글대상?: string; 열람주의?: string } = {},
): Promise<string> {
  const 올림 = await api<글>(누구, 'POST', '/api/v1/statuses', {
    status: 본문,
    visibility: 설정.공개범위 ?? 'public',
    ...(설정.답글대상 !== undefined && { in_reply_to_id: 설정.답글대상 }),
    ...(설정.열람주의 !== undefined && { spoiler_text: 설정.열람주의 }),
  });
  return 올림.id;
}

export async function 홈목록에들었나(누구: 계정, 글자: string): Promise<boolean> {
  return (await api<글[]>(누구, 'GET', '/api/v1/timelines/home?limit=40')).some((g) => (g.content ?? '').includes(글자));
}

export async function 글고치기(누구: 계정, 번호: string, 본문: string, 설정: { 열람주의?: string; 투표?: string[] } = {}): Promise<void> {
  await api<글>(누구, 'PUT', `/api/v1/statuses/${번호}`, {
    status: 본문,
    spoiler_text: 설정.열람주의 ?? '',
    ...(설정.투표 !== undefined && { poll: { options: 설정.투표, expires_in: 24 * 60 * 60 } }),
  });
}

export async function 글고정하기(누구: 계정, 번호: string, 켜기 = true): Promise<void> {
  await api<글>(누구, 'POST', `/api/v1/statuses/${번호}/${켜기 ? 'pin' : 'unpin'}`);
}

export async function 내글목록(누구: 계정): Promise<글[]> {
  const 번호 = await 내번호(누구);
  return api<글[]>(누구, 'GET', `/api/v1/accounts/${번호}/statuses?limit=40`);
}

export async function 고정글수(누구: 계정): Promise<number> {
  const 번호 = await 내번호(누구);
  return (await api<글[]>(누구, 'GET', `/api/v1/accounts/${번호}/statuses?pinned=true&limit=40`)).length;
}

export async function 내글비우기(누구: 계정, 표시: string): Promise<number> {
  const 지울것 = (await 내글목록(누구)).filter((g) => (g.content ?? '').includes(표시));
  for (const g of 지울것) {
    const { 코드, 값 } = await 부르기(누구, 'DELETE', `/api/v1/statuses/${g.id}`);
    if (코드 !== 404 && (코드 < 200 || 코드 >= 300)) throw new Error(`글 ${g.id} 삭제 실패 — HTTP ${String(코드)} ${JSON.stringify(값).slice(0, 200)}`);
  }
  return 지울것.length;
}

export async function 사람번호(누구: 계정, 사용자명: string): Promise<string> {
  return (await api<사람>(누구, 'GET', `/api/v1/accounts/lookup?acct=${encodeURIComponent(사용자명)}`)).id;
}

export type 첨부 = { type?: string; description?: string | null; url?: string | null };
export type 남의글 = 글 & { url?: string | null; spoiler_text?: string; media_attachments?: 첨부[] };

export async function 사람최근글(누구: 계정, 사용자명: string): Promise<남의글[]> {
  const 번호 = await 사람번호(누구, 사용자명);
  return api<남의글[]>(누구, 'GET', `/api/v1/accounts/${번호}/statuses?limit=40`);
}

export async function 사람글찾기(누구: 계정, 사용자명: string, 글자: string): Promise<string> {
  const 번호 = await 사람번호(누구, 사용자명);
  const 찾음 = (await api<글[]>(누구, 'GET', `/api/v1/accounts/${번호}/statuses?limit=40`)).find((g) => (g.content ?? '').includes(글자));
  if (찾음 === undefined) throw new Error(`${사용자명} 의 최근 글 40건에 "${글자}" 가 든 글이 없다`);
  return 찾음.id;
}

export async function 팔로우하기(누구: 계정, 사용자명: string, 켜기 = true): Promise<void> {
  const 번호 = await 사람번호(누구, 사용자명);
  await api<unknown>(누구, 'POST', `/api/v1/accounts/${번호}/${켜기 ? 'follow' : 'unfollow'}`);
}

export async function 팔로우끊고글비우기(보는이: 계정, 쓴이: 계정, 표시: string): Promise<void> {
  await 팔로우하기(보는이, 사용자명(쓴이.아이디), false);
  const 끝 = Date.now() + 20_000;
  let 남음 = await 홈목록에들었나(보는이, 표시);
  while (남음 && Date.now() < 끝) {
    await new Promise((다음) => setTimeout(다음, 500));
    남음 = await 홈목록에들었나(보는이, 표시);
  }
  await 내글비우기(쓴이, 표시);
  if (남음) throw new Error(`팔로우를 해제했지만 20초 안에 홈 목록에서 "${표시}" 글이 안 빠졌다`);
}

export async function 차단하기(누구: 계정, 사용자명: string, 켜기 = true): Promise<void> {
  const 번호 = await 사람번호(누구, 사용자명);
  await api<unknown>(누구, 'POST', `/api/v1/accounts/${번호}/${켜기 ? 'block' : 'unblock'}`);
}

export async function 뮤트하기(누구: 계정, 사용자명: string, 켜기 = true): Promise<void> {
  const 번호 = await 사람번호(누구, 사용자명);
  await api<unknown>(누구, 'POST', `/api/v1/accounts/${번호}/${켜기 ? 'mute' : 'unmute'}`);
}

type 쌓인글 = 글 & { created_at: string; reblog?: { id: string } | null };

const 비울앱 = ['QA login inject', 'Mastodon for Android'];
const 시드여유 = 60 * 60 * 1000;

async function 내글모두(누구: 계정): Promise<쌓인글[]> {
  const 번호 = await 내번호(누구);
  const 모음: 쌓인글[] = [];
  let 앞 = '';
  for (let 페이지 = 0; 페이지 < 10; 페이지++) {
    const 받음 = await api<쌓인글[]>(누구, 'GET', `/api/v1/accounts/${번호}/statuses?limit=40${앞 ? `&max_id=${앞}` : ''}`);
    if (받음.length === 0) break;
    모음.push(...받음);
    앞 = 받음[받음.length - 1]!.id;
  }
  return 모음;
}

export async function 계정비우기(아이디: string, 암호: string): Promise<{ 지운글: number; 푼부스트: number }> {
  const 누구 = 계정꺼내기(아이디, 암호);
  const 글들 = await 내글모두(누구);
  const 시드끝 = Math.max(0, ...글들.filter((g) => !g.reblog && !g.application).map((g) => Date.parse(g.created_at))) + 시드여유;
  let 지운글 = 0;
  let 푼부스트 = 0;
  for (const g of 글들) {
    const 대상 = g.reblog
      ? Date.parse(g.created_at) > 시드끝 && { 어떻게: 'POST' as const, 경로: `/api/v1/statuses/${g.reblog.id}/unreblog` }
      : 비울앱.includes(g.application?.name ?? '') && { 어떻게: 'DELETE' as const, 경로: `/api/v1/statuses/${g.id}` };
    if (!대상) continue;
    const { 코드, 값 } = await 부르기(누구, 대상.어떻게, 대상.경로);
    if (코드 !== 404 && (코드 < 200 || 코드 >= 300)) throw new Error(`${대상.어떻게} ${대상.경로} 실패 — HTTP ${String(코드)} ${JSON.stringify(값).slice(0, 200)}`);
    if (g.reblog) 푼부스트 += 1;
    else 지운글 += 1;
  }
  return { 지운글, 푼부스트 };
}

export async function 글반응하기(누구: 계정, 글번호: string, 반응: '좋아요' | '부스트' | '북마크', 켜기 = true): Promise<void> {
  const 길 = { 좋아요: ['favourite', 'unfavourite'], 부스트: ['reblog', 'unreblog'], 북마크: ['bookmark', 'unbookmark'] }[반응];
  await api<unknown>(누구, 'POST', `/api/v1/statuses/${글번호}/${켜기 ? 길[0] : 길[1]}`);
}
