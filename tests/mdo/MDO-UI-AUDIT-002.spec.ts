import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 감사로그화면 } from './pages/action-logs.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-AUDIT-002',
  name: '[동작 별 필터] 선택 목록에 [전체] · [사용자 승인] · [계정 정지] · [도메인 차단 만들기] · [역할 수정] · [공지사항 생성] 이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 로그 = new 감사로그화면(page);

  await test.step('감사 로그 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 로그.열기();
    await verify('감사 로그 제목이 노출된다', (await 로그.틀.제목.innerText()).trim(), '감사 로그', { blocker: true });
    const 선택지 = await 로그.선택지들(로그.동작선택);
    const 동작1 = await verify('[동작 별 필터] 선택 목록에 [전체] 가 노출된다', 선택지.includes('전체'), true);
    const 동작2 = await verify('[동작 별 필터] 선택 목록에 [사용자 승인] 가 노출된다', 선택지.includes('사용자 승인'), true);
    const 동작3 = await verify('[동작 별 필터] 선택 목록에 [계정 정지] 가 노출된다', 선택지.includes('계정 정지'), true);
    const 동작4 = await verify('[동작 별 필터] 선택 목록에 [도메인 차단 만들기] 가 노출된다', 선택지.includes('도메인 차단 만들기'), true);
    const 동작5 = await verify('[동작 별 필터] 선택 목록에 [역할 수정] 가 노출된다', 선택지.includes('역할 수정'), true);
    const 동작6 = await verify('[동작 별 필터] 선택 목록에 [공지사항 생성] 가 노출된다', 선택지.includes('공지사항 생성'), true);
    await verify('[동작 별 필터] 선택 목록에 [전체] · [사용자 승인] · [계정 정지] · [도메인 차단 만들기] · [역할 수정] · [공지사항 생성] 이 노출된다', 동작1 && 동작2 && 동작3 && 동작4 && 동작5 && 동작6, true);
  });
});
