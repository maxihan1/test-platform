import type { Page } from '@playwright/test';

import { API, 계정번호, 내번호 } from './api.helper.js';
import { API응답, type 받은응답 } from './api-response.helper.js';

export type 관계동작 = 'follow' | 'unfollow' | 'block' | 'unblock' | 'mute' | 'unmute' | 'remove_from_followers';

export async function 내사용자명(page: Page): Promise<string> {
  return ((await API(page, 'GET', '/api/v1/accounts/verify_credentials')) as { username: string }).username;
}

export async function 관계바꾸기(page: Page, 사용자명: string, 동작: 관계동작, 본문?: Record<string, unknown>): Promise<void> {
  const 번호 = await 계정번호(page, 사용자명);
  await API(page, 'POST', `/api/v1/accounts/${번호}/${동작}`, 본문 ?? {});
}

export async function 관계읽기(page: Page, 사용자명: string): Promise<{ following: boolean }> {
  const 관계 = (await API(page, 'GET', `/api/v1/accounts/relationships?id[]=${await 계정번호(page, 사용자명)}`)) as { following: boolean }[];
  if (!관계[0]) throw new Error(`@${사용자명} 과의 관계를 못 읽었다`);
  return 관계[0];
}

export async function 팔로잉번호들(page: Page): Promise<string[]> {
  const 목록 = (await API(page, 'GET', `/api/v1/accounts/${await 내번호(page)}/following?limit=80`)) as { id: string }[];
  return 목록.map((a) => a.id);
}

export async function 다시팔로우(page: Page, 번호들: string[]): Promise<void> {
  const 지금 = new Set(await 팔로잉번호들(page));
  for (const 번호 of 번호들.filter((n) => !지금.has(n))) await API(page, 'POST', `/api/v1/accounts/${번호}/follow`, {});
}

export async function 프로필값바꾸기(page: Page, 값: Record<string, unknown>): Promise<Record<string, unknown>> {
  return (await API(page, 'PATCH', '/api/v1/profile', 값)) as Record<string, unknown>;
}

export async function 프로필값읽기(page: Page): Promise<Record<string, unknown>> {
  return (await API(page, 'GET', '/api/v1/profile')) as Record<string, unknown>;
}

export async function 계정잠그기(page: Page, 잠금 = true): Promise<void> {
  await API(page, 'PATCH', '/api/v1/accounts/update_credentials', { locked: 잠금 });
}

export async function 내계정잠김(page: Page): Promise<boolean> {
  return ((await API(page, 'GET', '/api/v1/accounts/verify_credentials')) as { locked: boolean }).locked;
}

export async function 추천태그넣기(page: Page, 이름: string): Promise<받은응답> {
  return API응답(page, 'POST', '/api/v1/featured_tags', { name: 이름 });
}

export async function 개인메모쓰기(page: Page, 사용자명: string, 글: string): Promise<void> {
  const 번호 = await 계정번호(page, 사용자명);
  await API(page, 'POST', `/api/v1/accounts/${번호}/note`, { comment: 글 });
}

export async function 개인메모읽기(page: Page, 사용자명: string): Promise<string> {
  const 번호 = await 계정번호(page, 사용자명);
  const 관계 = (await API(page, 'GET', `/api/v1/accounts/relationships?id[]=${번호}`)) as { note: string }[];
  return 관계[0]?.note ?? '';
}

export async function 투표하기(page: Page, 투표번호: string): Promise<받은응답> {
  return API응답(page, 'POST', `/api/v1/polls/${투표번호}/votes`, { choices: ['0'] });
}
