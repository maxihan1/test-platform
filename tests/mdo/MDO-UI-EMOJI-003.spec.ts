import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 커스텀에모지화면 } from './pages/custom-emojis.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-EMOJI-003',
  name: '도구 줄에 전체 선택 · [활성화] · [비활성화] · [삭제] · [복사] 가 노출된다',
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
    const 확인1 = await verify('도구 줄에 전체 선택이 노출된다', await 화면.표.전체선택.isVisible(), true);
    const 확인2 = await verify('도구 줄에 [활성화] 버튼이 노출된다', await 화면.표.버튼('활성화').isVisible(), true);
    const 확인3 = await verify('도구 줄에 [비활성화] 버튼이 노출된다', await 화면.표.버튼('비활성화').isVisible(), true);
    const 확인4 = await verify('도구 줄에 [삭제] 버튼이 노출된다', await 화면.표.버튼('삭제').isVisible(), true);
    const 확인5 = await verify('도구 줄에 [복사] 버튼이 노출된다', await 화면.표.버튼('복사').isVisible(), true);
    await verify('도구 줄에 전체 선택 · [활성화] · [비활성화] · [삭제] · [복사] 가 노출된다', 확인1 && 확인2 && 확인3 && 확인4 && 확인5, true);
  });
});
