import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-050',
  name: 'qa_user2 계정 상세 화면 진입 시 Owner 가 남긴 참고사항에 [삭제] 링크가 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태 · Owner 가 남긴 qa_user2 참고사항'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  const 메모 = `자동 테스트 참고사항 ${고유이름('n')}`;
  let 번호 = '';

  try {
    await test.step('Owner 계정으로 qa_user2 참고사항 남기기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 계정번호찾기(page, params.대상아이디);
      await 상세.열기(번호);
      await 상세.참고사항쓰기(메모);
      await 상세.참고사항제출();
      await verify('Owner 가 남긴 참고사항이 표시된다', await 상세.참고사항(메모).isVisible(), true, { blocker: true });
    });

    await test.step('qa_user2 계정 상세 화면 진입', async () => {
      await 로그인하기(page, params.modId, params.modPassword);
      await 상세.열기(번호);
      await 상세.참고사항(메모).waitFor();
      await verify('Owner 가 남긴 참고사항에 [삭제] 링크가 노출되지 않는다', await 상세.참고사항삭제보임(메모), false);
    });
  } finally {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    if (번호 !== '') {
      await 상세.열기(번호);
      await 상세.참고사항지우기(메모, 번호);
    }
  }
});
