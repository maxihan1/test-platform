import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글, 표식 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글카드 } from './components/status.component.js';
import { 개인멘션화면 } from './pages/conversations.page.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-BOOST-011',
  name: '개인 멘션 글 부스트 아이콘이 비활성화되고 "부스트와 인용이 비활성화되었습니다"가 노출된다',
  precondition: ['개인 멘션 글이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 개인멘션화면(page);
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-UI-BOOST-011 개인 멘션';
  const 내용 = 표식(머리);
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 개인 멘션 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, `@qa_user2 ${내용}`, { 공개범위: 'direct' });
      await verify('개인 멘션 글이 게시된다', 글.id !== '', true, { blocker: true });
    });

    await test.step('[개인 멘션] 화면 진입 후 그 대화 선택', async () => {
      await 화면.열기();
      await 화면.대화기다리기(내용);
      await 화면.대화문구(내용, 내용).click();
      await 글화면.그려질때까지();
      const 단추 = 글화면.카드버튼(new 글카드(글화면.본문), '부스트와 인용이 비활성화되었습니다');
      const 막힘 = await verify('개인 멘션 글 부스트 아이콘이 비활성화된다', await 단추.isDisabled({ timeout: 5_000 }).catch(() => false), true);
      const 안내 = await verify('"부스트와 인용이 비활성화되었습니다"가 노출된다', await 단추.isVisible(), true);
      await verify('개인 멘션 글 부스트 아이콘이 비활성화되고 "부스트와 인용이 비활성화되었습니다"가 노출된다', 막힘 && 안내, true);
    });
  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
