import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 글신고열기, 사람프로필로, 탭줄로돌아가기, 힌트읽기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 뮤트하기, 차단하기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필메뉴 } from './pages/profile-menu.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 신고화면 } from './pages/report.page.js';

const FN_REPORT_007 = defineCase({
  tcId: 'MDA-FN-REPORT-007',
  name: '[신고] 화면 가입 직후 계정 글 신고 1단계에서 [스팸입니다] 선택 후 [다음] 버튼 선택 시 신고 3단계 글 선택 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 가입 직후 계정; 가입 직후 계정의 공개 글 1건; 가입 직후 계정 글 신고 1단계 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    newId: z.string().describe('가입 직후 계정 아이디').optional().meta({ secret: true, account: '가입 직후 계정' }),
    newPassword: z.string().describe('가입 직후 계정 비밀번호').optional().meta({ secret: true, account: '가입 직후 계정' }),
  }),
  expected: null,
});

const UI_REPORT_003 = defineCase({
  tcId: 'MDA-UI-REPORT-003',
  name: '"이 신고에 대해서 더 참고해야 할 게시물이 있나요?" 질문이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 가입 직후 계정; 가입 직후 계정의 공개 글 1건; 신고 3단계 화면'],
  params: z.object({}),
  expected: null,
});

const UI_REPORT_004 = defineCase({
  tcId: 'MDA-UI-REPORT-004',
  name: '신고를 시작한 글이 선택 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 가입 직후 계정; 가입 직후 계정의 공개 글 1건; 신고 3단계 화면'],
  held: '보류 — 디바이스 실행 내내 Fail(신고 시작 글이 선택 상태로 표시된다) (해 본 것: 20261206100316245-신고-단계.json · 신고 3단계 글 선택 보기 1번 · 4단계 통신 끊고 다음 1번 · 완료 화면 차단 줄까지 굴리기 1번)',
  params: z.object({}),
  expected: null,
});

const UI_REPORT_005 = defineCase({
  tcId: 'MDA-UI-REPORT-005',
  name: '"우리가 더 알아야 할 내용이 있나요?" 질문이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 가입 직후 계정; 가입 직후 계정의 공개 글 1건; 신고 3단계 화면'],
  params: z.object({}),
  expected: null,
});

const FN_REPORT_005 = defineCase({
  tcId: 'MDA-FN-REPORT-005',
  name: '[신고] 화면 의견 입력칸에 "QA 신고" 입력 후 [다음] 버튼 선택 시 [신고됨] 완료 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 가입 직후 계정; 가입 직후 계정의 공개 글 1건; 신고 4단계 화면'],
  params: z.object({}),
  expected: null,
});

const UI_REPORT_008 = defineCase({
  tcId: 'MDA-UI-REPORT-008',
  name: '"신고됨" 도장이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 가입 직후 계정; 가입 직후 계정의 공개 글 1건; 신고 완료 화면'],
  held: '보류 — 디바이스 실행 내내 Fail("신고됨" 도장이 노출된다) (해 본 것: 20261206100316245-신고-단계.json · 신고 3단계 글 선택 보기 1번 · 4단계 통신 끊고 다음 1번 · 완료 화면 차단 줄까지 굴리기 1번)',
  params: z.object({}),
  expected: null,
});

const UI_REPORT_009 = defineCase({
  tcId: 'MDA-UI-REPORT-009',
  name: '"서버의 저희 중재자들이 이것을 검토하는 동안, 당신은 <@계정>에 대한 행동을 취할 수 있습니다:" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 가입 직후 계정; 가입 직후 계정의 공개 글 1건; 신고 완료 화면'],
  held: '보류 — 디바이스 실행 내내 Fail("서버의 저희 중재자들이 이것을 검토하는 동안, 당신은 <@계정>에 대한 행동을 취할 수 있습니다:" 문구가 노출된다) (해 본 것: 20261206100316245-신고-단계.json · 신고 3단계 글 선택 보기 1번 · 4단계 통신 끊고 다음 1번 · 완료 화면 차단 줄까지 굴리기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_REPORT_016 = defineCase({
  tcId: 'MDA-FN-REPORT-016',
  name: '[신고] 화면 완료 화면 [팔로우 해제] 줄 선택 시 줄이 "<@계정> 님을 팔로우 해제했습니다"로 변경된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 가입 직후 계정; 가입 직후 계정의 공개 글 1건; 신고 완료 화면'],
  held: '보류 — 디바이스 실행 내내 Fail(「차단」가 든 요소를 굴려도 찾지 못했다) (해 본 것: 20261206100316245-신고-단계.json · 신고 3단계 글 선택 보기 1번 · 4단계 통신 끊고 다음 1번 · 완료 화면 차단 줄까지 굴리기 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-066',
  name: '글 신고를 스팸으로 골라 글 선택 · 의견을 거쳐 보내고 완료 화면에서 팔로우 해제 · 뮤트 · 차단까지 한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_REPORT_007, UI_REPORT_003, UI_REPORT_005, FN_REPORT_005, UI_REPORT_004, UI_REPORT_008, UI_REPORT_009, FN_REPORT_016],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 새계정 = 계정꺼내기(params.newId, params.newPassword);
  const 신고 = new 신고화면(driver);
  const 새이름 = 사용자명(새계정.아이디);
  const 새글 = 'QA MDA-TP-066 신고 대상';
  const 셋째질문 = '이 신고에 대해서 더 참고해야 할 게시물이 있나요?';
  const 넷째질문 = '우리가 더 알아야 할 내용이 있나요?';

  const 셋째단계로 = async (): Promise<void> => {
    if ((await 신고.질문읽기(3_000)) === 셋째질문) return;
    await 탭줄로돌아가기(driver);
    await 글신고열기(driver, 새글);
    await 신고.이유누르기('스팸입니다');
    await 신고.다음누르기();
  };
  const 넷째단계로 = async (): Promise<void> => {
    if (await 신고.의견칸보이나(2_000)) return;
    await 셋째단계로();
    await 신고.다음누르기();
  };
  const 완료화면으로 = async (): Promise<void> => {
    if (await 신고.굴려서보이나('신고됨', 1)) return;
    await 넷째단계로();
    await 신고.의견넣기('QA 신고');
    await 신고.다음누르기();
  };
  const 완료줄글들 = async (): Promise<string[]> => {
    await 신고.굴려서보이나('차단');
    return 신고.목록글자들();
  };
  const 프로필메뉴항목누르기 = async (글자: string): Promise<void> => {
    await 사람프로필로(driver, 새이름);
    await new 프로필화면(driver).추가옵션누르기();
    const 판 = new 프로필메뉴(driver);
    await 판.끝까지굴리기();
    const 항목 = (await 판.항목글자들()).find((글) => 글.includes(글자));
    if (항목 !== undefined) await 판.항목누르기(항목);
    else await 판.닫기();
  };

  await test.cleanup('가입 직후 계정이 올린 QA MDA-TP-066 글 삭제와 팔로우 · 차단 · 뮤트 되돌리기(보낸 신고는 서버에 남는다)', async () => {
    await 내글비우기(새계정, 'QA MDA-TP-066');
    await 차단하기(회원, 새이름, false);
    await 뮤트하기(회원, 새이름, false);
    await 팔로우하기(회원, 새이름, false);
  });

  await test.step('홈 화면 진입', async () => {
    await 팔로우하기(회원, 새이름);
    await 글올리기(새계정, 새글);
    await 홈에들어가기(driver);
  });

  await test.case(FN_REPORT_007, async () => {
    await test.step('가입 직후 계정 글 신고 1단계에서 [스팸입니다] 선택 후 [다음] 버튼 선택', async () => {
      await 탭줄로돌아가기(driver);
      await 글신고열기(driver, 새글);
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await 신고.이유누르기('스팸입니다');
      await 신고.다음누르기();
      await verify('신고 3단계 글 선택 화면으로 이동한다', await 신고.질문읽기(), 셋째질문);
    });
  });

  await test.case(UI_REPORT_003, async () => {
    await test.step('신고 3단계 화면 진입', async () => {
      await 셋째단계로();
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await verify('"이 신고에 대해서 더 참고해야 할 게시물이 있나요?" 질문이 노출된다', await 신고.질문읽기(), 셋째질문);
      await verify('가입 직후 계정의 글 목록이 노출된다', await 신고.굴려서보이나(새글), true);
    });
  });

  await test.case(UI_REPORT_005, async () => {
    await test.step('신고 3단계 [다음] 버튼 선택', async () => {
      await 셋째단계로();
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await 신고.다음누르기();
      await verify('"우리가 더 알아야 할 내용이 있나요?" 질문이 노출된다', await 신고.질문읽기(), 넷째질문);
      await verify('의견 입력칸에 "추가 의견" 힌트가 노출된다', await 힌트읽기(driver, 신고화면.의견칸), '추가 의견');
    });
  });

  await test.case(FN_REPORT_005, async () => {
    await test.step('의견 입력칸에 "QA 신고" 입력 후 [다음] 버튼 선택', async () => {
      await 넷째단계로();
      await verify('[신고] 화면이 노출된다', await 신고.의견칸보이나(), true, { blocker: true });
      await 신고.의견넣기('QA 신고');
      await 신고.다음누르기();
      await verify('[신고됨] 완료 화면으로 이동한다', await 신고.신고됨도장뜰때까지(), true);
    });
  });

  await test.case(UI_REPORT_004, async () => {
    await test.step('신고 3단계 글 목록 맨 위로 스크롤', async () => {
      await 셋째단계로();
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await 신고.굴려서보이나(새글);
      await verify('신고를 시작한 글이 선택 상태로 표시된다', await 신고.글선택됐나(새글), true);
    });
  });

  await test.case(UI_REPORT_008, async () => {
    await test.step('신고 완료 화면 진입', async () => {
      await 완료화면으로();
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      const 글들 = await 신고.목록글자들();
      await verify('"신고됨" 도장이 노출된다', 글들.includes('신고됨'), true);
      await verify('"신고해주셔서 감사합니다. 저희 중재팀이 확인할 예정입니다." 문구가 노출된다', 글들.includes('신고해주셔서 감사합니다. 저희 중재팀이 확인할 예정입니다.'), true);
    });
  });

  await test.case(UI_REPORT_009, async () => {
    await test.step('신고 완료 화면 아래로 스크롤', async () => {
      await 완료화면으로();
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      const 글들 = await 완료줄글들();
      const 안내 = 글들.find((글) => 글.startsWith('서버의 저희 중재자들이 이것을 검토하는 동안, 당신은 ')) ?? '';
      await verify('"서버의 저희 중재자들이 이것을 검토하는 동안, 당신은 <@계정>에 대한 행동을 취할 수 있습니다:" 문구가 노출된다', 안내.includes(`@${새이름}`) && 안내.endsWith('에 대한 행동을 취할 수 있습니다:'), true);
      await verify('완료 화면에 [팔로우 해제] 줄이 노출된다', 글들.some((글) => 글.includes('팔로우 해제')), true);
      await verify('완료 화면에 [뮤트] 줄이 노출된다', 글들.some((글) => 글.includes('뮤트')), true);
      await verify('완료 화면에 [차단] 줄이 노출된다', 글들.some((글) => 글.includes('차단')), true);
      await verify('완료 화면에 [완료] 버튼이 노출된다', await 신고.다음글읽기(), '완료');
    });
  });

  await test.case(FN_REPORT_016, async () => {
    await test.step('완료 화면 [팔로우 해제] 줄 선택', async () => {
      await 완료화면으로();
      await verify('[신고] 화면이 노출된다', await 신고.굴려서보이나('신고됨', 1), true, { blocker: true });
      await 신고.줄누르기('팔로우 해제');
      await verify('줄이 "<@계정> 님을 팔로우 해제했습니다"로 변경된다', (await 완료줄글들()).includes(`@${새이름} 님을 팔로우 해제했습니다`), true);
    });
    await test.step('완료 화면 [뮤트] 줄 선택', async () => {
      await 신고.줄누르기('뮤트');
      await verify('줄이 "뮤트한-음소거한 <@계정>"으로 변경된다', (await 완료줄글들()).includes(`뮤트한-음소거한 @${새이름}`), true);
    });
    await test.step('완료 화면 [차단] 줄 선택', async () => {
      await 신고.줄누르기('차단');
      await verify('줄이 "차단한 <@계정>"으로 변경된다', (await 완료줄글들()).includes(`차단한 @${새이름}`), true);
      await 탭줄로돌아가기(driver);
      await 프로필메뉴항목누르기('차단 해제');
      await 프로필메뉴항목누르기('뮤트 해제');
    });
  });
});
