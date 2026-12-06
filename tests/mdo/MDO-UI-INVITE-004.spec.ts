import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 초대화면 } from './pages/invites.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-INVITE-004',
  name: '[초대를 통한 팔로우] · [초대 링크 생성하기] 와 "이 서버에 대한 초대 링크를 만들고 공유합니다" 설명이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 초대화면(page);

  await test.step('초대 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[초대] 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '초대', { blocker: true });
    const 확인1 = await verify('[초대를 통한 팔로우] 체크박스가 노출된다', await 화면.초대를통한팔로우.isVisible(), true);
    const 확인2 = await verify('[초대 링크 생성하기] 버튼이 노출된다', await 화면.생성버튼.isVisible(), true);
    const 확인3 = await verify('"이 서버에 대한 초대 링크를 만들고 공유합니다" 설명이 노출된다', await 화면.설명.isVisible(), true);
    await verify('[초대를 통한 팔로우] · [초대 링크 생성하기] 와 "이 서버에 대한 초대 링크를 만들고 공유합니다" 설명이 노출된다', 확인1 && 확인2 && 확인3, true);
  });
});
