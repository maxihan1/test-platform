import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-041',
  name: '대시보드 화면 진입 시 사이드바 [중재] · [관리] 묶음에 2.1절 메뉴가 모두 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    관리메뉴: z.string().describe('[관리] 묶음 메뉴 이름').default('대시보드, 서버 설정, 이용 약관, 서버 규칙, 경고 프리셋, 역할, 공지사항, 이메일 뉴스레터, 커스텀 에모지, 웹훅, 릴레이'),
    중재메뉴: z.string().describe('[중재] 묶음 메뉴 이름').default('신고, 이의제기, 계정, 해시태그, 초대, 연합, 차단된 이메일 도메인, 사용자명 규칙, IP 규칙들, 감사 로그'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('대시보드 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('대시보드 제목이 노출된다', await 화면.틀.제목.textContent().then((t) => t?.trim() ?? ''), '대시보드', { blocker: true });
    const 관리 = await 화면.묶음메뉴이름들('관리');
    const 관리빠짐 = expected.관리메뉴.split(', ').filter((이름) => !관리.includes(이름)).join(', ');
    const 관리모두 = await verify('[관리] 묶음에 2.1절 메뉴가 빠짐없이 노출된다', 관리빠짐, '');
    const 중재 = await 화면.묶음메뉴이름들('중재');
    const 중재빠짐 = expected.중재메뉴.split(', ').filter((이름) => !중재.includes(이름)).join(', ');
    const 중재모두 = await verify('[중재] 묶음에 2.1절 메뉴가 빠짐없이 노출된다', 중재빠짐, '');
    await verify('사이드바 [중재] · [관리] 묶음에 2.1절 메뉴가 모두 노출된다', 관리모두 && 중재모두, true);
  });
});
