import type { Page } from '@playwright/test';

import { API, 글지우기, 내글지우기, 내번호, type 올린글 } from './api.helper.js';
import { 다른계정새창 } from './account-window.helper.js';
import { 그림파일, 미디어올리기 } from './media-file.helper.js';

export interface 글정보 {
  id: string;
  url: string;
  visibility: string;
  content: string;
  spoiler_text: string;
  in_reply_to_id: string | null;
  poll: { expired: boolean; multiple: boolean } | null;
  quote: { state: string } | null;
  media_attachments: unknown[];
}

export interface 다른계정글 {
  창: Page;
  글: 올린글;
}

export async function 글올리기상세(page: Page, 본문: Record<string, unknown>): Promise<올린글> {
  const 글 = (await API(page, 'POST', '/api/v1/statuses', { visibility: 'public', ...본문 })) as 올린글;
  return { id: 글.id, url: 글.url };
}

export async function 인용글올리기(page: Page, 내용: string, 인용할글: string, 공개범위 = 'public'): Promise<올린글> {
  const 글 = (await API(page, 'POST', '/api/v1/statuses', { status: 내용, visibility: 공개범위, quoted_status_id: 인용할글 })) as 올린글;
  return { id: 글.id, url: 글.url };
}

export async function 글고치기(page: Page, 글번호: string, 내용: string): Promise<void> {
  await API(page, 'PUT', `/api/v1/statuses/${글번호}`, { status: 내용 });
}

export async function 글읽기(page: Page, 글번호: string): Promise<글정보 & { application: { name: string } | null; reblogs_count: number; quotes_count?: number; edited_at: string | null; poll: { expired: boolean; multiple: boolean; options: unknown[]; expires_at: string | null } | null; created_at: string }> {
  return (await API(page, 'GET', `/api/v1/statuses/${글번호}`)) as 글정보 & { application: { name: string } | null; reblogs_count: number; quotes_count?: number; edited_at: string | null; poll: { expired: boolean; multiple: boolean; options: unknown[]; expires_at: string | null } | null; created_at: string };
}

export async function 부스트하기(page: Page, 글번호: string): Promise<void> {
  await API(page, 'POST', `/api/v1/statuses/${글번호}/reblog`);
}

export async function 부스트취소(page: Page, 글번호: string): Promise<void> {
  await API(page, 'POST', `/api/v1/statuses/${글번호}/unreblog`);
}

export async function 좋아요하기(page: Page, 글번호: string): Promise<void> {
  await API(page, 'POST', `/api/v1/statuses/${글번호}/favourite`);
}

export async function 고정하기(page: Page, 글번호: string): Promise<void> {
  await API(page, 'POST', `/api/v1/statuses/${글번호}/pin`);
}

export async function 고정글번호들(page: Page): Promise<string[]> {
  const 글들 = (await API(page, 'GET', `/api/v1/accounts/${await 내번호(page)}/statuses?pinned=true`)) as { id: string }[];
  return 글들.map((글) => 글.id);
}

export async function 다른계정글올리기(page: Page, 아이디: string | undefined, 암호: string | undefined, 머리: string, 내용: string, 설정: Record<string, unknown> = {}): Promise<다른계정글> {
  const 창 = await 다른계정새창(page, 아이디, 암호);
  await 내글지우기(창, 머리);
  const 글 = await 글올리기상세(창, { status: 내용, ...설정 });
  return { 창, 글 };
}

export async function 다른계정미디어글올리기(page: Page, 아이디: string | undefined, 암호: string | undefined, 머리: string, 내용: string): Promise<다른계정글> {
  const 창 = await 다른계정새창(page, 아이디, 암호);
  await 내글지우기(창, 머리);
  const 미디어 = await 미디어올리기(창, 그림파일());
  const 글 = await 글올리기상세(창, { status: 내용, media_ids: [미디어] });
  return { 창, 글 };
}

export async function 다른계정정리(남: 다른계정글 | undefined): Promise<void> {
  if (!남) return;
  await 글지우기(남.창, 남.글.id);
  await 남.창.context().close();
}
