import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 글올리기상세, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 필터만들기, 필터지우기 } from './helpers/settings-data.helper.js';
import { 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-CARD-004',
  name: '그 원글을 인용한 글 진입 시 원글 자리에 "필터에 의해 가려짐"이 노출된다',
  precondition: ['원글이 필터에 걸리는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-CARD-004';
  const 필터이름 = 'MDW-FN-CARD-004 필터';
  let 남: 다른계정글 | undefined;
  let 인용: 올린글 | undefined;

  try {
    await test.step('원글에 걸리는 필터를 만든 뒤 그 원글 인용', async () => {
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, `${머리} 걸러질원글`);
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      await 필터지우기(page, 필터이름);
      await 필터만들기(page, 필터이름, { 키워드: '걸러질원글', 동작: 'hide', 문맥: ['home', 'notifications', 'public', 'thread', 'account'] });
      인용 = await 글올리기상세(page, { status: `${머리} 인용`, quoted_status_id: 남.글.id });
      await verify('인용 글이 게시된다', 인용.id !== '', true, { blocker: true });
    });

    await test.step('그 원글을 인용한 글 진입', async () => {
      if (!인용) throw new Error('인용 글이 없다');
      await 화면.열기(인용.url);
      await verify('원글 자리에 "필터에 의해 가려짐"이 노출된다', await 화면.문구('필터에 의해 가려짐').isVisible(), true);
    });
  } finally {
    if (인용) await 글지우기(page, 인용.id);
    await 필터지우기(page, 필터이름);
    await 다른계정정리(남);
  }
});
