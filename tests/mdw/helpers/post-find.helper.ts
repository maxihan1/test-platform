import type { Page } from '@playwright/test';

import { API, 계정번호, 내번호 } from './api.helper.js';
import type { 글정보 } from './post-data.helper.js';

export interface 미디어글 {
  id: string;
  url: string;
}

export async function 계정글고르기(page: Page, 사용자명: string, 조건: (글: 글정보) => boolean): Promise<글정보 | null> {
  const 번호 = await 계정번호(page, 사용자명);
  const 글들 = (await API(page, 'GET', `/api/v1/accounts/${번호}/statuses?limit=40`)) as 글정보[];
  return 글들.find(조건) ?? null;
}

export async function 계정글원본(page: Page, 사용자명: string, 조건: (글: Record<string, unknown>) => boolean): Promise<Record<string, unknown>> {
  const 번호 = await 계정번호(page, 사용자명);
  const 글들 = (await API(page, 'GET', `/api/v1/accounts/${번호}/statuses?limit=40`)) as Record<string, unknown>[];
  const 찾은 = 글들.find(조건);
  if (!찾은) throw new Error(`${사용자명} 의 글 가운데 조건에 맞는 글이 없다`);
  return 찾은;
}

export async function 공개글주소(page: Page, 사용자명: string, 글자: string): Promise<string> {
  const 계정 = await page.request.get(`/api/v1/accounts/lookup?acct=${encodeURIComponent(사용자명)}`);
  if (!계정.ok()) throw new Error(`${사용자명} 계정을 찾지 못했다: ${String(계정.status())}`);
  const 번호 = ((await 계정.json()) as { id: string }).id;
  const 목록 = await page.request.get(`/api/v1/accounts/${번호}/statuses?limit=40`);
  if (!목록.ok()) throw new Error(`${사용자명} 글 목록을 못 읽었다: ${String(목록.status())}`);
  const 찾은 = ((await 목록.json()) as { url: string; content: string }[]).find((g) => g.content.includes(글자));
  if (!찾은) throw new Error(`${사용자명} 의 글 가운데 "${글자}" 가 든 글이 없다`);
  return 찾은.url;
}

export async function 미디어글찾기(page: Page, 사용자명: string, 민감: boolean): Promise<미디어글> {
  const 번호 = await 계정번호(page, 사용자명);
  const 글들 = (await API(page, 'GET', `/api/v1/accounts/${번호}/statuses?limit=40&only_media=true`)) as { id: string; url: string; sensitive: boolean; media_attachments: unknown[] }[];
  const 찾은 = 글들.find((글) => 글.media_attachments.length > 0 && 글.sensitive === 민감);
  if (!찾은) throw new Error(`${사용자명} 의 ${민감 ? '민감한' : '민감하지 않은'} 미디어 글을 못 찾았다`);
  return { id: 찾은.id, url: 찾은.url };
}

export async function 내용경고글찾기(page: Page, 사용자명: string): Promise<미디어글> {
  const 번호 = await 계정번호(page, 사용자명);
  const 글들 = (await API(page, 'GET', `/api/v1/accounts/${번호}/statuses?limit=40`)) as { id: string; url: string; spoiler_text: string; media_attachments: unknown[] }[];
  const 찾은 = 글들.find((글) => 글.spoiler_text !== '' && 글.media_attachments.length === 0);
  if (!찾은) throw new Error(`${사용자명} 의 내용 경고 글을 못 찾았다`);
  return { id: 찾은.id, url: 찾은.url };
}

export async function 영어글찾기(page: Page, 사용자명: string): Promise<{ id: string; url: string; 내용: string }> {
  const 번호 = await 계정번호(page, 사용자명);
  const 글들 = (await API(page, 'GET', `/api/v1/accounts/${번호}/statuses?limit=40&exclude_replies=true&exclude_reblogs=true`)) as { id: string; url: string; language: string | null; content: string; visibility: string }[];
  const 찾은 = 글들.find((글) => 글.language === 'en' && 글.visibility === 'public');
  if (!찾은) throw new Error(`${사용자명} 의 공개 영어 글을 못 찾았다`);
  return { id: 찾은.id, url: 찾은.url, 내용: 찾은.content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() };
}

export async function 글타래가운데글(page: Page, 사용자명: string): Promise<{ 가운데: string; 위: string; 아래: string } | null> {
  const 번호 = await 계정번호(page, 사용자명);
  const 글들 = (await API(page, 'GET', `/api/v1/accounts/${번호}/statuses?limit=40`)) as { id: string; url: string; in_reply_to_id: string | null; in_reply_to_account_id: string | null; content: string }[];
  const 글자 = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 20);
  for (const 글 of 글들) {
    if (글.in_reply_to_id === null || 글.in_reply_to_account_id !== 번호) continue;
    const 아래 = 글들.find((g) => g.in_reply_to_id === 글.id);
    const 위 = 글들.find((g) => g.id === 글.in_reply_to_id);
    if (아래 && 위) return { 가운데: 글.url, 위: 글자(위.content), 아래: 글자(아래.content) };
  }
  return null;
}

export async function 진행중투표찾기(page: Page, 사용자명: string): Promise<string | null> {
  const 번호 = await 계정번호(page, 사용자명);
  const 글들 = (await API(page, 'GET', `/api/v1/accounts/${번호}/statuses?limit=40`)) as { poll: { id: string; expired: boolean; multiple: boolean } | null }[];
  return 글들.find((g) => g.poll && !g.poll.expired && !g.poll.multiple)?.poll?.id ?? null;
}

export async function 마감투표찾기(page: Page, 사용자명: string, 글자: string): Promise<string | null> {
  const 번호 = await 계정번호(page, 사용자명);
  const 글들 = (await API(page, 'GET', `/api/v1/accounts/${번호}/statuses?limit=40`)) as { content: string; poll: { id: string; expired: boolean } | null }[];
  return 글들.find((g) => g.poll && g.content.includes(글자))?.poll?.id ?? null;
}

export async function 글생길때까지(page: Page, 글자: string): Promise<string[]> {
  const 내계정 = await 내번호(page);
  let 번호들: string[] = [];
  let 남은확인 = 2;
  let 횟수 = 0;
  do {
    if (횟수 > 0) await new Promise((끝) => setTimeout(끝, 1000));
    횟수 += 1;
    const 글들 = (await API(page, 'GET', `/api/v1/accounts/${내계정}/statuses?limit=40`)) as 글정보[];
    번호들 = 글들.filter((g) => g.content.includes(글자)).map((g) => g.id);
    if (번호들.length > 0) 남은확인 -= 1;
  } while (남은확인 > 0 && 횟수 < 12);
  return 번호들;
}

export async function 공개피드에나올때까지(page: Page, 글번호: string, 한도초: number): Promise<boolean> {
  const 끝시각 = Date.now() + 한도초 * 1000;
  do {
    const 응답 = await page.request.get('/api/v1/timelines/public?local=true&limit=40');
    if (응답.ok() && ((await 응답.json()) as { id: string }[]).some((글) => 글.id === 글번호)) return true;
    await new Promise((r) => setTimeout(r, 1000));
  } while (Date.now() < 끝시각);
  return false;
}

export async function 알림생겼나(page: Page, 글번호: string, 종류: string | undefined, 한도초: number): Promise<boolean> {
  let 생김 = false;
  let 횟수 = 0;
  do {
    if (횟수 > 0) await new Promise((끝) => setTimeout(끝, 1000));
    횟수 += 1;
    const 알림들 = (await API(page, 'GET', '/api/v1/notifications?limit=40')) as { type: string; status?: { id: string } | null }[];
    생김 = 알림들.some((a) => a.status?.id === 글번호 && (종류 === undefined || a.type === 종류));
  } while (!생김 && 횟수 < 한도초);
  return 생김;
}
