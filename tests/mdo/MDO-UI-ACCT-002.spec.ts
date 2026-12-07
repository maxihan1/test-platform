import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-002',
  name: '[관리] 선택 목록에 [모두] · [활성] · [제한됨] · [비활성] · [정지] · [대기 중 (N)] 선택지가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정목록화면(page);

  await test.step('계정 목록 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기('?origin=local');
    await verify('계정 목록 검색 버튼이 노출된다', await 화면.검색버튼.isVisible(), true, { blocker: true });
    const 선택지 = (await 화면.선택지들(화면.관리선택).allInnerTexts()).map((t) => t.trim());
    const 결과1 = await verify('[관리] 선택 목록에 [모두] 선택지가 노출된다', 선택지.includes('모두'), true);
    const 결과2 = await verify('[관리] 선택 목록에 [활성] 선택지가 노출된다', 선택지.includes('활성'), true);
    const 결과3 = await verify('[관리] 선택 목록에 [제한됨] 선택지가 노출된다', 선택지.includes('제한됨'), true);
    const 결과4 = await verify('[관리] 선택 목록에 [비활성] 선택지가 노출된다', 선택지.includes('비활성'), true);
    const 결과5 = await verify('[관리] 선택 목록에 [정지] 선택지가 노출된다', 선택지.includes('정지'), true);
    const 대기 = await verify('[관리] 선택 목록에 [대기 중 (N)] 선택지가 노출된다', 선택지.some((t) => /^대기 중 \(\d+\)$/.test(t)), true);
    await verify('[관리] 선택 목록에 [모두] · [활성] · [제한됨] · [비활성] · [정지] · [대기 중 (N)] 선택지가 노출된다', 결과1 && 결과2 && 결과3 && 결과4 && 결과5 && 대기, true);
  });
});
