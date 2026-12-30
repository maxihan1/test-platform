import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 저장된다른서버글, type 다른서버글 } from './helpers/remote-post.helper.js';
import { 다른서버답글찾기모킹 } from './helpers/remote-replies.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-DETAIL-012',
  name: '답글 응답이 실패한 다른 서버 글 상세 화면 진입 시 "새 답글을 불러올 수 없습니다" 문구와 [재시도] 버튼이 노출된다',
  precondition: ['일반 회원 로그인 상태', '답글이 1건 있는 다른 서버 공개 글', '다른 서버 답글 500 응답 모킹'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 글상세화면(page);
  let 글: 다른서버글 | undefined;
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 다른 서버 답글 응답 모킹', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      글 = await 저장된다른서버글(page);
      풀기 = await 다른서버답글찾기모킹(page, 글, '실패');
      await verify('이 서버에 저장된 다른 서버 공개 글이 있다', 글.도메인.length > 0, true, { blocker: true });
    });

    await test.step('답글 응답이 실패한 다른 서버 글 상세 화면 진입', async () => {
      if (!글) throw new Error('다른 서버 글이 없다');
      await 상세.번호로열기(글.계정, 글.번호);
      const 실패 = await verify('"새 답글을 불러올 수 없습니다" 문구가 노출된다', await 나타났나(상세.답글알림.getByText('새 답글을 불러올 수 없습니다')), true);
      const 다시 = await verify('[재시도] 버튼이 노출된다', await 상세.답글알림버튼('재시도').isVisible(), true);
      await verify('"새 답글을 불러올 수 없습니다" 문구와 [재시도] 버튼이 노출된다', 실패 && 다시, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
