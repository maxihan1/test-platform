import type { Page } from '@playwright/test';

import { 계정번호찾기, 관리토큰받기, 신고만들기 } from './admin-api.helper.js';

export async function 미해결신고수세기(page: Page): Promise<number> {
  const 응답 = await page.request.get('/api/v1/admin/reports?limit=200', { headers: { Authorization: `Bearer ${await 관리토큰받기(page)}` } });
  if (!응답.ok()) throw new Error(`미해결 신고 목록 읽기 실패 — ${응답.status()} ${(await 응답.text()).slice(0, 200)}`);
  return ((await 응답.json()) as unknown[]).length;
}

export async function 신고여럿만들기(page: Page, 대상아이디: string, 수: number, 만든것: string[]): Promise<void> {
  for (let 남은 = 수; 남은 > 0; 남은 -= 8) {
    const 묶음 = await Promise.all(Array.from({ length: Math.min(8, 남은) }, () => 신고만들기(page, 대상아이디)));
    만든것.push(...묶음);
  }
}

export async function 최근글신고만들기(page: Page, 대상아이디: string): Promise<string> {
  const 머리 = { Authorization: `Bearer ${await 관리토큰받기(page)}` };
  const 대상번호 = await 계정번호찾기(page, 대상아이디);
  const 글응답 = await page.request.get(`/api/v1/accounts/${대상번호}/statuses?limit=1&exclude_reblogs=true`, { headers: 머리 });
  if (!글응답.ok()) throw new Error(`${대상아이디} 최근 글 읽기 실패 — ${글응답.status()}`);
  const 글번호 = ((await 글응답.json()) as { id: string }[])[0]?.id;
  if (글번호 === undefined) throw new Error(`${대상아이디} 에게 신고에 넣을 글이 없다`);
  const 신고응답 = await page.request.post('/api/v1/reports', { headers: 머리, form: { account_id: 대상번호, comment: '자동 테스트 신고', category: 'other', 'status_ids[]': 글번호 } });
  if (!신고응답.ok()) throw new Error(`글 1건 신고 만들기 실패 — ${신고응답.status()} ${(await 신고응답.text()).slice(0, 200)}`);
  return ((await 신고응답.json()) as { id: string }).id;
}
