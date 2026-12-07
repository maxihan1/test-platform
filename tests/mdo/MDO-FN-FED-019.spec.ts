import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 도메인차단번호찾기, 도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 도메인차단불러오기화면 } from './pages/domain-block-import.page.js';
import { 연합화면 } from './pages/instances.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-FED-019',
  name: '[불러오기]로 도메인 1건 CSV 업로드 후 확인 선택 시 그 도메인이 연합 [제한] 목록에 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 연합 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 연합화면(page);
  const 불러오기 = new 도메인차단불러오기화면(page);
  const 도메인 = `${고유이름('rf')}.example`;
  let 차단번호: string | null = null;

  try {
    await test.step('연합 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      await verify('[불러오기] 버튼이 노출된다', await 화면.불러오기.isVisible(), true, { blocker: true });
    });

    await test.step('[불러오기]로 도메인 1건 CSV 업로드 후 확인 선택', async () => {
      await 화면.불러오기열기();
      await 불러오기.올리기('blocks.csv', `#domain,#severity,#reject_media,#reject_reports,#public_comment,#obfuscate\n${도메인},silence,false,false,,false\n`);
      await 불러오기.불러오기확인();
      await 화면.열기(`?limited=1&by_domain=${도메인}`);
      await verify('그 도메인이 연합 [제한] 목록에 표시된다', await 화면.서버줄(도메인).isVisible(), true);
    });
  } finally {
    차단번호 = await 도메인차단번호찾기(page, 도메인);
    if (차단번호 !== null) await 도메인차단지우기(page, 차단번호);
  }
});
