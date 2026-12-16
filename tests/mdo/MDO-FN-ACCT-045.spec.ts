import type { Locator, Page } from '@playwright/test';
import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정조치하기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 오류화면 } from './components/error-page.component.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-045',
  name: '[데이터 삭제] 뒤 그 계정 상세 주소 진입 시 정지 안내와 버튼 없이 "찾으려는 페이지가 존재하지 않습니다." 화면이 노출된다',
  platforms: ['desktop'],
  precondition: ['Owner 계정 로그인 상태 · 정지된 이메일 미확인 신규 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    없음문구: z.string().describe('데이터 삭제 뒤 상세 주소의 404 화면 문구').default('찾으려는 페이지가 존재하지 않습니다.'),
  }),
});

async function 없어질때까지(page: Page, 번호: string, 대상: Locator, 한도: number): Promise<boolean> {
  const 끝 = Date.now() + 한도;
  for (;;) {
    await page.goto(계정상세화면.주소.replace(':번호', 번호));
    if (await 대상.isVisible()) return true;
    if (Date.now() > 끝) return false;
    await new Promise((다음) => setTimeout(다음, 1000));
  }
}

test(spec, async ({ page, params, expected }) => {
  const 상세 = new 계정상세화면(page);
  const 오류 = new 오류화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('정지된 이메일 미확인 신규 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 계정조치하기(page, 계정.번호, 'suspend');
      await 상세.열기(계정.번호);
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('[데이터 삭제] 뒤 그 계정 상세 주소 진입', async () => {
      const 번호 = 계정?.번호 ?? '';
      await 확인창답하기(page, true);
      await 상세.조치누르기('데이터 삭제');
      await 없어질때까지(page, 번호, 오류.문구(expected.없음문구), 15_000);
      const 안내없음 = await verify('정지 안내가 노출되지 않는다', await 상세.정지안내.isVisible(), false);
      const 버튼없음 = await verify('[정지 해제] 버튼이 노출되지 않는다', await 상세.조치('정지 해제').isVisible(), false);
      const 없음 = await verify('"찾으려는 페이지가 존재하지 않습니다." 화면이 노출된다', await 오류.문구(expected.없음문구).isVisible(), true);
      await verify('정지 안내와 버튼 없이 "찾으려는 페이지가 존재하지 않습니다." 화면이 노출된다', 안내없음 && 버튼없음 && 없음, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호).catch(() => undefined);
  }
});
