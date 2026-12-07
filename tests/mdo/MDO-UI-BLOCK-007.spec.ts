import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 새IP규칙화면 } from './pages/ip-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-BLOCK-007',
  name: '[규칙] 선택지 [접근 차단] · [가입 차단] · [가입 제한] 이 노출되고 [접근 차단]이 선택되어 있다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 새IP규칙화면(page);

  await test.step('새 IP 규칙 만들기 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[새 IP 규칙 만들기] 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '새 IP 규칙 만들기', { blocker: true });
    const 확인1 = await verify('[접근 차단] 선택지가 노출된다', await 화면.규칙('접근 차단').isVisible(), true);
    const 확인2 = await verify('[가입 차단] 선택지가 노출된다', await 화면.규칙('가입 차단').isVisible(), true);
    const 확인3 = await verify('[가입 제한] 선택지가 노출된다', await 화면.규칙('가입 제한').isVisible(), true);
    const 확인4 = await verify('[접근 차단]이 선택되어 있다', await 화면.규칙('접근 차단').isChecked(), true);
    await verify('[규칙] 선택지 [접근 차단] · [가입 차단] · [가입 제한] 이 노출되고 [접근 차단]이 선택되어 있다', 확인1 && 확인2 && 확인3 && 확인4, true);
  });
});
