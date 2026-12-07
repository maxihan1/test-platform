import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-018',
  name: '신고 상세 [참고사항] 입력칸에 2,001자 입력 시 입력칸에 2,000자까지만 들어간다',
  platforms: ['desktop', 'mobile'],
  techniques: ['경계값 분석'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 qa_user2 미해결 신고 상세'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().min(1).describe('참고사항 글자 수 — 2,001자 이상').default(2001),
  }),
  expected: z.object({
    한도: z.number().describe('참고사항 입력칸 최대 글자 수').default(2000),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 상세 = new 신고상세화면(page);
  let 번호: string | undefined;

  try {
    await test.step('미해결 신고 생성', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, 'qa_user2');
      await 상세.열기(번호);
      await verify('신고 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), `신고 #${번호}`, { blocker: true });
    });

    await test.step('[참고사항] 입력칸에 2,001자 입력', async () => {
      await 상세.참고사항쓰기('가'.repeat(params.글자수));
      await verify('입력칸에 2,000자까지만 들어간다', (await 상세.참고사항칸.inputValue()).length, expected.한도);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
