import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 저장된다른서버글, type 다른서버글 } from './helpers/remote-post.helper.js';
import { 다른서버답글찾기모킹 } from './helpers/remote-replies.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-DETAIL-011',
  name: '다른 서버 글 상세 화면 진입 시 "더 많은 답글 불러오는 중" 표시 뒤 "답글을 더 찾았습니다" 문구와 [보기] 버튼이 노출된다',
  precondition: ['일반 회원 로그인 상태', '답글이 1건 있는 다른 서버 공개 글', '다른 서버 답글 1건 응답 모킹'],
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
      풀기 = await 다른서버답글찾기모킹(page, 글, '답글있음');
      await verify('이 서버에 저장된 다른 서버 공개 글이 있다', 글.도메인.length > 0, true, { blocker: true });
    });

    await test.step('다른 서버 글 상세 화면 진입', async () => {
      if (!글) throw new Error('다른 서버 글이 없다');
      await 상세.번호로열기(글.계정, 글.번호);
      const 로딩 = await verify('"더 많은 답글 불러오는 중" 표시가 노출된다', await 나타났나(상세.답글불러오는중), true);
      const 찾음 = await verify('"답글을 더 찾았습니다" 문구가 노출된다', await 나타났나(상세.답글알림.getByText('답글을 더 찾았습니다')), true);
      const 보기 = await verify('[보기] 버튼이 노출된다', await 상세.답글알림버튼('보기').isVisible(), true);
      await verify('"더 많은 답글 불러오는 중" 표시 뒤 "답글을 더 찾았습니다" 문구와 [보기] 버튼이 노출된다', 로딩 && 찾음 && 보기, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
