import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 관계관리화면 } from './pages/relationships.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-RELMGMT-001',
  name: '필터 "관계" · "계정 상태" · "계정 활동" · "정렬"과 일괄 처리 버튼이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 관계 = new 관계관리화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('내 사용자명을 읽는다', (await 내사용자명(page)).length > 0, true, { blocker: true });
  });

  await test.step('/relationships 화면 진입', async () => {
    await 관계.열기();
    const 관계필터 = await verify('필터 "관계"가 노출된다', await 관계.필터제목('관계').isVisible(), true);
    const 상태 = await verify('필터 "계정 상태"가 노출된다', await 관계.필터제목('계정 상태').isVisible(), true);
    const 활동 = await verify('필터 "계정 활동"이 노출된다', await 관계.필터제목('계정 활동').isVisible(), true);
    const 정렬 = await verify('필터 "정렬"이 노출된다', await 관계.필터제목('정렬').isVisible(), true);
    const 일괄 = await verify('일괄 처리 버튼이 노출된다', await 관계.팔로우해제.isVisible(), true);
    await verify('필터 "관계" · "계정 상태" · "계정 활동" · "정렬"과 일괄 처리 버튼이 노출된다', 관계필터 && 상태 && 활동 && 정렬 && 일괄, true);
  });
});
