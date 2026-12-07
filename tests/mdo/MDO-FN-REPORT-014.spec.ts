import { defineCase, test, verify } from '@platform/kit';
import type { Page } from '@playwright/test';
import { z } from 'zod';

import { 새창로그인, 확인된계정만들기 } from './helpers/account-prep.helper.js';
import { 계정번호찾기, 계정지우기, 관리토큰받기, 신고해결 } from './helpers/admin-api.helper.js';
import { 글자채우기 } from './helpers/data-prep.helper.js';
import { 신고보내기 } from './helpers/user-action.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail-reports-fed.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-014',
  name: '1,001자 사유로 신고 API 요청 시 신고가 만들어지지 않고 오류 응답이 반환된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['경계값 분석'],
  precondition: ['Owner 계정 로그인 상태 · 신규 로컬 계정 토큰'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    사유글자수: z.number().int().min(1).describe('신고 사유 글자 수 — 1,001자 이상').default(1001),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 계정화면 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;
  let 창: Page | undefined;
  let 대상번호 = '';
  let 번호: string | null = null;

  try {
    await test.step('신규 로컬 계정 토큰 발급', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 확인된계정만들기(page);
      대상번호 = await 계정번호찾기(page, 'qa_user2');
      창 = await 새창로그인(page, 계정.이메일, 계정.암호);
      await verify('신규 로컬 계정 토큰이 발급된다', (await 관리토큰받기(창)).length > 0, true, { blocker: true });
    });

    await test.step('1,001자 사유로 신고 API 요청', async () => {
      const 결과 = await 신고보내기(창 as Page, 대상번호, 글자채우기('rfr', params.사유글자수));
      번호 = 결과.번호;
      await 계정화면.열기(계정?.번호 ?? '');
      const 안만듦 = await verify('신고가 만들어지지 않는다', await 계정화면.카운터값('이 계정에서 제출된 신고'), '0');
      const 오류 = await verify('오류 응답이 반환된다', 결과.상태 >= 400 && 결과.상태 < 500, true);
      await verify('신고가 만들어지지 않고 오류 응답이 반환된다', 안만듦 && 오류, true);
    });
  } finally {
    if (창 !== undefined) await 창.context().close();
    if (번호 !== null) await 신고해결(page, 번호);
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
