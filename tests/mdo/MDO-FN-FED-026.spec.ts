import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 도메인차단추가화면 } from './pages/domain-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-FED-026',
  name: '"도메인"에 공백만 입력 후 [차단 추가] 선택 시 입력한 도메인의 도메인 차단이 만들어지지 않고 비웠을 때처럼 막힌다',
  platforms: ['desktop', 'mobile'],
  techniques: ['오류 추정'],
  precondition: ['Owner 계정 로그인 상태 · 도메인 차단 추가 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 추가 = new 도메인차단추가화면(page);

  await test.step('새로운 도메인 차단 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 추가.열기();
    await verify('[새로운 도메인 차단] 제목이 노출된다', ((await 추가.틀.제목.textContent()) ?? '').trim(), '새로운 도메인 차단', { blocker: true });
  });

  await test.step('"도메인"에 공백만 입력 후 [차단 추가] 선택', async () => {
    await 추가.채우기('   ');
    await 추가.차단추가누르기();
    const 안만듦 = await verify('입력한 도메인의 도메인 차단이 만들어지지 않는다', ((await 추가.틀.제목.textContent()) ?? '').trim(), '새로운 도메인 차단');
    const 오류 = await verify('비웠을 때처럼 [도메인] 오류가 노출된다', await 추가.도메인오류있나(), true);
    await verify('입력한 도메인의 도메인 차단이 만들어지지 않고 비웠을 때처럼 막힌다', 안만듦 && 오류, true);
  });
});
