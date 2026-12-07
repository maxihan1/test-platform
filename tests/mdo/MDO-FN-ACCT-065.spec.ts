import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-065',
  name: '[참고사항 남기기] 선택 후 뒤로 가기 시 입력한 계정 참고사항이 두 번 처리되지 않고 1건만 남는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · qa_user2 계정 상세 화면 · 신규 참고사항 입력'],
  techniques: ['오류 추정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({
    건수: z.number().describe('생긴 참고사항 수').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 상세 = new 계정상세화면(page);
  const 메모 = `자동 테스트 참고사항 ${고유이름('n')}`;
  let 번호 = '';
  try {
    await test.step('qa_user2 계정 상세 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 상세.열기(await 계정번호찾기(page, params.대상아이디));
      await verify('qa_user2 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), params.대상아이디, { blocker: true });
      번호 = 상세.번호();
      await 상세.참고사항쓰기(메모);
    });

    await test.step('[참고사항 남기기] 선택 후 뒤로 가기', async () => {
        await 상세.참고사항누른뒤뒤로가기();
        await 상세.열기(번호);
        await verify('입력한 계정 참고사항이 두 번 처리되지 않고 1건만 남는다', await 상세.참고사항(메모).count(), expected.건수);
    });

  } finally {
    if (번호 !== '') await 상세.참고사항지우기(메모, 번호);
  }
});
