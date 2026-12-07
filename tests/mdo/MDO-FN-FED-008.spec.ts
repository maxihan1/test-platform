import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 도메인차단만들기, 도메인차단번호찾기, 도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 서버상세화면 } from './pages/instance-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-FED-008',
  name: '그 도메인 서버 상세 진입 시 [콘텐츠 정책]에 [내부 참고사항] · [공개적인 사유] · [정책] 표와 [도메인 차단 수정] · [도메인 차단 취소] 가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 도메인 차단'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 서버상세화면(page);
  const 도메인 = `${고유이름('rf')}.example`;
  let 차단번호: string | null = null;

  try {
    await test.step('그 도메인 서버 상세 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      차단번호 = await 도메인차단만들기(page, 도메인);
      await 상세.열기(도메인);
      await verify('그 도메인 서버 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), 도메인, { blocker: true });
      const 확인1 = await verify('[내부 참고사항] 줄이 노출된다', await 상세.내부참고사항.isVisible(), true);
      const 확인2 = await verify('[공개적인 사유] 줄이 노출된다', await 상세.공개적인사유.isVisible(), true);
      const 확인3 = await verify('[정책] 줄이 노출된다', await 상세.정책.isVisible(), true);
      const 확인4 = await verify('[도메인 차단 수정] 이 노출된다', await 상세.도메인차단수정.isVisible(), true);
      const 확인5 = await verify('[도메인 차단 취소] 가 노출된다', await 상세.도메인차단취소.isVisible(), true);
      await verify('[콘텐츠 정책]에 [내부 참고사항] · [공개적인 사유] · [정책] 표와 [도메인 차단 수정] · [도메인 차단 취소] 가 노출된다', 확인1 && 확인2 && 확인3 && 확인4 && 확인5, true);
    });
  } finally {
    차단번호 = await 도메인차단번호찾기(page, 도메인);
    if (차단번호 !== null) await 도메인차단지우기(page, 차단번호);
  }
});
