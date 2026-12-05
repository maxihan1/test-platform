import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글, 표식 } from './helpers/api.helper.js';
import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 오류화면 } from './pages/error.page.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-022',
  name: '예상하지 못한 오류 응답 상태에서 글 좋아요 버튼 선택 시 "앗!" "예상하지 못한 에러가 발생했습니다." 알림이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 오류 = new 오류화면(page);
  const 머리 = 'MDW-FN-ERROR-022 좋아요 오류';
  let 글: 올린글 | undefined;
  let 내용 = '';
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      내용 = 표식(머리);
      글 = await 글올리기(page, 내용);
      await 홈.열기();
      await 홈.글들.글(내용).끌어오기();
      await verify('게시한 글이 [홈]에 노출된다', await 홈.글들.글(내용).좋아요.isVisible(), true, { blocker: true });
    });

    await test.step('예상하지 못한 오류 응답 상태에서 글 좋아요 버튼 선택', async () => {
      풀기 = await 응답바꾸기(page, (주소, 메서드) => 메서드 === 'POST' && /\/favourite$/.test(주소.pathname), { 끊기: true });
      await 홈.글들.글(내용).좋아요.click();
      const 떴다 = await 오류.알림띠('예상하지 못한 에러가 발생했습니다.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 문구 = await verify('"예상하지 못한 에러가 발생했습니다." 알림이 노출된다', 떴다, true);
      const 제목 = await verify('"앗!" 알림 제목이 노출된다', await 오류.알림띠제목('앗!').isVisible(), true);
      await verify('"앗!" "예상하지 못한 에러가 발생했습니다." 알림이 노출된다', 문구 && 제목, true);
    });
  } finally {
    if (풀기) await 풀기();
    if (글) await 글지우기(page, 글.id);
  }
});
