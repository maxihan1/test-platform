import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 새유저네임규칙화면 } from './pages/username-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-BLOCK-003',
  name: '[일치할 단어] · [비교 방식] [일치] · [포함] · [승인을 통한 가입 허용] · [규칙 만들기] 와 대소문자 설명이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 새유저네임규칙화면(page);

  await test.step('새 유저네임 규칙 만들기 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[새 유저네임 규칙 만들기] 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '새 유저네임 규칙 만들기', { blocker: true });
    const 확인1 = await verify('[일치할 단어] 입력칸이 노출된다', await 화면.단어칸.isVisible(), true);
    const 확인2 = await verify('[비교 방식] 선택 상자가 노출된다', await 화면.비교방식.isVisible(), true);
    const 확인3 = await verify('[비교 방식]에 [일치] 선택지가 표시된다', await 화면.비교방식선택지('일치').count(), 1);
    const 확인4 = await verify('[비교 방식]에 [포함] 선택지가 표시된다', await 화면.비교방식선택지('포함').count(), 1);
    const 확인5 = await verify('[승인을 통한 가입 허용] 체크박스가 노출된다', await 화면.승인을통한가입허용.isVisible(), true);
    const 확인6 = await verify('[규칙 만들기] 버튼이 노출된다', await 화면.규칙만들기.isVisible(), true);
    const 확인7 = await verify('대소문자 설명이 노출된다', await 화면.대소문자설명.isVisible(), true);
    await verify('[일치할 단어] · [비교 방식] [일치] · [포함] · [승인을 통한 가입 허용] · [규칙 만들기] 와 대소문자 설명이 노출된다', 확인1 && 확인2 && 확인3 && 확인4 && 확인5 && 확인6 && 확인7, true);
  });
});
