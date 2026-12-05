import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 리스트만들기화면 } from './pages/list-new.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LIST-002',
  name: '라디오 [팔로우 한 사용자 누구나에게] · [리스트의 구성원에게] · [모두 제외]와 [구성원을 홈에서 숨기기] · [만들기]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 만들기 = new 리스트만들기화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('내 사용자명을 읽는다', (await 내사용자명(page)).length > 0, true, { blocker: true });
  });

  await test.step('리스트 만들기 화면 진입', async () => {
    await 만들기.열기();
    const 누구나 = await verify('[팔로우 한 사용자 누구나에게] 선택지가 노출된다', await 만들기.선택지있나('팔로우 한 사용자 누구나에게'), true);
    const 구성원 = await verify('[리스트의 구성원에게] 선택지가 노출된다', await 만들기.선택지있나('리스트의 구성원에게'), true);
    const 제외 = await verify('[모두 제외] 선택지가 노출된다', await 만들기.선택지있나('모두 제외'), true);
    const 숨기기 = await verify('[구성원을 홈에서 숨기기]가 노출된다', await 만들기.홈에서숨기기.isVisible(), true);
    const 버튼 = await verify('[만들기] 버튼이 노출된다', await 만들기.만들기.isVisible(), true);
    await verify('라디오 [팔로우 한 사용자 누구나에게] · [리스트의 구성원에게] · [모두 제외]와 [구성원을 홈에서 숨기기] · [만들기]가 노출된다', 누구나 && 구성원 && 제외 && 숨기기 && 버튼, true);
  });
});
