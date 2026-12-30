import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 도메인차단수세기, 저장된리모트계정 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-033',
  name: '[수신함 URL] · [공유된 inbox URL] 두 줄에 전달 가능 표시가 있고 [도메인의 요약 보기] · [도메인 차단 추가하기] 링크가 노출된다',
  platforms: ['desktop'],
  precondition: ['Owner 계정 로그인 상태', '도메인 차단이 없는 리모트 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: { 번호: string; 도메인: string } | undefined;

  await test.step('이 서버에 저장된 리모트 계정 확인', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    계정 = await 저장된리모트계정(page);
    await verify('도메인 차단이 없는 리모트 계정이다', await 도메인차단수세기(page, 계정.도메인), 0, { blocker: true });
  });

  await test.step('리모트 계정 상세 화면 진입', async () => {
    if (계정 === undefined) throw new Error('리모트 계정이 없다');
    await 상세.열기(계정.번호);
    const 수신함 = await verify('[수신함 URL] 줄에 전달 가능 표시가 노출된다', /^[✓✗]$/.test(await 상세.전달표시('수신함 URL')), true);
    const 공유 = await verify('[공유된 inbox URL] 줄에 전달 가능 표시가 노출된다', /^[✓✗]$/.test(await 상세.전달표시('공유된 inbox URL')), true);
    await verify('[수신함 URL] · [공유된 inbox URL] 두 줄에 전달 가능 표시가 노출된다', 수신함 && 공유, true);
    await verify('[수신함 URL] 줄에 [도메인의 요약 보기] 링크가 노출된다', await 상세.줄링크('수신함 URL', '도메인의 요약 보기').isVisible(), true);
    await verify('[공유된 inbox URL] 줄에 [도메인 차단 추가하기] 링크가 노출된다', await 상세.줄링크('공유된 inbox URL', '도메인 차단 추가하기').isVisible(), true);
  });
});
