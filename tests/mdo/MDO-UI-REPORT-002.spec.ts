import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고목록화면 } from './pages/reports.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-REPORT-002',
  name: '[신고된 계정의 소속] 필터 [전체] · [로컬] · [리모트] 가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 신고목록화면(page);

  await test.step('신고 목록 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[신고] 목록 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '신고', { blocker: true });
    const 확인1 = await verify('[전체] 필터가 노출된다', await 화면.소속전체.isVisible(), true);
    const 확인2 = await verify('[로컬] 필터가 노출된다', await 화면.소속로컬.isVisible(), true);
    const 확인3 = await verify('[리모트] 필터가 노출된다', await 화면.소속리모트.isVisible(), true);
    await verify('[신고된 계정의 소속] 필터 [전체] · [로컬] · [리모트] 가 노출된다', 확인1 && 확인2 && 확인3, true);
  });
});
