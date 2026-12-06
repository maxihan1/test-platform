import type { Page } from '@playwright/test';

import { 계정조치하기, 계정지우기, 관리토큰받기 } from './admin-api.helper.js';
import { 새창로그인, 확인된계정만들기 } from './account-prep.helper.js';
import type { 만든계정 } from './signup.helper.js';

export async function 신고보내기(창: Page, 대상번호: string, 사유: string, 글번호?: string): Promise<{ 상태: number; 번호: string | null }> {
  const 칸: Record<string, string> = { account_id: 대상번호, comment: 사유, category: 'other' };
  if (글번호 !== undefined) 칸['status_ids[]'] = 글번호;
  const 응답 = await 창.request.post('/api/v1/reports', { headers: { Authorization: `Bearer ${await 관리토큰받기(창)}` }, form: 칸 });
  const 몸 = (await 응답.json().catch(() => ({}))) as { id?: string };
  return { 상태: 응답.status(), 번호: 응답.ok() ? (몸.id ?? null) : null };
}

export async function 미디어글올리기(사용자창: Page, 글: string, 그림: Buffer): Promise<string> {
  const 머리 = { Authorization: `Bearer ${await 관리토큰받기(사용자창)}` };
  const 올림 = await 사용자창.request.post('/api/v2/media', { headers: 머리, multipart: { file: { name: 'report-media.png', mimeType: 'image/png', buffer: 그림 } } });
  if (!올림.ok()) throw new Error(`미디어 올리기 실패 — ${올림.status()} ${(await 올림.text()).slice(0, 200)}`);
  const 미디어 = (await 올림.json()) as { id: string };
  const 게시 = await 사용자창.request.post('/api/v1/statuses', { headers: 머리, form: { status: 글, 'media_ids[]': 미디어.id, visibility: 'public' } });
  if (!게시.ok()) throw new Error(`미디어 게시물 올리기 실패 — ${게시.status()} ${(await 게시.text()).slice(0, 200)}`);
  return ((await 게시.json()) as { id: string }).id;
}

export async function 이의낸계정만들기(page: Page): Promise<{ 계정: 만든계정; 처벌번호: string }> {
  const 계정 = await 확인된계정만들기(page);
  try {
    await 계정조치하기(page, 계정.번호, 'silence');
    const 창 = await 새창로그인(page, 계정.이메일, 계정.암호);
    try {
      await 창.goto('/disputes/strikes');
      const 기록 = 창.getByRole('main').getByRole('link', { name: /^계정의 제한/ }).first();
      await 기록.waitFor({ timeout: 10_000 });
      await Promise.all([창.waitForURL(/\/disputes\/strikes\/\d+$/), 기록.click()]);
      const 처벌번호 = /\/disputes\/strikes\/(\d+)$/.exec(new URL(창.url()).pathname)?.[1];
      if (처벌번호 === undefined) throw new Error('처벌 번호를 못 읽었다');
      const 이유칸 = 창.getByRole('textbox', { name: '이 결정을 번복해야만 하는 이유가 무엇입니까' });
      await 이유칸.fill('자동 테스트 이의');
      await Promise.all([창.waitForEvent('load'), 창.getByRole('button', { name: '이의 제출', exact: true }).click()]);
      await 이유칸.waitFor({ state: 'detached', timeout: 10_000 });
      return { 계정, 처벌번호 };
    } finally {
      await 창.context().close();
    }
  } catch (오류) {
    await 계정지우기(page, 계정.번호).catch(() => undefined);
    throw new Error(`이의 낸 계정 만들기 실패 — ${오류 instanceof Error ? 오류.message : String(오류)}`);
  }
}
