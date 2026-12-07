import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 커스텀에모지화면 } from './pages/custom-emojis.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-EMOJI-001',
  name: '[위치] 필터 [전체] · [로컬] · [리모트] 가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 커스텀에모지화면(page);

  await test.step('커스텀 에모지 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[커스텀 에모지] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '커스텀 에모지', { blocker: true });
    const 확인1 = await verify('[위치] 필터 [전체] 링크가 노출된다', await 화면.전체.isVisible(), true);
    const 확인2 = await verify('[로컬] 링크가 노출된다', await 화면.로컬.isVisible(), true);
    const 확인3 = await verify('[리모트] 링크가 노출된다', await 화면.리모트.isVisible(), true);
    await verify('[위치] 필터 [전체] · [로컬] · [리모트] 가 노출된다', 확인1 && 확인2 && 확인3, true);
  });
});
