import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 유행링크화면 } from './pages/trends-links.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-TREND-006',
  name: '유행하는 링크 화면에서 [허용된 것만] 과 없는 언어 필터 선택 시 "아무 것도 없습니다!" 문구가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 일치하는 유행 링크 0건'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    없는언어: z.string().min(1).describe('언어 코드 — 유행 링크가 없는 언어').default('zz'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유행링크화면(page);

  await test.step('유행하는 링크 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[유행하는 링크] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '유행하는 링크', { blocker: true });
  });

  await test.step('유행하는 링크 화면에서 [허용된 것만] 과 없는 언어 필터 선택', async () => {
    await 화면.허용된것만에없는언어걸기(params.없는언어);
    await verify('"아무 것도 없습니다!" 문구가 노출된다', await 화면.비어있음.isVisible(), true);
  });
});
