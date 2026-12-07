import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-LOG-006',
  name: '[종류] 선택지 [전체] · [지급] · [수령] · [회수] · [검색] 안내 글 "캐릭터 · 아이템" · 표 열 [시각] · [흐름] · [캐릭터] · [아이템 · 재화] · [수량] · [재화] · [지급 번호] · [누가]가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    선택지: z.string().describe('종류 선택지').default('전체, 지급, 수령, 회수'),
    안내글: z.string().describe('검색 칸 안내 글').default('캐릭터 · 아이템'),
    열이름: z.string().describe('아이템 흐름 표 열 이름').default('시각, 흐름, 캐릭터, 아이템 · 재화, 수량, 재화, 지급 번호, 누가'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('기록 화면 [아이템 흐름] 탭 진입', async () => {
    await 화면.조건열기({ tab: 'items' });
    const 선택지 = await verify('[종류] 선택지 [전체] · [지급] · [수령] · [회수]가 노출된다', await 화면.선택지글(), expected.선택지);
    const 안내 = await verify('[검색] 안내 글 "캐릭터 · 아이템"이 노출된다', await 화면.검색칸.getAttribute('placeholder'), expected.안내글);
    const 열 = await verify('표 열 [시각] · [흐름] · [캐릭터] · [아이템 · 재화] · [수량] · [재화] · [지급 번호] · [누가]가 노출된다', await 화면.열이름글(), expected.열이름);
    await verify('[종류] 선택지 [전체] · [지급] · [수령] · [회수] · [검색] 안내 글 "캐릭터 · 아이템" · 표 열 [시각] · [흐름] · [캐릭터] · [아이템 · 재화] · [수량] · [재화] · [지급 번호] · [누가]가 노출된다', 선택지 && 안내 && 열, true);
  });
});
