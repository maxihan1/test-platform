import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 응답고치기 } from './helpers/mock.helper.js';
import { 글올리기상세 } from './helpers/post-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-CARD-002',
  name: '볼 수 없는 원글을 인용한 글 진입 시 원글 자리에 "게시물 사용 불가"가 노출된다',
  precondition: ['일반 회원 로그인 상태', '원글 사용 불가 인용 응답 모킹'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-CARD-002';
  let 원글: 올린글 | undefined;
  let 인용: 올린글 | undefined;
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 원글과 인용 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      원글 = await 글올리기(page, `${머리} 원글`, { 공개범위: 'public' });
      인용 = await 글올리기상세(page, { status: `${머리} 인용`, quoted_status_id: 원글.id });
      await verify('인용 글이 게시된다', 인용.id !== '', true, { blocker: true });
    });

    await test.step('볼 수 없는 원글을 인용한 글 진입', async () => {
      if (!인용) throw new Error('인용 글이 없다');
      풀기 = await 응답고치기(page, (주소, 메서드) => 메서드 === 'GET' && /^\/api\/v1\/statuses\/\d+$/.test(주소.pathname), (본문: Record<string, unknown>) => (본문.quote ? { ...본문, quote: { state: 'unauthorized', quoted_status: null } } : 본문));
      await 화면.열기(인용.url);
      await verify('원글 자리에 "게시물 사용 불가"가 노출된다', await 화면.문구('게시물 사용 불가').isVisible(), true);
    });
  } finally {
    if (풀기) await 풀기();
    if (인용) await 글지우기(page, 인용.id);
    if (원글) await 글지우기(page, 원글.id);
  }
});
