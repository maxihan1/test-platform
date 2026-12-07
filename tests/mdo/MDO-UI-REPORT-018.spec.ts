import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기, 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정게시물화면 } from './pages/account-statuses-reports-fed.page.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-REPORT-018',
  name: '신고 상세 버튼 반응',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 qa_user2 미해결 신고 상세'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 신고상세화면(page);
  const 게시물 = new 계정게시물화면(page);
  let 번호: string | undefined;
  let 대상번호 = '';

  try {
    await test.step('미해결 신고 생성', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      대상번호 = await 계정번호찾기(page, 'qa_user2');
      번호 = await 신고만들기(page, 'qa_user2');
      await 상세.열기(번호);
      await verify('신고 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), `신고 #${번호}`, { blocker: true });
    });

    await test.step('[신고에 더 추가하기] 선택', async () => {
      await 상세.신고에더추가하기누르기();
      await verify('신고된 계정의 [게시물] 화면으로 이동한다', 게시물.경로(), `/admin/accounts/${대상번호}/statuses`);
    });

    await test.step('[작업으로 건너뛰기] 선택', async () => {
      await 상세.열기(번호 ?? '');
      await 상세.작업으로건너뛰기누르기();
      const 주소 = await verify('주소 끝이 "#actions" 로 바뀐다', 상세.해시(), '#actions');
      const 조치 = await verify('조치 영역이 노출된다', await 상세.조치영역보임(), true);
      await verify('주소 끝이 "#actions" 로 바뀌고 조치 영역이 노출된다', 주소 && 조치, true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
