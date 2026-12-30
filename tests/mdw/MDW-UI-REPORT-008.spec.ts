import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 저장된다른서버글, type 다른서버글 } from './helpers/remote-post.helper.js';
import { 신고창 } from './pages/report.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-REPORT-008',
  name: '"이 계정은 다른 서버에 있습니다. 익명화 된 사본을 해당 서버에도 전송할까요?" 문구와 "<도메인>에 전달" 체크박스가 노출된다',
  precondition: ['일반 회원 로그인 상태', '이 서버에 저장된 다른 서버 계정과 공개 글 1건'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 신고 = new 신고창(page);
  let 글: 다른서버글 | undefined;

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    글 = await 저장된다른서버글(page);
    await verify('이 서버에 저장된 다른 서버 공개 글이 있다', 글.도메인.length > 0, true, { blocker: true });
  });

  await test.step('다른 서버 계정 신고 창에서 추가 정보 단계 진입', async () => {
    if (!글) throw new Error('다른 서버 글이 없다');
    await 신고.프로필메뉴에서열기(글.계정);
    await 신고.추가정보단계까지();
    const 문구 = await verify('"이 계정은 다른 서버에 있습니다. 익명화 된 사본을 해당 서버에도 전송할까요?" 문구가 노출된다', await 신고.다른서버안내글(), '이 계정은 다른 서버에 있습니다. 익명화 된 사본을 해당 서버에도 전송할까요?');
    const 전달 = await verify('"<도메인>에 전달" 체크박스가 노출된다', await 신고.전달칸(글.도메인).isVisible(), true);
    await verify('"이 계정은 다른 서버에 있습니다. 익명화 된 사본을 해당 서버에도 전송할까요?" 문구와 "<도메인>에 전달" 체크박스가 노출된다', 문구 && 전달, true);
  });
});
