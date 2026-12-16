import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';
import { 내번호 } from './helpers/api.helper.js';
import { 알림권한모름 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 알림화면 } from './pages/notifications.page.js';

async function 웹설정읽기(page: Page): Promise<{ 설정: Record<string, unknown>; 표: string }> {
  const 화면 = await (await page.request.get('/home')).text();
  const 상태 = /<script id="initial-state" type="application\/json">([\s\S]*?)<\/script>/.exec(화면)?.[1];
  const 표 = /<meta name="csrf-token" content="([^"]+)"/.exec(화면)?.[1];
  if (!상태 || !표) throw new Error('홈 화면에서 시작 상태나 요청 표를 못 찾아 웹 설정을 읽지 못했다');
  return { 설정: (JSON.parse(상태) as { settings?: Record<string, unknown> }).settings ?? {}, 표 };
}

async function 웹설정저장(page: Page, 표: string, 설정: Record<string, unknown>): Promise<void> {
  const 응답 = await page.request.put('/api/web/settings', { headers: { 'X-CSRF-Token': 표 }, data: { data: 설정 } });
  if (!응답.ok()) throw new Error(`웹 설정 저장이 ${String(응답.status())} 로 끝났다: ${(await 응답.text()).slice(0, 200)}`);
}

function 데스크탑알림바꾼(설정: Record<string, unknown>, 켬: boolean): Record<string, unknown> {
  const 알림설정 = (설정.notifications ?? {}) as Record<string, unknown>;
  const 안쪽 = (알림설정.alerts ?? {}) as Record<string, unknown>;
  return { ...설정, notifications: { ...알림설정, alerts: { ...안쪽, mention: 켬 } } };
}

export const spec = defineCase({
  tcId: 'MDW-FN-NOTI-010',
  name: '[알림] 화면 진입 시 "아무것도 놓치지 마세요"와 [데스크탑 알림 활성화]가 노출된다',
  precondition: ['[알림] 설정의 [데스크탑 알림] 하나를 켠, 브라우저 알림 권한이 정해지지 않은 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 알림 = new 알림화면(page);
  let 이전: { 설정: Record<string, unknown>; 표: string } | undefined;

  try {
    await test.step('일반 회원 로그인 후 브라우저 알림 권한 미정 상태에서 [알림] 설정의 [데스크탑 알림] 하나 켜기', async () => {
      await 알림권한모름(page);
      await 로그인하기(page, params.userId, params.userPassword);
      이전 = await 웹설정읽기(page);
      await 웹설정저장(page, 이전.표, 데스크탑알림바꾼(이전.설정, true));
      await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
    });

    await test.step('[알림] 화면 진입', async () => {
      await 알림.비로그인열기();
      await 알림.제목.waitFor();
      const 배너있음 = await 알림.권한배너.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 배너 = await verify('"아무것도 놓치지 마세요"가 노출된다', 배너있음, true);
      const 버튼 = await verify('[데스크탑 알림 활성화]가 노출된다', await 알림.데스크탑알림활성화.isVisible(), true);
      await verify('"아무것도 놓치지 마세요"와 [데스크탑 알림 활성화]가 노출된다', 배너 && 버튼, true);
    });
  } finally {
    if (이전) await 웹설정저장(page, 이전.표, 데스크탑알림바꾼(이전.설정, false));
  }
});
