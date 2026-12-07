import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 역할추가화면 } from './pages/role-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-PERM-021',
  name: '[중재] 묶음에 [실시간 및 화제 피드 보기] 권한 체크박스가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    묶음: z.string().describe('[실시간 및 화제 피드 보기] 권한이 든 묶음 이름').default('중재'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 역할추가화면(page);

  await test.step('역할 추가 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('역할 추가 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '역할 추가', { blocker: true });
    const 보임 = await verify('[실시간 및 화제 피드 보기] 권한 체크박스가 노출된다', await 화면.권한('실시간 및 화제 피드 보기').isVisible(), true);
    const 묶음 = await verify('[실시간 및 화제 피드 보기] 권한 체크박스의 묶음이 [중재] 로 표시된다', await 화면.권한묶음이름('실시간 및 화제 피드 보기'), expected.묶음);
    await verify('[중재] 묶음에 [실시간 및 화제 피드 보기] 권한 체크박스가 노출된다', 보임 && 묶음, true);
  });
});
