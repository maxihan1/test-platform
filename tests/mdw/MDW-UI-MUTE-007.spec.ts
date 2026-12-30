import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 저장된다른서버글, type 다른서버글 } from './helpers/remote-post.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-MUTE-007',
  name: '차단 창에 "우리는 <도메인> 서버가 당신의 결정을 존중해 주길 부탁할 것입니다."로 시작하는 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태', '이 서버에 저장된 다른 서버 계정과 공개 글 1건'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);
  let 글: 다른서버글 | undefined;

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    글 = await 저장된다른서버글(page);
    await verify('이 서버에 저장된 다른 서버 공개 글이 있다', 글.도메인.length > 0, true, { blocker: true });
  });

  await test.step('다른 서버 계정 [계정 차단] 선택', async () => {
    if (!글) throw new Error('다른 서버 글이 없다');
    await 화면.열기(글.계정);
    await 화면.메뉴로확인창열기('계정 차단');
    await verify('차단 창에 "우리는 <도메인> 서버가 당신의 결정을 존중해 주길 부탁할 것입니다."로 시작하는 문구가 노출된다', await 화면.창문구글('당신의 결정을 존중해 주길'), `우리는 ${글.도메인} 서버가 당신의 결정을 존중해 주길 부탁할 것입니다.`);
  });
});
