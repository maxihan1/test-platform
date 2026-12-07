import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 발행처화면 } from './pages/trends-publishers.page.js';
import { 유행링크화면 } from './pages/trends-links.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-TREND-007',
  name: '유행하는 링크 버튼 반응',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 유행하는 링크 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유행링크화면(page);
  const 발행처 = new 발행처화면(page);

  await test.step('유행하는 링크 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[유행하는 링크] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '유행하는 링크', { blocker: true });
  });

  await test.step('[발행처] 선택', async () => {
    await 화면.누르고이동(화면.발행처링크);
    await verify('[발행처] 화면으로 이동한다', (await 발행처.틀.제목.textContent())?.trim() ?? '', '발행처');
  });

  await test.step('[허용된 것만] 선택', async () => {
    await 화면.열기();
    await 화면.누르고이동(화면.허용된것만);
    await verify('주소에 "trending=allowed" 가 붙은 목록으로 바뀐다', 화면.주소조건('trending'), 'allowed');
  });
});
