import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-REPORT-007',
  name: '[신고 시각] · [신고자] · [상태] · [할당된 중재자] "아무도 없음" · [나에게 할당하기] 가 노출되고 [업데이트 시각]은 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 qa_user2 미해결 신고 상세'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    신고대상: z.string().min(1).describe('신고할 계정 아이디').default('qa_user2'),
  }),
  expected: z.object({
    중재자없음문구: z.string().describe('할당된 중재자가 없을 때 문구').default('아무도 없음'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 신고상세화면(page);
  let 번호: string | undefined;

  try {
    await test.step('신고 상세 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, params.신고대상);
      await 화면.열기(번호);
      await verify('신고 상세 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', `신고 #${번호}`, { blocker: true });
      await verify('[신고 시각] 항목이 노출된다', await 화면.항목이름('신고 시각').isVisible(), true);
      await verify('[신고자] 항목이 노출된다', await 화면.항목이름('신고자').isVisible(), true);
      await verify('[상태] 항목이 노출된다', await 화면.항목이름('상태').isVisible(), true);
      await verify('[할당된 중재자] 항목이 노출된다', await 화면.항목이름('할당된 중재자').isVisible(), true);
      await verify('할당된 중재자에 "아무도 없음" 문구가 노출된다', await 화면.글자(expected.중재자없음문구).isVisible(), true);
      await verify('[나에게 할당하기] 링크가 노출된다', await 화면.나에게할당하기.isVisible(), true);
      const 업데이트시각수 = await 화면.항목이름('업데이트 시각').count();
      await verify('[업데이트 시각] 항목이 노출되지 않는다', 업데이트시각수, 0);
      const 모두보임 = (await Promise.all(['신고 시각', '신고자', '상태', '할당된 중재자'].map((이름) => 화면.항목이름(이름).isVisible()))).every(Boolean) && (await 화면.나에게할당하기.isVisible()) && (await 화면.글자(expected.중재자없음문구).isVisible());
      await verify('[신고 시각] · [신고자] · [상태] · [할당된 중재자] "아무도 없음" · [나에게 할당하기] 가 노출되고 [업데이트 시각]은 노출되지 않는다', 모두보임 && 업데이트시각수 === 0, true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
