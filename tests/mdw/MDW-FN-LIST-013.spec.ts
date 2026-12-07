import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 리스트번호찾기 } from './helpers/list-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 리스트화면 } from './pages/list.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-013',
  name: '비로그인으로 일반 회원 리스트 주소 진입 시 리스트 이름과 글이 노출되지 않고 로그인 안내가 노출된다',
  precondition: ['비로그인 상태'],
  techniques: ['오류 추정'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 리스트 = new 리스트화면(page);
  let 번호 = '';

  await test.step('일반 회원 리스트 번호 찾기', async () => {
    const 회원 = await 다른계정새창(page, params.userId, params.userPassword, true);
    try {
      번호 = await 리스트번호찾기(회원, '개발 소식');
    } finally {
      await 회원.context().close();
    }
    await verify('일반 회원 리스트 "개발 소식" 번호를 찾는다', 번호.length > 0, true, { blocker: true });
  });

  await test.step('일반 회원 리스트 주소 진입', async () => {
    await 한국어화면(page);
    await 리스트.열어보기(번호);
    const 안내 = await verify('로그인 안내가 노출된다', await 나타났나(리스트.로그인안내), true);
    const 이름 = await verify('리스트 이름이 노출되지 않는다', await 리스트.문구('개발 소식').isVisible(), false);
    const 글 = await verify('리스트 글이 노출되지 않는다', await 리스트.글들.모두.first().isVisible(), false);
    await verify('리스트 이름과 글이 노출되지 않고 로그인 안내가 노출된다', 안내 && 이름 && 글, true);
  });
});
