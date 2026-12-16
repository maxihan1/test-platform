import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-LOG-002',
  name: '기록 버튼 반응',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태', '기록 [아이템 흐름] 탭', '운영자 작업 표 2쪽'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('기록 화면 진입', async () => {
    await 화면.열기();
    await verify('기록 화면 [총 N건]이 노출된다', await 화면.총건수.isVisible(), true, { blocker: true });
  });
  await test.step('[아이템 흐름] 탭 선택', async () => {
    await 화면.탭선택('아이템 흐름');
    const 주소 = await verify('주소에 ?tab=items 가 붙는다', 화면.주소탭(), 'items');
    const 표 = await verify('아이템 흐름 표가 노출된다', await 화면.열이름('흐름').isVisible(), true);
    await verify('주소에 ?tab=items 가 붙고 아이템 흐름 표가 노출된다', 주소 && 표, true);
  });
  await test.step('[운영자 작업] 탭 선택', async () => {
    await 화면.탭선택('운영자 작업');
    await verify('운영자 작업 표가 노출된다', await 화면.열이름('운영자').isVisible(), true);
  });
  await test.step('운영자 작업 표 [다음] 버튼으로 2쪽 진입', async () => {
    await 화면.다음쪽();
    await 화면.쪽.쪽이될때까지(2);
  });
  await test.step('선택된 [운영자 작업] 탭 다시 선택', async () => {
    await 화면.선택된탭다시선택();
    await verify('쪽 표시가 "2 / N"으로 그대로 표시된다', (await 화면.쪽글()).replace(/\d+$/, 'N'), '2 / N');
  });
});
