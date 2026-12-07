import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-049',
  name: '그 참고사항 [삭제] 선택 시 "중재 참고사항을 지웠습니다!" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 내가 남긴 qa_user2 참고사항'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  const 메모 = `자동 테스트 참고사항 ${고유이름('n')}`;
  let 번호 = '';

  try {
    await test.step('qa_user2 참고사항 남기기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 계정번호찾기(page, params.대상아이디);
      await 상세.열기(번호);
      await 상세.참고사항쓰기(메모);
      await 상세.참고사항제출();
      await verify('내가 남긴 참고사항이 표시된다', await 상세.참고사항(메모).isVisible(), true, { blocker: true });
    });

    await test.step('그 참고사항 [삭제] 선택', async () => {
      await 상세.참고사항삭제누르기(메모);
      await verify('"중재 참고사항을 지웠습니다!" 알림이 노출된다', await 상세.틀.알림.글('중재 참고사항을 지웠습니다!').isVisible(), true);
    });
  } finally {
    if (번호 !== '') await 상세.참고사항지우기(메모, 번호);
  }
});
