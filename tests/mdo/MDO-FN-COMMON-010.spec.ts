import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-COMMON-010',
  name: '[참고사항]을 비우고 [참고사항 남기기] 선택 시 참고사항이 만들어지지 않고 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · qa_user2 계정 상세 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정상세화면(page);
  let 앞개수 = 0;

  await test.step('qa_user2 계정 상세 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기(await 계정번호찾기(page, params.대상아이디));
    await verify('[참고사항 남기기] 버튼이 노출된다', await 화면.참고사항남기기.isVisible(), true, { blocker: true });
    앞개수 = await 화면.삭제링크들.count();
  });

  await test.step('[참고사항]을 비우고 [참고사항 남기기] 선택', async () => {
    await 화면.참고사항쓰기('');
    await 화면.참고사항제출();
    const 오류 = await verify('오류 알림이 노출된다', await 화면.틀.알림.오류.isVisible(), true);
    const 그대로 = await verify('참고사항이 만들어지지 않는다', await 화면.삭제링크들.count(), 앞개수);
    await verify('참고사항이 만들어지지 않고 오류가 노출된다', 오류 && 그대로, true);
  });
});
