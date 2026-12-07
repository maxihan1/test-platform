import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';
import { 점검화면 } from './pages/maintenance.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-COMMON-002',
  name: '공통 버튼 반응',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 대시보드 = new 대시보드화면(page);
  const 점검 = new 점검화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('대시보드 화면 진입', async () => {
    await 대시보드.열기();
    await verify('[대시보드] 제목이 노출된다', await 대시보드.제목.isVisible(), true, { blocker: true });
  });
  await test.step('헤더 [Boss Room] 로고 선택', async () => {
    await 점검.열기();
    await verify('대시보드 화면으로 이동한다', await 대시보드.로고눌러도착주소(), '/');
  });
  await test.step('왼쪽 메뉴 [유저 · 제재] 선택', async () => {
    await 대시보드.열기();
    await verify('/users 유저 · 제재 화면으로 이동한다', await 대시보드.메뉴눌러도착주소('유저 · 제재'), '/users');
  });
  await test.step('왼쪽 메뉴 [지급 · 회수] 선택', async () => {
    await 대시보드.열기();
    await verify('/grants 지급 · 회수 화면으로 이동한다', await 대시보드.메뉴눌러도착주소('지급 · 회수'), '/grants');
  });
  await test.step('왼쪽 메뉴 [공지] 선택', async () => {
    await 대시보드.열기();
    await verify('/notices 공지 화면으로 이동한다', await 대시보드.메뉴눌러도착주소('공지'), '/notices');
  });
  await test.step('왼쪽 메뉴 [점검] 선택', async () => {
    await 대시보드.열기();
    await verify('/maintenance 점검 화면으로 이동한다', await 대시보드.메뉴눌러도착주소('점검'), '/maintenance');
  });
  await test.step('왼쪽 메뉴 [기록] 선택', async () => {
    await 대시보드.열기();
    await verify('/logs 기록 화면으로 이동한다', await 대시보드.메뉴눌러도착주소('기록'), '/logs');
  });
  await test.step('왼쪽 메뉴 [대시보드] 선택', async () => {
    await 점검.열기();
    await verify('/ 대시보드 화면으로 이동한다', await 대시보드.메뉴눌러도착주소('대시보드'), '/');
  });
  await test.step('헤더 [로그아웃] 버튼 선택', async () => {
    await 대시보드.열기();
    await 대시보드.로그아웃창열기();
    const 문구 = await verify('확인 창에 "로그아웃 하시겠습니까?" 문구가 노출된다', await 대시보드.창본문글(), '로그아웃 하시겠습니까?');
    const 취소 = await verify('확인 창에 [취소] 버튼이 노출된다', await 대시보드.창.버튼('취소').isVisible(), true);
    const 확인 = await verify('확인 창에 [확인] 버튼이 노출된다', await 대시보드.창.버튼('확인').isVisible(), true);
    await verify('"로그아웃 하시겠습니까?" 확인 창이 [취소] · [확인] 버튼과 함께 노출된다', 문구 && 취소 && 확인, true);
    await 대시보드.창닫기('취소');
  });
});
