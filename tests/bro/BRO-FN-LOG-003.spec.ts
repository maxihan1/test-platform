import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-003',
  name: '기록 화면 운영자 작업 검색 칸에 "qa_player2" 입력 상태에서 [아이템 흐름] 탭 선택 시 검색 칸에 "qa_player2"가 남고 아이템 흐름 줄의 캐릭터가 qa_player2 로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 작업 검색 칸에 "qa_player2"'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    검색어: z.string().describe('검색할 캐릭터 이름 — 아이템 흐름이 있는 캐릭터').default('qa_player2'),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('기록 화면 운영자 작업 검색 칸에 검색어 입력', async () => {
    await 화면.열기();
    await 화면.검색(params.검색어);
    await verify('검색 칸에 검색어가 표시된다', await 화면.검색칸.inputValue(), params.검색어, { blocker: true });
  });
  await test.step('[아이템 흐름] 탭 선택', async () => {
    await 화면.탭선택('아이템 흐름');
    const 남음 = await verify('검색 칸에 "qa_player2"가 남는다', await 화면.검색칸.inputValue(), params.검색어);
    const 캐릭터 = await verify('아이템 흐름 줄의 캐릭터가 qa_player2 로 표시된다', [...new Set((await 화면.열글('캐릭터')).map((t) => t.replace(/\s*#\d+$/, '')))].join(', '), params.검색어);
    await verify('검색 칸에 "qa_player2"가 남고 아이템 흐름 줄의 캐릭터가 qa_player2 로 표시된다', 남음 && 캐릭터, true);
  });
});
