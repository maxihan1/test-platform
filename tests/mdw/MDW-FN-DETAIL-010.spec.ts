import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-DETAIL-010',
  name: '반응 없는 글의 /reblogs 진입 시 "아직 아무도 이 게시물을 부스트하지 않았습니다. 부스트 한 사람들이 여기에 표시 됩니다." 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글상세화면(page);
  const 머리 = 'MDW-FN-DETAIL-010 반응 없는 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 반응 없는 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'private' });
      await verify('반응 없는 글이 게시된다', 글.id.length > 0, true, { blocker: true });
    });

    await test.step('반응 없는 글의 /reblogs 진입', async () => {
      if (!글) throw new Error('게시한 글이 없다');
      await 화면.부스트한사람열기(글.url);
      await verify('"아직 아무도 이 게시물을 부스트하지 않았습니다. 부스트 한 사람들이 여기에 표시 됩니다." 문구가 노출된다', await 화면.문구('아직 아무도 이 게시물을 부스트하지 않았습니다. 부스트 한 사람들이 여기에 표시 됩니다.').isVisible(), true);
    });
  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
