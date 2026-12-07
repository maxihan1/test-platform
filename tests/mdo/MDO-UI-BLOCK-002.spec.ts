import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 새이메일도메인차단화면 } from './pages/email-domain-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-BLOCK-002',
  name: '[도메인] 입력칸 · [승인을 통한 가입 허용] 체크박스 · [도메인 검사] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 새이메일도메인차단화면(page);

  await test.step('새 이메일 도메인 차단 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[새 이메일 도메인 차단] 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '새 이메일 도메인 차단', { blocker: true });
    const 확인1 = await verify('[도메인] 입력칸이 노출된다', await 화면.도메인칸.isVisible(), true);
    const 확인2 = await verify('[승인을 통한 가입 허용] 체크박스가 노출된다', await 화면.승인을통한가입허용.isVisible(), true);
    const 확인3 = await verify('[도메인 검사] 버튼이 노출된다', await 화면.도메인검사.isVisible(), true);
    await verify('[도메인] 입력칸 · [승인을 통한 가입 허용] 체크박스 · [도메인 검사] 버튼이 노출된다', 확인1 && 확인2 && 확인3, true);
  });
});
