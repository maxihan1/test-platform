import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 표식, type 올린글 } from './helpers/api.helper.js';
import { 응답고치기 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 저장된다른서버글, type 다른서버글 } from './helpers/remote-post.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-027',
  name: '차단한 도메인의 글을 인용한 글 진입 시 원글 자리에 "<도메인>을 차단했기 때문에 이 게시물은 숨겨졌습니다." 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태', '이 서버에 저장된 다른 서버 계정과 공개 글 1건', '인용한 글의 도메인 차단 응답 모킹'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 글보기화면(page);
  let 글: 다른서버글 | undefined;
  let 내글: 올린글 | undefined;
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 차단한 도메인의 글을 인용한 응답 모킹', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      const 원글 = await 저장된다른서버글(page);
      글 = 원글;
      내글 = await 글올리기(page, 표식('MDW-FN-ERROR-027'));
      const 번호 = 내글.id;
      풀기 = await 응답고치기<Record<string, unknown>>(page, (주소, 메서드) => 메서드 === 'GET' && 주소.pathname === `/api/v1/statuses/${번호}`, (본문) => ({ ...본문, quote: { state: 'blocked_domain', quoted_status: 원글.원문 } }));
      await verify('이 서버에 저장된 다른 서버 공개 글이 있다', 원글.도메인.length > 0, true, { blocker: true });
    });

    await test.step('차단한 도메인의 글을 인용한 글 진입', async () => {
      if (!글 || !내글) throw new Error('인용한 글이 없다');
      await 상세.열기(내글.url);
      const 떴다 = await 상세.문구(`${글.도메인}을 차단했기 때문에 이 게시물은 숨겨졌습니다.`).waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('원글 자리에 "<도메인>을 차단했기 때문에 이 게시물은 숨겨졌습니다." 문구가 노출된다', 떴다, true);
    });
  } finally {
    if (풀기) await 풀기();
    if (내글) await 글지우기(page, 내글.id);
  }
});
