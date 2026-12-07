import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 유행게시물화면 } from './pages/trends-statuses.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-TREND-001',
  name: '[언어 필터] · [유행 중] [모두] · [허용된 것만] · [게시물 허용] · [작성자 허용] · [게시물 비허용] · [작성자 금지] 가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유행게시물화면(page);

  await test.step('유행하는 게시물 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[유행하는 게시물] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '유행하는 게시물', { blocker: true });
    const 확인1 = await verify('[언어 필터] 선택 상자가 노출된다', await 화면.언어필터.isVisible(), true);
    const 확인2 = await verify('[유행 중] [모두] 링크가 노출된다', await 화면.모두.isVisible(), true);
    const 확인3 = await verify('[허용된 것만] 링크가 노출된다', await 화면.허용된것만.isVisible(), true);
    const 확인4 = await verify('[게시물 허용] 버튼이 노출된다', await 화면.버튼('게시물 허용').isVisible(), true);
    const 확인5 = await verify('[작성자 허용] 버튼이 노출된다', await 화면.버튼('작성자 허용').isVisible(), true);
    const 확인6 = await verify('[게시물 비허용] 버튼이 노출된다', await 화면.버튼('게시물 비허용').isVisible(), true);
    const 확인7 = await verify('[작성자 금지] 버튼이 노출된다', await 화면.버튼('작성자 금지').isVisible(), true);
    await verify('[언어 필터] · [유행 중] [모두] · [허용된 것만] · [게시물 허용] · [작성자 허용] · [게시물 비허용] · [작성자 금지] 가 노출된다', 확인1 && 확인2 && 확인3 && 확인4 && 확인5 && 확인6 && 확인7, true);
  });
});
