import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 신고완료줄누르기 } from './helpers/report-flow.helper.js';
import { 글신고열기, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 뮤트하기, 사람최근글, 차단하기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 남의프로필열기, 확인창있으면누르기 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 신고화면 } from './pages/report.page.js';

const UI_REPORT_015 = defineCase({
  tcId: 'MDA-UI-REPORT-015',
  name: '신고를 시작한 글이 선택 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원이 팔로우하는 가입 직후 계정', '가입 직후 계정의 공개 글 1건', '신고 3단계 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    newId: z.string().describe('가입 직후 계정 아이디').optional().meta({ secret: true, account: '가입 직후 계정' }),
    newPassword: z.string().describe('가입 직후 계정 비밀번호').optional().meta({ secret: true, account: '가입 직후 계정' }),
  }),
  expected: null,
});

const UI_REPORT_017 = defineCase({
  tcId: 'MDA-UI-REPORT-017',
  name: '"신고됨" 도장이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원이 팔로우하는 가입 직후 계정', '가입 직후 계정의 공개 글 1건', '신고 완료 화면'],
  params: z.object({}),
  expected: null,
});

const UI_REPORT_018 = defineCase({
  tcId: 'MDA-UI-REPORT-018',
  name: '"서버의 저희 중재자들이 이것을 검토하는 동안, 당신은 <@계정>에 대한 행동을 취할 수 있습니다:" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원이 팔로우하는 가입 직후 계정', '가입 직후 계정의 공개 글 1건', '신고 완료 화면'],
  params: z.object({}),
  expected: null,
});

const FN_REPORT_023 = defineCase({
  tcId: 'MDA-FN-REPORT-023',
  name: '[신고] 화면 완료 화면 [팔로우 해제] 줄 선택 시 줄이 "<@계정> 님을 팔로우 해제했습니다"로 변경된다',
  platforms: ['android'],
  precondition: ['일반 회원이 팔로우하는 가입 직후 계정', '가입 직후 계정의 공개 글 1건', '신고 완료 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-225',
  name: '신고 — 팔로우하는 계정 글을 신고해 처음 글 선택과 완료 화면을 보고 팔로우 해제 · 뮤트 · 차단한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_REPORT_015, UI_REPORT_017, UI_REPORT_018, FN_REPORT_023],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 새계정 = 계정꺼내기(params.newId, params.newPassword);
  const 신고 = new 신고화면(driver);
  const 새이름 = 사용자명(새계정.아이디);
  const 새글 = 'QA MDA-TP-225 신고 대상';
  const 셋째질문 = '이 신고에 대해서 더 참고해야 할 게시물이 있나요?';

  const 동작버튼글 = async (): Promise<string> => {
    await 남의프로필열기(driver, 새이름);
    return new 프로필화면(driver).동작버튼글읽기();
  };
  const 새글수 = async (): Promise<number> => (await 사람최근글(새계정, 새이름)).filter((g) => (g.content ?? '').includes(새글)).length;
  const 셋째단계로 = async (): Promise<void> => {
    if ((await 신고.질문읽기(3_000)) === 셋째질문) return;
    await 탭줄로돌아가기(driver);
    await 글신고열기(driver, 새글);
    await 신고.이유누르기('스팸입니다');
    await 신고.다음누르기();
  };
  const 완료화면으로 = async (): Promise<void> => {
    if (await 신고.신고됨도장뜰때까지(2_000)) return;
    await 셋째단계로();
    await 신고.다음누르기();
    await 신고.다음누르기();
  };
  const 완료줄보일때까지 = async (글: string): Promise<boolean> => 될때까지(driver, async () => (await 신고.완료화면글자들()).includes(글), 10_000);
  const 끝말줄있나 = (글들: string[], 끝말: string): boolean => 글들.some((글) => 글.endsWith(` ${끝말}`));

  await test.cleanup('가입 직후 계정이 올린 QA MDA-TP-225 글 삭제와 팔로우 · 뮤트 · 차단 되돌리기(보낸 신고는 서버에 남는다)', async () => {
    await 내글비우기(새계정, 'QA MDA-TP-225');
    await 차단하기(회원, 새이름, false);
    await 뮤트하기(회원, 새이름, false);
    await 팔로우하기(회원, 새이름, false);
  });

  await test.step('홈 화면 진입', async () => {
    await 팔로우하기(회원, 새이름);
    await 글올리기(새계정, 새글);
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_REPORT_015, async () => {
    await test.step('신고 3단계 글 목록 맨 위로 스크롤', async () => {
      await verify('일반 회원이 팔로우하는 가입 직후 계정', await 동작버튼글(), '팔로우 해제', { blocker: true });
      await verify('가입 직후 계정의 공개 글 1건', await 새글수(), 1, { blocker: true });
      await 셋째단계로();
      await verify('신고 3단계 화면', await 신고.질문읽기(), 셋째질문, { blocker: true });
      await verify('신고를 시작한 글이 선택 상태로 표시된다', await 신고.글선택됐나(새글), true);
    });
  });

  await test.case(UI_REPORT_017, async () => {
    await test.step('신고 완료 화면 진입', async () => {
      await verify('일반 회원이 팔로우하는 가입 직후 계정', await 동작버튼글(), '팔로우 해제', { blocker: true });
      await verify('가입 직후 계정의 공개 글 1건', await 새글수(), 1, { blocker: true });
      await 셋째단계로();
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await 신고.다음누르기();
      await 신고.다음누르기();
      await 신고.신고됨도장뜰때까지();
      await verify('신고 완료 화면', await 신고.다음글읽기(), '완료', { blocker: true });
      await verify('"신고됨" 도장이 노출된다', await 신고.신고됨도장뜰때까지(), true);
      await verify('"신고해주셔서 감사합니다. 저희 중재팀이 확인할 예정입니다." 문구가 노출된다', (await 신고.완료화면글자들()).includes('신고해주셔서 감사합니다. 저희 중재팀이 확인할 예정입니다.'), true);
    });
  });

  await test.case(UI_REPORT_018, async () => {
    await test.step('신고 완료 화면 아래로 스크롤', async () => {
      await verify('일반 회원이 팔로우하는 가입 직후 계정', await 동작버튼글(), '팔로우 해제', { blocker: true });
      await verify('가입 직후 계정의 공개 글 1건', await 새글수(), 1, { blocker: true });
      await 완료화면으로();
      await verify('신고 완료 화면', await 신고.신고됨도장뜰때까지(), true, { blocker: true });
      const 글들 = await 신고.완료화면글자들();
      await verify(
        '"서버의 저희 중재자들이 이것을 검토하는 동안, 당신은 <@계정>에 대한 행동을 취할 수 있습니다:" 문구가 노출된다',
        글들.includes(`서버의 저희 중재자들이 이것을 검토하는 동안, 당신은 @${새이름}에 대한 행동을 취할 수 있습니다:`),
        true,
      );
      await verify('완료 화면에 [팔로우 해제] 줄이 노출된다', 끝말줄있나(글들, '팔로우 해제'), true);
      await verify('완료 화면에 [뮤트] 줄이 노출된다', 끝말줄있나(글들, '뮤트'), true);
      await verify('완료 화면에 [차단] 줄이 노출된다', 끝말줄있나(글들, '차단'), true);
      await verify('완료 화면에 [완료] 버튼이 노출된다', await 신고.다음글읽기(), '완료');
    });
  });

  await test.case(FN_REPORT_023, async () => {
    await test.step('완료 화면 [팔로우 해제] 줄 선택', async () => {
      await verify('일반 회원이 팔로우하는 가입 직후 계정', await 동작버튼글(), '팔로우 해제', { blocker: true });
      await verify('가입 직후 계정의 공개 글 1건', await 새글수(), 1, { blocker: true });
      await 완료화면으로();
      await verify('신고 완료 화면', await 신고.신고됨도장뜰때까지(), true, { blocker: true });
      await 신고완료줄누르기(driver, '팔로우 해제');
      await 확인창있으면누르기(driver, 3_000);
      await verify('줄이 "<@계정> 님을 팔로우 해제했습니다"로 변경된다', await 완료줄보일때까지(`@${새이름} 님을 팔로우 해제했습니다`), true);
    });
    await test.step('완료 화면 [뮤트] 줄 선택', async () => {
      await 신고완료줄누르기(driver, '뮤트');
      await 확인창있으면누르기(driver);
      await verify('줄이 "뮤트한-음소거한 <@계정>"으로 변경된다', await 완료줄보일때까지(`뮤트한-음소거한 @${새이름}`), true);
    });
    await test.step('완료 화면 [차단] 줄 선택', async () => {
      await 신고완료줄누르기(driver, '차단');
      await 확인창있으면누르기(driver);
      await verify('줄이 "차단한 <@계정>"으로 변경된다', await 완료줄보일때까지(`차단한 @${새이름}`), true);
    });
  });
});
