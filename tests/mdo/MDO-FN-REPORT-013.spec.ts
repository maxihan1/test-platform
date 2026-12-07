import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 새창로그인, 확인된계정만들기 } from './helpers/account-prep.helper.js';
import { 계정번호찾기, 계정지우기, 신고해결 } from './helpers/admin-api.helper.js';
import { 글자채우기 } from './helpers/data-prep.helper.js';
import { 신고보내기 } from './helpers/user-action.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { type 만든계정 } from './helpers/signup.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-013',
  name: '그 신고 상세 진입 시 신고자 사유 1,000자가 모두 표시된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['경계값 분석'],
  precondition: ['Owner 계정 로그인 상태 · 신규 로컬 계정이 1,000자 사유로 낸 신고'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    사유글자수: z.number().int().min(1).describe('신고 사유 글자 수 — 30자 이상 1,000자 이하').default(1000),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 신고상세화면(page);
  const 사유 = 글자채우기('rfr', params.사유글자수);
  let 계정: 만든계정 | undefined;
  let 번호: string | null = null;

  try {
    await test.step('신규 로컬 계정의 1,000자 사유 신고 생성', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 확인된계정만들기(page);
      const 대상번호 = await 계정번호찾기(page, 'qa_user2');
      const 창 = await 새창로그인(page, 계정.이메일, 계정.암호);
      try {
        번호 = (await 신고보내기(창, 대상번호, 사유)).번호;
      } finally {
        await 창.context().close();
      }
      await verify('신규 로컬 계정의 신고가 만들어진다', 번호 !== null, true, { blocker: true });
    });

    await test.step('그 신고 상세 진입', async () => {
      await 상세.열기(번호 ?? '');
      await verify('신고 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), `신고 #${번호 ?? ''}`, { blocker: true });
      await verify('신고자 사유 1,000자가 모두 표시된다', await 상세.글자(사유).isVisible(), true);
    });
  } finally {
    if (번호 !== null) await 신고해결(page, 번호);
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
