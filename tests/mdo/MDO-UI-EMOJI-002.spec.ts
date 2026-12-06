import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 커스텀에모지화면 } from './pages/custom-emojis.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-EMOJI-002',
  name: '[짧은 코드] · [도메인] 입력칸과 [검색] · [초기화] 가 노출된다',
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
    const 확인1 = await verify('[짧은 코드] 입력칸이 노출된다', await 화면.짧은코드칸.isVisible(), true);
    const 확인2 = await verify('[도메인] 입력칸이 노출된다', await 화면.도메인칸.isVisible(), true);
    const 확인3 = await verify('[검색] 버튼이 노출된다', await 화면.검색버튼.isVisible(), true);
    const 확인4 = await verify('[초기화] 링크가 노출된다', await 화면.초기화.isVisible(), true);
    await verify('[짧은 코드] · [도메인] 입력칸과 [검색] · [초기화] 가 노출된다', 확인1 && 확인2 && 확인3 && 확인4, true);
  });
});
