import type { Page } from '@playwright/test';

import { API } from './api.helper.js';

function 속성(태그: string, 이름: string): string | undefined {
  const 찾음 = new RegExp(`\\s${이름}="([^"]*)"`).exec(태그);
  return 찾음?.[1]?.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

export async function 설정바꾸기(page: Page, 경로: string, 값들: Record<string, string>): Promise<Record<string, string>> {
  const 화면 = await (await page.request.get(경로)).text();
  const 양식 = [...화면.matchAll(/<form[\s\S]*?<\/form>/g)].map((m) => m[0]).find((f) => Object.keys(값들).every((k) => f.includes(`name="${k}"`)));
  if (!양식) throw new Error(`${경로} 에서 ${Object.keys(값들).join(', ')} 칸이 든 양식을 못 찾았다`);
  const 칸들: [string, string][] = [];
  for (const 태그 of 양식.match(/<input[^>]*>/g) ?? []) {
    const 이름 = 속성(태그, 'name');
    if (!이름) continue;
    const 종류 = 속성(태그, 'type') ?? 'text';
    if ((종류 === 'checkbox' || 종류 === 'radio') && !/\schecked/.test(태그)) continue;
    if (종류 === 'submit' || 종류 === 'file') continue;
    칸들.push([이름, 속성(태그, 'value') ?? '']);
  }
  for (const 선택 of 양식.matchAll(/<select[^>]*name="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)) {
    const 고른 = /<option[^>]*selected[^>]*>/.exec(선택[2] ?? '')?.[0] ?? /<option[^>]*>/.exec(선택[2] ?? '')?.[0];
    if (선택[1] && 고른) 칸들.push([선택[1], 속성(고른, 'value') ?? '']);
  }
  for (const 글칸 of 양식.matchAll(/<textarea[^>]*name="([^"]+)"[^>]*>([\s\S]*?)<\/textarea>/g)) if (글칸[1]) 칸들.push([글칸[1], 글칸[2] ?? '']);
  const 이전: Record<string, string> = {};
  for (const [이름, 값] of 칸들) if (이름 in 값들) 이전[이름] = 값;
  const 보낼 = new URLSearchParams();
  for (const [이름, 값] of 칸들) if (!(이름 in 값들)) 보낼.append(이름, 값);
  for (const [이름, 값] of Object.entries(값들)) 보낼.append(이름, 값);
  const 주소 = 속성(/<form[^>]*>/.exec(양식)?.[0] ?? '', 'action') ?? 경로;
  const 받음 = await page.request.post(주소, { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, data: 보낼.toString(), maxRedirects: 0 });
  if (받음.status() >= 400) throw new Error(`${주소} 설정 저장이 ${String(받음.status())} 로 끝났다`);
  return 이전;
}

export async function 필터만들기(page: Page, 이름: string, 설정: { 키워드?: string; 동작: 'warn' | 'hide' | 'blur'; 문맥: string[]; 만료초?: number }): Promise<string> {
  const 본문: Record<string, unknown> = { title: 이름, context: 설정.문맥, filter_action: 설정.동작 };
  if (설정.키워드 !== undefined) 본문.keywords_attributes = [{ keyword: 설정.키워드, whole_word: false }];
  if (설정.만료초 !== undefined) 본문.expires_in = 설정.만료초;
  return ((await API(page, 'POST', '/api/v2/filters', 본문)) as { id: string }).id;
}

export async function 필터지우기(page: Page, 이름머리: string): Promise<void> {
  const 필터들 = (await API(page, 'GET', '/api/v2/filters')) as { id: string; title: string }[];
  for (const 필터 of 필터들.filter((f) => f.title.includes(이름머리))) await API(page, 'DELETE', `/api/v2/filters/${필터.id}`);
}

export async function 필터이름들(page: Page): Promise<string[]> {
  return ((await API(page, 'GET', '/api/v2/filters')) as { title: string }[]).map((필터) => 필터.title);
}

export async function 개인멘션거르기(page: Page): Promise<void> {
  await API(page, 'PATCH', '/api/v2/notifications/policy', { for_private_mentions: 'filter' });
}
