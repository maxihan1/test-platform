import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 저장된다른서버글, type 다른서버글 } from './helpers/remote-post.helper.js';
import { 팔로워목록화면 } from './pages/follow-list.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFILE-017',
  name: '"이 프로필의 팔로워 목록은 일부 누락되었을 수 있습니다." 문구와 "<도메인>에서 더 많은 팔로워 보기" 링크가 노출된다',
  precondition: ['일반 회원 로그인 상태', '이 서버에 저장된 다른 서버 계정과 공개 글 1건'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 팔로워목록화면(page);
  let 글: 다른서버글 | undefined;

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    글 = await 저장된다른서버글(page);
    await verify('이 서버에 저장된 다른 서버 공개 글이 있다', 글.도메인.length > 0, true, { blocker: true });
  });

  await test.step('다른 서버 계정 팔로워 목록 진입', async () => {
    if (!글) throw new Error('다른 서버 글이 없다');
    await 화면.다른서버팔로워열기(글.계정);
    const 문구 = await verify('"이 프로필의 팔로워 목록은 일부 누락되었을 수 있습니다." 문구가 노출된다', await 화면.누락안내글(), '이 프로필의 팔로워 목록은 일부 누락되었을 수 있습니다.');
    const 링크 = await verify('"<도메인>에서 더 많은 팔로워 보기" 링크가 노출된다', await 화면.더많은팔로워글(), `${글.도메인}에서 더 많은 팔로워 보기`);
    await verify('"이 프로필의 팔로워 목록은 일부 누락되었을 수 있습니다." 문구와 "<도메인>에서 더 많은 팔로워 보기" 링크가 노출된다', 문구 && 링크, true);
  });
});
