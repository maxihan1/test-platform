import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 리스트수 } from './helpers/list-data.helper.js';
import { 리스트목록화면 } from './pages/lists.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-001',
  name: '리스트 없는 계정의 [리스트] 화면 진입 시 "아직 아무 리스트도 없습니다."와 "새 리스트를 만들어 홈 피드를 정리하세요" 문구가 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 리스트목록화면(page);

  await test.step('신규 가입 계정 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('만든 리스트가 0건이다', await 리스트수(page, ''), 0, { blocker: true });
  });

  await test.step('[리스트] 화면 진입', async () => {
    await 목록.열기();
    const 없음 = await verify('"아직 아무 리스트도 없습니다." 문구가 노출된다', await 목록.문구('아직 아무 리스트도 없습니다.').isVisible(), true);
    const 안내 = await verify('"새 리스트를 만들어 홈 피드를 정리하세요" 문구가 노출된다', await 목록.문구('새 리스트를 만들어 홈 피드를 정리하세요').isVisible(), true);
    await verify('"아직 아무 리스트도 없습니다."와 "새 리스트를 만들어 홈 피드를 정리하세요" 문구가 노출된다', 없음 && 안내, true);
  });
});
