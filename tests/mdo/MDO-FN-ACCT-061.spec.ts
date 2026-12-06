import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고상세화면계정 } from './pages/report-detail-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-061',
  name: '신고 상세에서 컬렉션 [신고에 더 추가하기] 선택 시 "계정 컬렉션 - @" 로 시작하는 제목과 [신고 #N에 추가] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 컬렉션을 가진 계정의 신고'],
  held: '보류 — 컬렉션을 가진 조치 가능 계정',
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    신고번호: z.string().describe('컬렉션을 가진 계정에 대한 미해결 신고 번호'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 신고 = new 신고상세화면계정(page);

  try {
    await test.step('컬렉션을 가진 계정의 신고 상세 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 신고.열기(params.신고번호);
      await verify('신고 상세 제목이 노출된다', (await 신고.틀.제목.innerText()).trim(), `신고 #${params.신고번호}`, { blocker: true });
    });

    await test.step('신고 상세에서 컬렉션 [신고에 더 추가하기] 선택', async () => {
      await 신고.컬렉션추가누르기();
      const 제목 = await verify('"계정 컬렉션 - @" 로 시작하는 제목이 노출된다', (await 신고.틀.제목.innerText()).trim().startsWith('계정 컬렉션 - @'), true);
      const 버튼 = await verify('[신고 #N에 추가] 버튼이 노출된다', await 신고.글자(`신고 #${params.신고번호}에 추가`).isVisible(), true);
      await verify('"계정 컬렉션 - @" 로 시작하는 제목과 [신고 #N에 추가] 버튼이 노출된다', 제목 && 버튼, true);
    });
  } finally {
    await 신고.열기(params.신고번호).catch(() => undefined);
  }
});
