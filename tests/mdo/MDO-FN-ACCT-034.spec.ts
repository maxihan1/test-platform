import type { Page } from '@playwright/test';
import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-034',
  name: '상세 화면의 토큰으로 [확인 링크 다시 보내기] 요청 전송 시 [계정] 목록에 "이 사용자는 이미 확인되었습니다" 알림이 노출된다',
  platforms: ['desktop'],
  precondition: ['Owner 계정 로그인 상태 · qa_user2 계정 상세 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

async function 확인링크다시보내기요청(page: Page, 번호: string): Promise<void> {
  await Promise.all([
    page.waitForURL((u) => u.pathname === '/admin/accounts' || u.pathname === `/admin/accounts/${번호}`),
    page.evaluate((주소) => {
      const 토큰 = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ?? '';
      const 폼 = document.createElement('form');
      폼.method = 'post';
      폼.action = 주소;
      const 칸 = document.createElement('input');
      칸.type = 'hidden';
      칸.name = 'authenticity_token';
      칸.value = 토큰;
      폼.appendChild(칸);
      document.body.appendChild(폼);
      폼.submit();
    }, `/admin/accounts/${번호}/confirmation/resend`),
  ]);
}

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  let 번호 = '';

  await test.step('qa_user2 계정 상세 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    번호 = await 계정번호찾기(page, params.대상아이디);
    await 상세.열기(번호);
    await verify('qa_user2 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), params.대상아이디, { blocker: true });

  });

  await test.step('상세 화면의 토큰으로 [확인 링크 다시 보내기] 요청 전송', async () => {
    await 확인링크다시보내기요청(page, 번호);
    await 상세.틀.제목.waitFor();
    await verify('[계정] 목록에 "이 사용자는 이미 확인되었습니다" 알림이 노출된다', await 상세.틀.알림.글('이 사용자는 이미 확인되었습니다').isVisible(), true);
  });
});
