import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 역할추가화면 } from './pages/role-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ROLE-004',
  name: '[배지 색상] · [역할 배지를 사용자 프로필에 표시] · [2단계 인증 필요] · [사용자당 최대 컬렉션 개수] 가 노출되고 컬렉션 개수가 10으로 채워져 있다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    컬렉션개수: z.string().describe('[사용자당 최대 컬렉션 개수] 처음 값').default('10'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 역할추가화면(page);

  await test.step('역할 추가 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('역할 추가 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '역할 추가', { blocker: true });
    const 색상 = await verify('[배지 색상] 칸이 노출된다', await 화면.배지색상칸.isVisible(), true);
    const 배지 = await verify('[역할 배지를 사용자 프로필에 표시] 체크박스가 노출된다', await 화면.배지표시.isVisible(), true);
    const 인증 = await verify('[2단계 인증 필요] 체크박스가 노출된다', await 화면.이단계인증.isVisible(), true);
    const 컬렉션 = await verify('[사용자당 최대 컬렉션 개수] 칸이 노출된다', await 화면.컬렉션개수칸.isVisible(), true);
    const 값 = await verify('컬렉션 개수가 10으로 채워져 있다', await 화면.컬렉션개수칸.inputValue(), expected.컬렉션개수);
    await verify('[배지 색상] · [역할 배지를 사용자 프로필에 표시] · [2단계 인증 필요] · [사용자당 최대 컬렉션 개수] 가 노출되고 컬렉션 개수가 10으로 채워져 있다', 색상 && 배지 && 인증 && 컬렉션 && 값, true);
  });
});
