import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글, 표식 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';
import { 로그인안내창 } from './pages/login-box.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIVE-001',
  name: '[실시간 피드] 글 좋아요 버튼 선택 시 로그인 안내 창 없이 좋아요가 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 실시간피드화면(page);
  const 안내창 = new 로그인안내창(page);
  const 머리 = 'MDW-FN-LIVE-001 좋아요 글';
  let 글: 올린글 | undefined;
  let 내용 = '';

  try {
    await test.step('일반 회원 로그인 후 공개 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      내용 = 표식(머리);
      글 = await 글올리기(page, 내용);
      await verify('공개 글이 게시된다', 글.id.length > 0, true, { blocker: true });
    });

    await test.step('[실시간 피드] 화면 진입', async () => {
      await 화면.열기();
      await 화면.글들.글(내용).끌어오기();
      await verify('게시한 글이 [실시간 피드]에 노출된다', await 화면.글들.글(내용).좋아요.isVisible(), true, { blocker: true });
    });

    await test.step('[실시간 피드] 글 좋아요 버튼 선택', async () => {
      await 화면.글들.글(내용).좋아요.click();
      const 표시 = await 화면.글들.글(내용).버튼('즐겨찾기에서 제거').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 좋아요 = await verify('좋아요가 표시된다', 표시, true);
      const 창없음 = await verify('로그인 안내 창이 노출되지 않는다', await 안내창.상자.isVisible(), false);
      await verify('로그인 안내 창 없이 좋아요가 표시된다', 좋아요 && 창없음, true);
    });
  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
