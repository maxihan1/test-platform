import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 새창로그인, 확인된계정만들기 } from './helpers/account-prep.helper.js';
import { 계정지우기, 신고해결 } from './helpers/admin-api.helper.js';
import { PNG만들기 } from './helpers/data-prep.helper.js';
import { 미디어글올리기, 신고보내기 } from './helpers/user-action.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름, type 만든계정 } from './helpers/signup.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-020',
  name: '신고 상세 진입 시 조치 영역에 [민감함으로 설정] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 미디어 게시물이 든 신규 계정 신고 상세'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 신고상세화면(page);
  let 계정: 만든계정 | undefined;
  let 번호: string | null = null;

  try {
    await test.step('미디어 게시물이 든 신규 계정 신고 생성', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 확인된계정만들기(page);
      const 창 = await 새창로그인(page, 계정.이메일, 계정.암호);
      let 글번호: string;
      try {
        글번호 = await 미디어글올리기(창, `미디어 글 ${고유이름('rfm')}`, PNG만들기());
      } finally {
        await 창.context().close();
      }
      번호 = (await 신고보내기(page, 계정.번호, '자동 테스트 신고', 글번호)).번호;
      await 상세.열기(번호 ?? '');
      await verify('신고 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), `신고 #${번호 ?? ''}`, { blocker: true });
    });

    await test.step('신고 상세 진입', async () => {
      await 상세.열기(번호 ?? '');
      await verify('조치 영역에 [민감함으로 설정] 버튼이 노출된다', await 상세.민감함으로설정.isVisible(), true);
    });
  } finally {
    if (번호 !== null) await 신고해결(page, 번호);
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
