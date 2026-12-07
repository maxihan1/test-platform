import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 새IP규칙화면 } from './pages/ip-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-033',
  name: '"IP"에 공백만 입력 후 [규칙 만들기] 선택 시 입력한 IP 의 IP 규칙이 만들어지지 않고 비웠을 때처럼 막힌다',
  platforms: ['desktop', 'mobile'],
  techniques: ['오류 추정'],
  precondition: ['Owner 계정 로그인 상태 · 새 IP 규칙 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 새규칙 = new 새IP규칙화면(page);

  await test.step('새 IP 규칙 만들기 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 새규칙.열기();
    await verify('[새 IP 규칙 만들기] 제목이 노출된다', ((await 새규칙.틀.제목.textContent()) ?? '').trim(), '새 IP 규칙 만들기', { blocker: true });
  });

  await test.step('"IP"에 공백만 입력 후 [규칙 만들기] 선택', async () => {
    await 새규칙.채우기('   ');
    await 새규칙.만들기누르기();
    const 안만듦 = await verify('입력한 IP 의 IP 규칙이 만들어지지 않는다', ((await 새규칙.틀.제목.textContent()) ?? '').trim(), '새 IP 규칙 만들기');
    const 막힘 = await verify('비웠을 때처럼 "내용을 입력해 주세요" 가 노출된다', await 새규칙.오류문구('내용을 입력해 주세요').isVisible(), true);
    await verify('입력한 IP 의 IP 규칙이 만들어지지 않고 비웠을 때처럼 막힌다', 안만듦 && 막힘, true);
  });
});
