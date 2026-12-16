import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-022',
  name: '기록 화면 아이템 흐름 검색 칸에 "qa_player2" 입력 시 표 [캐릭터] 칸이 모두 qa_player2 로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    검색어: z.string().describe('검색어 — 아이템 흐름이 있는 캐릭터 이름').default('qa_player2'),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('기록 화면 [아이템 흐름] 탭 진입', async () => {
    await 화면.조건열기({ tab: 'items' });
    await verify('아이템 흐름 표가 노출된다', await 화면.열이름('흐름').isVisible(), true, { blocker: true });
  });
  await test.step('아이템 흐름 검색 칸에 "qa_player2" 입력', async () => {
    await 화면.검색(params.검색어);
    await verify('표 [캐릭터] 칸이 모두 qa_player2 로 표시된다', [...new Set((await 화면.열글('캐릭터')).map((t) => t.replace(/\s*#\d+$/, '')))].join(', '), params.검색어);
  });
});
