import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정삭제화면 } from './pages/delete.page.js';
import { 계정설정화면 } from './pages/account-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-MOVE-002',
  name: '/settings/delete 화면에 "본인 확인을 위해 현재 사용 중인 암호를 입력해 주십시오"와 [계정 삭제] 버튼이 노출된다',
  precondition: ['일회용 · 계정 삭제 계정 로그인 상태'],
  params: z.object({
    delId: z.string().describe('일회용 · 계정 삭제 아이디').optional().meta({ secret: true, account: '일회용 · 계정 삭제' }),
    delPassword: z.string().describe('일회용 · 계정 삭제 비밀번호').optional().meta({ secret: true, account: '일회용 · 계정 삭제' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 계정 = new 계정설정화면(page);
  const 삭제 = new 계정삭제화면(page);

  await test.step('일회용 · 계정 삭제 계정 로그인', async () => {
    await 로그인하기(page, params.delId, params.delPassword);
    await 계정.열기();
    await verify('[계정 설정] 화면이 노출된다', await 계정.제목.isVisible(), true, { blocker: true });
  });

  await test.step('계정 설정 [계정 삭제] 링크 선택', async () => {
    await 계정.계정삭제링크누르기();
    const 화면 = await verify('/settings/delete 화면으로 이동한다', 삭제.경로(), '/settings/delete');
    const 문구 = await verify('"본인 확인을 위해 현재 사용 중인 암호를 입력해 주십시오"가 노출된다', await 삭제.문구('본인 확인을 위해 현재 사용 중인 암호를 입력해 주십시오').isVisible(), true);
    const 버튼 = await verify('[계정 삭제] 버튼이 노출된다', await 삭제.삭제.isVisible(), true);
    await verify('/settings/delete 화면에 "본인 확인을 위해 현재 사용 중인 암호를 입력해 주십시오"와 [계정 삭제] 버튼이 노출된다', 화면 && 문구 && 버튼, true);
  });
});
