import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기, 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-010',
  name: '[대기 중] 목록에서 승인 대기 계정 체크 후 [거부] 선택 시 그 계정이 계정 목록 검색 결과에 표시되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 승인 대기 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    남은줄수: z.number().describe('거부한 계정의 검색 결과 줄 수').default(0),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정목록화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('승인 대기 계정 준비 후 [대기 중] 목록 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page, { 승인대기: true });
      await 화면.대기목록열기();
      await verify('승인 대기 계정 줄이 노출된다', await 화면.표.줄(`@${계정.아이디}`).isVisible(), true, { blocker: true });
    });

    await test.step('[대기 중] 목록에서 승인 대기 계정 체크 후 [거부] 선택', async () => {
      const 아이디 = 계정?.아이디 ?? '';
      await 화면.표.줄체크(`@${아이디}`).check();
      await 확인창답하기(page, true);
      await 화면.표.버튼누르기('거부');
      await 화면.열기('?origin=local');
      await 화면.아이디검색(아이디);
      await 화면.틀.제목.waitFor();
      await 화면.줄없어질때까지(`@${아이디}`, 10_000);
      await verify('그 계정이 계정 목록 검색 결과에 표시되지 않는다', await 화면.표.줄(`@${아이디}`).count(), expected.남은줄수);
    });
  } finally {
    if (계정 !== undefined) {
      const 남은번호 = await 계정번호찾기(page, 계정.아이디).catch(() => null);
      if (남은번호 !== null) await 계정지우기(page, 남은번호);
    }
  }
});
