import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이의제기화면 } from './pages/appeals.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-APPEAL-001',
  name: '[심사 상태] 필터 [대기 중 (N)] · [승인됨] · [거부됨] 이 노출되고 아무 필터도 선택되어 있지 않다',
  platforms: ['desktop'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 이의제기화면(page);

  await test.step('이의제기 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[이의제기] 목록 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '이의제기', { blocker: true });
    const 확인1 = await verify('[대기 중 (N)] 필터가 노출된다', await 화면.대기중.isVisible(), true);
    const 확인2 = await verify('[승인됨] 필터가 노출된다', await 화면.승인됨.isVisible(), true);
    const 확인3 = await verify('[거부됨] 필터가 노출된다', await 화면.거부됨.isVisible(), true);
    const 확인4 = await verify('아무 필터도 선택되어 있지 않다', !(await 화면.선택됐나(화면.대기중)) && !(await 화면.선택됐나(화면.승인됨)) && !(await 화면.선택됐나(화면.거부됨)), true);
    await verify('[심사 상태] 필터 [대기 중 (N)] · [승인됨] · [거부됨] 이 노출되고 아무 필터도 선택되어 있지 않다', 확인1 && 확인2 && 확인3 && 확인4, true);
  });
});
