import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { PNG만들기 } from './helpers/data-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정브랜딩화면 } from './pages/settings-branding.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-SETTING-009',
  name: '[파비콘]에 PNG 파일 업로드 후 저장 시 "정상적으로 변경되었습니다!" 알림과 [업로드한 파일 삭제] 링크가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 설정 브랜딩 탭'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    성공문구: z.string().describe('저장 성공 알림').default('정상적으로 변경되었습니다!'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 서버설정브랜딩화면(page);
  let 올림 = false;

  try {
    await test.step('서버 설정 브랜딩 탭 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      await verify('[파비콘] 항목이 노출된다', await 화면.파비콘.isVisible(), true, { blocker: true });
    });

    await test.step('[파비콘]에 PNG 파일 업로드 후 저장', async () => {
      await 화면.파비콘올리기({ name: 'favicon.png', mimeType: 'image/png', buffer: PNG만들기() });
      await 화면.저장();
      올림 = true;
      const 알림 = await verify('"정상적으로 변경되었습니다!" 저장 알림이 노출된다', await 화면.틀.알림.글(expected.성공문구).isVisible(), true);
      const 삭제 = await verify('[업로드한 파일 삭제] 링크가 노출된다', (await 화면.업로드한파일삭제.count()) > 0, true);
      await verify('"정상적으로 변경되었습니다!" 알림과 [업로드한 파일 삭제] 링크가 노출된다', 알림 && 삭제, true);
    });
  } finally {
    if (올림) {
      await 화면.열기();
      if ((await 화면.업로드한파일삭제.count()) > 0) await 화면.업로드한파일지우기();
    }
  }
});
