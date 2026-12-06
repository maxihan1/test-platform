import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';
import { 서버규칙화면 } from './pages/rules-reports-fed.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-011',
  name: '[콘텐츠가 한 개 이상의 서버 규칙을 위반합니다] 선택 시 서버 규칙 체크박스가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 서버 규칙 1건 · 케이스가 만든 qa_user2 미해결 신고 상세'],
  held: '보류 — 신고 상세 카테고리 [콘텐츠가 한 개 이상의 서버 규칙을 위반합니다] 를 세 번 눌러도 선택되지 않았다. 서버에 상시 규칙이 0건이고 "/api/v2/instance" 응답을 캐시(max-age=300)해 케이스가 만든 규칙이 신고 상세에 안 실림',
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 신고상세화면(page);
  let 번호: string | undefined;
  const 규칙 = new 서버규칙화면(page);
  const 규칙글 = `자동 테스트 규칙 ${고유이름('r')}`;

  try {
    await test.step('서버 규칙과 미해결 신고 생성', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 규칙.만들기(규칙글);
      await verify('케이스가 만든 서버 규칙이 노출된다', await 규칙.규칙글(규칙글).first().isVisible(), true, { blocker: true });
      번호 = await 신고만들기(page, 'qa_user2');
      await 상세.서버정보까지열기(번호);
      await verify('신고 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), `신고 #${번호}`, { blocker: true });
    });

    await test.step('[콘텐츠가 한 개 이상의 서버 규칙을 위반합니다] 선택', async () => {
      await 상세.카테고리선택('콘텐츠가 한 개 이상의 서버 규칙을 위반합니다');
      const 떴다 = await 상세.규칙체크박스(규칙글).waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('서버 규칙 체크박스가 노출된다', 떴다, true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
    await 규칙.지우기(규칙글);
  }
});
