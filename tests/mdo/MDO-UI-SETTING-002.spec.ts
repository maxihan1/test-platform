import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정정보화면 } from './pages/settings-about.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-SETTING-002',
  name: '탭 맨 아래에 [변경 사항을 저장] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버설정정보화면(page);

  await test.step('서버 설정 정보 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    await 화면.저장버튼.scrollIntoViewIfNeeded();
    const 보임 = await verify('[변경 사항을 저장] 버튼이 노출된다', await 화면.저장버튼.isVisible(), true);
    await verify('탭 맨 아래에 [변경 사항을 저장] 버튼이 노출된다', 보임 && (await 화면.맨아래인가(화면.저장버튼)), true);
  });
});
