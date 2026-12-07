import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { API } from './helpers/api.helper.js';
import { 컬렉션만들기화면 } from './pages/collection-new.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COLLECT-004',
  name: '계정 25개를 넣은 컬렉션 만들기 화면에서 계정 하나 더 추가 시도 시 계정이 추가되지 않고 "계정 25/25개"가 유지된다',
  precondition: ['계정 25개를 넣은 컬렉션 만들기 화면'],
  techniques: ['경계값 분석'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 만들기 = new 컬렉션만들기화면(page);
  const 후보들: string[] = [];

  await test.step('일반 회원 로그인 후 추가할 수 있는 계정 찾기', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    const 계정들 = (await API(page, 'GET', '/api/v1/directory?local=true&limit=80')) as { username: string; locked: boolean }[];
    for (const 계정 of 계정들) if (!계정.locked) 후보들.push(계정.username);
    await verify('추가할 수 있는 계정이 26개 이상 있다', 후보들.length >= 26, true, { blocker: true });
  });

  await test.step('계정 25개를 넣은 컬렉션 만들기 화면 준비', async () => {
    await 만들기.열기();
    for (const 사용자명 of 후보들.slice(0, 25)) await 만들기.계정추가(사용자명, 사용자명);
    await verify('컬렉션에 계정 25개가 들어간다', await 만들기.문구('계정 25/25개').isVisible(), true, { blocker: true });
  });

  await test.step('계정 하나 더 추가 시도', async () => {
    const 다음 = 후보들[25] ?? '';
    await 만들기.계정검색(다음, 다음);
    await 만들기.후보눌러보기(다음);
    await 만들기.후보창닫기();
    const 안들어감 = await verify('26번째 계정이 컬렉션 계정 목록에 추가되지 않는다', await 만들기.추가된계정(다음).isVisible(), false);
    const 넘지않음 = await verify('"계정 26/" 문구가 노출되지 않는다', await 만들기.문구('계정 26/').isVisible(), false);
    await verify('계정이 추가되지 않고 "계정 25/25개"가 유지된다', 안들어감 && 넘지않음, true);
  });
});
