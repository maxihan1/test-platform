import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 신고창 } from './pages/report.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-REPORT-008',
  name: '신고 제출 응답 실패 상태에서 [신고하기] 선택 시 "신고를 제출할 수 없습니다" · "네트워크 연결을 확인하고 다시 시도해주세요." 문구가 노출된다',
  precondition: ['컬렉션 신고 마지막 단계'],
  techniques: ['동등 분할'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 신고 = new 신고창(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('두 번째 사용자 로그인 후 컬렉션 신고 마지막 단계 진입', async () => {
      await 로그인하기(page, params.user2Id, params.user2Password);
      await 신고.컬렉션에서열기('qa_user1', '좋아하는 사진가');
      await 신고.분류선택('스팸입니다');
      await 신고.다음으로();
      await verify('추가 정보 입력칸이 노출된다', await 신고.추가정보.isVisible(), true, { blocker: true });
    });

    await test.step('신고 제출 응답 실패 상태에서 [신고하기] 선택', async () => {
      풀기 = await 응답바꾸기(page, (주소, 메서드) => 메서드 === 'POST' && 주소.pathname.includes('report'), { 끊기: true });
      await 신고.신고하기선택();
      const 떴다 = await 신고.제출실패.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 실패 = await verify('"신고를 제출할 수 없습니다" 문구가 노출된다', 떴다, true);
      const 안내 = await verify('"네트워크 연결을 확인하고 다시 시도해주세요." 문구가 노출된다', await 신고.네트워크안내.isVisible(), true);
      await verify('"신고를 제출할 수 없습니다" · "네트워크 연결을 확인하고 다시 시도해주세요." 문구가 노출된다', 실패 && 안내, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
