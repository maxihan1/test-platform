import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 글주소로상세열기, 글주소만들기 } from './helpers/compose.helper.js';
import { 동작스위치맞추기, 목록에글자보일때까지, 사람프로필로, 첫글메뉴열기, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 동작화면 } from './pages/behavior.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 설정화면 } from './pages/settings.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_CARD_037 = defineCase({
  tcId: 'MDA-UI-CARD-037',
  name: '[누군가를 언팔로우할 때 묻기]가 꺼짐으로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [설정] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_CARD_020 = defineCase({
  tcId: 'MDA-FN-CARD-020',
  name: '[더보기 메뉴] 화면 두 번째 사용자 글 [추가 옵션] 메뉴의 팔로우 해제 항목 선택 시 언팔로우 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [누군가를 언팔로우할 때 묻기] 꺼짐; 일반 회원이 두 번째 사용자를 팔로우한 상태'],
  params: z.object({}),
  expected: null,
});

const FN_CARD_019 = defineCase({
  tcId: 'MDA-FN-CARD-019',
  name: '[더보기 메뉴] 화면 시드 daily_woo 글 [추가 옵션] 메뉴의 팔로우 해제 항목 선택 시 "님을 언팔로우 할까요?" 확인 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [누군가를 언팔로우할 때 묻기] 켜짐; 일반 회원이 팔로우하는 시드 daily_woo'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-043',
  name: '언팔로우 확인 설정을 끈 채 팔로우를 풀고 설정을 켠 뒤 다시 풀어 확인 창을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_CARD_037, FN_CARD_020, FN_CARD_019],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 홈 = new 홈화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 설정 = new 설정화면(driver);
  const 동작 = new 동작화면(driver);
  const 둘째글 = 'QA MDA-TP-043 둘째';
  const 묻기 = '누군가를 언팔로우할 때 묻기';
  const 상세 = new 글상세화면(driver);
  let 둘째글주소 = '';

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-043 글 삭제와 일반 회원의 두 번째 사용자 팔로우 되돌리기', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-043');
    await 팔로우하기(회원, 사용자명(둘째.아이디));
  });

  await test.step('홈 화면 진입', async () => {
    await 팔로우하기(회원, 사용자명(둘째.아이디));
    둘째글주소 = 글주소만들기(사용자명(둘째.아이디), await 글올리기(둘째, 둘째글));
    await 홈에들어가기(driver);
  });

  await test.case(UI_CARD_037, async () => {
    await test.step('[설정] 화면 진입', async () => {
      await 홈으로(driver);
      await 설정.홈에서열기();
      await verify('[설정] 화면 항목 목록이 표시된다', await 설정.떴나(), true, { blocker: true });
      await 설정.동작열기();
      await verify('[누군가를 언팔로우할 때 묻기]가 꺼짐으로 표시된다', await 동작.스위치켜졌나(묻기), false);
      await 홈으로(driver);
    });
  });

  await test.case(FN_CARD_020, async () => {
    await test.step('두 번째 사용자 글 [추가 옵션] 메뉴의 팔로우 해제 항목 선택', async () => {
      await 동작스위치맞추기(driver, 묻기, false);
      await 목록에글자보일때까지(driver, 둘째글, () => 홈.당겨서새로고침());
      await 홈.추가옵션누르기(둘째글);
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await 메뉴.항목포함누르기('팔로우 해제');
      await verify('언팔로우 확인 창이 노출되지 않는다', await 메뉴.확인창떴나(3_000), false);
      await 글주소로상세열기(driver, 둘째글주소);
      await 상세.추가옵션누르기(둘째글);
      await verify('두 번째 사용자 글 메뉴 항목이 "팔로우"로 변경된다', (await 메뉴.항목글자들()).some((글) => 글.includes('팔로우') && !글.includes('팔로우 해제')), true);
      await 메뉴.닫기();
    });
  });

  await test.case(FN_CARD_019, async () => {
    await test.step('시드 daily_woo 글 [추가 옵션] 메뉴의 팔로우 해제 항목 선택', async () => {
      await 동작스위치맞추기(driver, 묻기, true);
      await 사람프로필로(driver, 'daily_woo');
      await 첫글메뉴열기(driver);
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await 메뉴.항목포함누르기('팔로우 해제');
      const 창 = await 메뉴.확인창떴나();
      const 창글 = 창 ? `${await 메뉴.확인창제목읽기()} ${await 메뉴.확인창문구읽기()}` : '';
      await verify('"님을 언팔로우 할까요?" 확인 창이 노출된다', 창글.includes('님을 언팔로우 할까요?'), true);
      if (창) await 메뉴.확인창취소누르기();
      await 동작스위치맞추기(driver, 묻기, false);
    });
  });
});
