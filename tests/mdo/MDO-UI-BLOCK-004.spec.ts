import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { IP규칙화면 } from './pages/ip-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-BLOCK-004',
  name: 'placeholder "192.0.2.0/24" 검색칸 · [검색] · [초기화] · 전체 선택 · [삭제] · [규칙 만들기] 가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new IP규칙화면(page);

  await test.step('IP 규칙 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[IP 규칙들] 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), 'IP 규칙들', { blocker: true });
    const 확인1 = await verify('placeholder "192.0.2.0/24" 검색칸이 노출된다', await 화면.검색칸.isVisible(), true);
    const 확인2 = await verify('[검색] 버튼이 노출된다', await 화면.검색버튼.isVisible(), true);
    const 확인3 = await verify('[초기화] 버튼이 노출된다', await 화면.초기화.isVisible(), true);
    const 확인4 = await verify('전체 선택 체크박스가 노출된다', await 화면.표.전체선택.isVisible(), true);
    const 확인5 = await verify('[삭제] 버튼이 노출된다', await 화면.삭제.isVisible(), true);
    const 확인6 = await verify('[규칙 만들기] 버튼이 노출된다', await 화면.규칙만들기.isVisible(), true);
    await verify('placeholder "192.0.2.0/24" 검색칸 · [검색] · [초기화] · 전체 선택 · [삭제] · [규칙 만들기] 가 노출된다', 확인1 && 확인2 && 확인3 && 확인4 && 확인5 && 확인6, true);
  });
});
