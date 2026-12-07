import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-DASH-007',
  name: '대시보드 화면 진입 시 [지금 유행 중] 아래 유행 해시태그가 7개 이하로 표시되고 게시물 · 링크는 표시되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    최대태그수: z.number().describe('[지금 유행 중] 에 표시되는 최대 해시태그 수').default(7),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('대시보드 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('대시보드 제목이 노출된다', await 화면.틀.제목.textContent().then((t) => t?.trim() ?? ''), '대시보드', { blocker: true });
    await 화면.다그려질때까지();
    const 태그 = await verify('[지금 유행 중] 아래 유행 해시태그가 7개 이하로 표시된다', (await 화면.유행태그들.count()) <= expected.최대태그수, true);
    const 게시물 = await verify('[지금 유행 중] 아래 유행 게시물이 표시되지 않는다', await 화면.유행게시물.isVisible(), false);
    const 링크 = await verify('[지금 유행 중] 아래 유행 링크가 표시되지 않는다', await 화면.유행링크.isVisible(), false);
    await verify('[지금 유행 중] 아래 유행 해시태그가 7개 이하로 표시되고 게시물 · 링크는 표시되지 않는다', 태그 && 게시물 && 링크, true);
  });
});
