import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';
import { type 새계정, 신규계정로그인 } from './helpers/account.helper.js';
import { 글지우기 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 계정잠그기 } from './helpers/profile-data.helper.js';
import { 다시열며기다리기 } from './helpers/wait.helper.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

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

function 알림설정켠(설정: Record<string, unknown>, 묶음: string, 종류: string): Record<string, unknown> {
  const 알림설정 = (설정.notifications ?? {}) as Record<string, unknown>;
  const 안쪽 = (알림설정[묶음] ?? {}) as Record<string, unknown>;
  return { ...설정, notifications: { ...알림설정, [묶음]: { ...안쪽, [종류]: true } } };
}

export const spec = defineCase({
  tcId: 'MDW-FN-NOTI-013',
  name: '두 번째 사용자가 팔로우 요청 시 [알림]에 "qa_user2 님이 팔로우 요청을 보냈습니다" 알림과 [승인] · [거부]가 표시된다',
  precondition: ['[알림] 설정의 새 팔로우 요청 [칼럼에서 보기]를 켠 잠긴 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 알림 = new 알림화면(page);
  let 계정: 새계정 | undefined;
  let 창: Page | undefined;
  let 글번호 = '';
  let 남은글 = '';

  try {
    await test.step('신규 가입 계정으로 로그인 후 [알림] 설정의 새 팔로우 요청 [칼럼에서 보기] 켜기', async () => {
      계정 = await 신규계정로그인(page, params.adminId, params.adminPassword);
      await 계정잠그기(page);
      const 웹 = await 웹설정읽기(page);
      await 웹설정저장(page, 웹.표, 알림설정켠(웹.설정, 'shows', 'follow_request'));
      await 알림.열기();
      await verify('[알림] 화면 제목이 노출된다', await 알림.제목.isVisible(), true, { blocker: true });
    });

    await test.step('두 번째 사용자가 팔로우 요청', async () => {
      if (!계정) throw new Error('신규 가입 계정이 없다');
      창 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
      const 프로필 = new 프로필동작화면(창);
      await 프로필.열기(계정.사용자명);
      await 프로필.팔로우.or(프로필.팔로우요청).first().waitFor();
      await 프로필.팔로우.or(프로필.팔로우요청).first().click();
      const 보임 = await 다시열며기다리기(() => 알림.열기(), 알림.알림('qa_user2 님이 팔로우 요청을 보냈습니다'), 12);
      const 알림표시 = await verify('[알림]에 "qa_user2 님이 팔로우 요청을 보냈습니다" 알림이 표시된다', 보임, true);
      const 승인 = await verify('[승인]이 표시된다', await 알림.알림버튼('qa_user2 님이 팔로우 요청을 보냈습니다', '승인').isVisible(), true);
      const 거부 = await verify('[거부]가 표시된다', await 알림.알림버튼('qa_user2 님이 팔로우 요청을 보냈습니다', '거부').isVisible(), true);
      await verify('[알림]에 "qa_user2 님이 팔로우 요청을 보냈습니다" 알림과 [승인] · [거부]가 표시된다', 알림표시 && 승인 && 거부, true);
    });
  } finally {
    if (창) {
      if (글번호) await 글지우기(창, 글번호);
      await 창.context().close();
    }
    if (남은글) await 글지우기(page, 남은글);
  }
});
