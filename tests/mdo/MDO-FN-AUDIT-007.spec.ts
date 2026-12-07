import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 조치화면 } from './pages/account-action.page.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 감사로그화면 } from './pages/action-logs.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-AUDIT-007',
  name: '그 계정에 [커스텀 경고] 문구를 넣어 [경고 보내기] 조치 뒤 감사 로그 진입 시 그 계정 경고 기록이 감사 로그에 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 신규 로컬 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    경고문구: z.string().min(1).describe('커스텀 경고 문구 — 아무 글자').default('자동 테스트 커스텀 경고'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  const 조치 = new 조치화면(page);
  const 로그 = new 감사로그화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 상세.열기(계정.번호);
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('그 계정에 [커스텀 경고] 문구를 넣어 [경고 보내기] 조치 뒤 감사 로그 진입', async () => {
      const 아이디 = 계정?.아이디 ?? '';
      await 조치.열기(계정?.번호 ?? '', 'none');
      await 조치.유형고르기('경고 보내기');
      await 조치.알림끄기();
      await 조치.커스텀경고쓰기(params.경고문구);
      await 조치.제출();
      await 로그.열기();
      await verify('그 계정 경고 기록이 감사 로그에 표시된다', await 로그.기록(new RegExp(`${아이디}.*경고|경고.*${아이디}`)).first().isVisible(), true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
