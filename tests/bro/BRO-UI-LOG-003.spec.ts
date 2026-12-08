import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-LOG-003',
  name: '탭 [운영자 작업](선택됨) · [아이템 흐름] · [종류] · [검색] · [총 N건] · 쪽 넘기기 · 안내 "최근 것부터. 아이템 흐름은 운영툴이 보낸 우편의 지급 · 게임에서 받은 것 · 회수한 것입니다."가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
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
    const 운영자탭 = await verify('[운영자 작업] 탭이 선택된 채 노출된다', await 화면.운영자작업탭.getAttribute('aria-selected'), 'true');
    const 흐름탭 = await verify('[아이템 흐름] 탭이 노출된다', await 화면.아이템흐름탭.isVisible(), true);
    const 종류 = await verify('[종류] 선택 상자가 노출된다', await 화면.종류상자.isVisible(), true);
    const 검색 = await verify('[검색] 입력칸이 노출된다', await 화면.검색칸.isVisible(), true);
    const 총 = await verify('[총 N건]이 노출된다', await 화면.총건수.isVisible(), true);
    const 쪽 = await verify('쪽 넘기기가 노출된다', await 화면.쪽.막대.isVisible(), true);
    const 안내 = await verify('안내 "최근 것부터. 아이템 흐름은 운영툴이 보낸 우편의 지급 · 게임에서 받은 것 · 회수한 것입니다."가 노출된다', await 화면.안내.isVisible(), true);
    await verify('탭 [운영자 작업](선택됨) · [아이템 흐름] · [종류] · [검색] · [총 N건] · 쪽 넘기기 · 안내 "최근 것부터. 아이템 흐름은 운영툴이 보낸 우편의 지급 · 게임에서 받은 것 · 회수한 것입니다."가 노출된다', 운영자탭 && 흐름탭 && 종류 && 검색 && 총 && 쪽 && 안내, true);
  });
});
