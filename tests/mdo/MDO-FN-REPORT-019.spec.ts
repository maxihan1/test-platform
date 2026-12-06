import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정지우기, 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail-reports-fed.page.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-019',
  name: '조치 영역 [해결로 표시] 선택 시 신고가 해결되고 그 계정 상세에 처벌 기록이 생기지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 신규 로컬 계정 미해결 신고 상세'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 신고상세화면(page);
  let 번호: string | undefined;
  const 계정상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('미해결 신고 생성', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      번호 = await 신고만들기(page, 계정.아이디);
      await 계정상세.열기(계정.번호);
      await verify('신고 대상 계정에 처벌 기록이 없다', await 계정상세.처벌기록없음(), true, { blocker: true });
      await 상세.열기(번호);
      await verify('신고 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), `신고 #${번호}`, { blocker: true });
    });

    await test.step('조치 영역 [해결로 표시] 선택', async () => {
      await 상세.누르고이동(상세.조치해결로표시);
      await 상세.열기(번호 ?? '');
      const 해결 = await verify('신고가 해결된다', await 상세.항목값('상태'), '해결');
      await 계정상세.열기(계정?.번호 ?? '');
      const 그대로 = await verify('그 계정 상세에 처벌 기록이 없다', await 계정상세.처벌기록없음(), true);
      await verify('신고가 해결되고 그 계정 상세에 처벌 기록이 생기지 않는다', 해결 && 그대로, true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
