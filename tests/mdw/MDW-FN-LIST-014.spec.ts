import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 리스트번호찾기 } from './helpers/list-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 리스트화면 } from './pages/list.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-014',
  name: '두 번째 사용자 리스트 주소 진입 시 리스트 "사진" 이름과 글이 노출되지 않고 "요청하신 페이지를 찾을 수 없습니다. 주소창에 적힌 URL이 확실히 맞나요?" 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 리스트 = new 리스트화면(page);
  let 번호 = '';

  await test.step('두 번째 사용자 리스트 번호 찾기 후 일반 회원 로그인', async () => {
    const 둘째 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
    try {
      번호 = await 리스트번호찾기(둘째, '사진');
    } finally {
      await 둘째.context().close();
    }
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('두 번째 사용자 리스트 "사진" 번호를 찾는다', 번호.length > 0, true, { blocker: true });
  });

  await test.step('두 번째 사용자 리스트 주소 진입', async () => {
    await 리스트.열어보기(번호);
    const 안내 = await verify('"요청하신 페이지를 찾을 수 없습니다. 주소창에 적힌 URL이 확실히 맞나요?" 안내가 노출된다', await 나타났나(리스트.없음안내), true);
    const 이름 = await verify('리스트 "사진" 이름이 노출되지 않는다', await 리스트.문구('사진').isVisible(), false);
    const 글 = await verify('리스트 글이 노출되지 않는다', await 리스트.글들.모두.first().isVisible(), false);
    await verify('리스트 "사진" 이름과 글이 노출되지 않고 "요청하신 페이지를 찾을 수 없습니다. 주소창에 적힌 URL이 확실히 맞나요?" 문구가 노출된다', 안내 && 이름 && 글, true);
  });
});
