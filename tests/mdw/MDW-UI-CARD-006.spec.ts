import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-006',
  name: '인용 글 본문 아래에 원글 카드가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 카드 = 화면.글들.글('시험 계정 반가워요');

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('일반 회원 계정 번호가 조회된다', (await 내번호(page)) !== '', true, { blocker: true });
  });

  await test.step('jiho_cafe 프로필 화면 진입', async () => {
    await 화면.프로필열기('jiho_cafe');
    await 카드.끌어오기();
    const 원글 = 화면.카드문구(카드, '안녕하세요, 마스토돈 시험 계정 qa_user1 입니다');
    const 보임 = await verify('원글 카드가 노출된다', await 원글.isVisible(), true);
    const 아래 = await verify('원글 카드가 인용 글 본문 아래에 있다', (await 화면.위치(원글)) > (await 화면.위치(화면.카드문구(카드, '시험 계정 반가워요'))), true);
    await verify('인용 글 본문 아래에 원글 카드가 노출된다', 보임 && 아래, true);
  });
});
