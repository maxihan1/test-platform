import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정지우기, 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 신고조치확인화면 } from './pages/report-action.page.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-029',
  name: '조치 영역 [제한] 선택 시 경고 미리보기와 "중재 결정에 대한 추가적인 이유." 입력칸이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 신규 로컬 계정의 미해결 신고 상세'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 신고상세화면(page);
  let 번호: string | undefined;
  let 계정: 만든계정 | undefined;
  const 확인화면 = new 신고조치확인화면(page);

  try {
    await test.step('신규 계정 미해결 신고 생성', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      번호 = await 신고만들기(page, 계정.아이디);
      await 상세.열기(번호);
      await verify('신고 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), `신고 #${번호}`, { blocker: true });
    });

    await test.step('조치 영역 [제한] 선택', async () => {
      await 상세.누르고이동(상세.제한);
      await 확인화면.그려질때까지();
      const 확인1 = await verify('경고 미리보기가 노출된다', await 확인화면.경고미리보기.isVisible(), true);
      const 확인2 = await verify('"중재 결정에 대한 추가적인 이유." 입력칸이 노출된다', await 확인화면.추가이유칸.isVisible(), true);
      await verify('경고 미리보기와 "중재 결정에 대한 추가적인 이유." 입력칸이 노출된다', 확인1 && 확인2, true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
