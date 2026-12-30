import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 피드에서굴려찾기 } from './helpers/feed.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 다른서버글찾기, type 다른서버글 } from './helpers/remote-post.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-026',
  name: '[원본 페이지 열기] · "<글쓴이 서버 도메인> 도메인 차단" 항목이 노출된다',
  precondition: ['일반 회원 로그인 상태', '다른 서버에서 온 공개 글 1건 이상'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 피드 = new 실시간피드화면(page);
  let 글: 다른서버글 | undefined;

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    글 = await 다른서버글찾기(page);
    await verify('다른 서버에서 온 공개 글이 있다', 글.도메인.length > 0, true, { blocker: true });
  });

  await test.step('다른 서버 글 [자세히] 메뉴 선택', async () => {
    if (!글) throw new Error('다른 서버 글이 없다');
    await 피드.다른서버열기();
    if (!(await 피드에서굴려찾기(page, 피드.글들.글(`@${글.계정}`).답장))) throw new Error('[실시간 피드]에서 다른 서버 글을 못 찾았다');
    await 피드.글메뉴열기(`@${글.계정}`);
    const 원본 = await verify('[원본 페이지 열기] 항목이 노출된다', await 피드.메뉴목록.항목('원본 페이지 열기').isVisible(), true);
    const 차단 = await verify('"<글쓴이 서버 도메인> 도메인 차단" 항목이 노출된다', await 피드.메뉴목록.항목(`${글.도메인} 도메인 차단`).isVisible(), true);
    await verify('[원본 페이지 열기] · "<글쓴이 서버 도메인> 도메인 차단" 항목이 노출된다', 원본 && 차단, true);
  });
});
