import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 신고이유부제읽기 } from './helpers/poll.helper.js';
import { 글신고열기, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 신고화면 } from './pages/report.page.js';

const UI_REPORT_001 = defineCase({
  tcId: 'MDA-UI-REPORT-001',
  name: '화면 제목 "게시물 신고"가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_REPORT_011 = defineCase({
  tcId: 'MDA-UI-REPORT-011',
  name: '[스팸입니다] 이유가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건; 신고 1단계 화면'],
  params: z.object({}),
  expected: null,
});

const UI_REPORT_012 = defineCase({
  tcId: 'MDA-UI-REPORT-012',
  name: '[불법입니다] 이유가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건; 신고 1단계 화면'],
  params: z.object({}),
  expected: null,
});

const UI_REPORT_014 = defineCase({
  tcId: 'MDA-UI-REPORT-014',
  name: '[다른 문제가 있습니다] 이유가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건; 신고 1단계 화면'],
  params: z.object({}),
  expected: null,
});

const UI_REPORT_010 = defineCase({
  tcId: 'MDA-UI-REPORT-010',
  name: '[마음에 안 듭니다] 이유가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건; 신고 1단계 화면'],
  params: z.object({}),
  expected: null,
});

const FN_REPORT_010 = defineCase({
  tcId: 'MDA-FN-REPORT-010',
  name: '[신고] 화면 규칙 0개 서버에서 신고 1단계 이유 목록 끝까지 스크롤 시 [서버 규칙을 위반합니다] 이유가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건; 서버 규칙 0개'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_REPORT_008 = defineCase({
  tcId: 'MDA-FN-REPORT-008',
  name: '[신고] 화면 [불법입니다] 선택 후 [다음] 버튼 선택 시 신고 3단계 글 선택 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건; 신고 1단계 화면'],
  params: z.object({}),
  expected: null,
});

const FN_REPORT_012 = defineCase({
  tcId: 'MDA-FN-REPORT-012',
  name: '[신고] 화면 [다른 문제가 있습니다] 선택 후 [다음] 버튼 선택 시 신고 3단계 글 선택 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건; 신고 1단계 화면'],
  params: z.object({}),
  expected: null,
});

const FN_REPORT_006 = defineCase({
  tcId: 'MDA-FN-REPORT-006',
  name: '[신고] 화면 [마음에 안 듭니다] 선택 후 [다음] 버튼 선택 시 "이런 것을 보지 않길 원하나요?" 완료 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건; 일반 회원이 두 번째 사용자를 팔로우한 상태; 신고 1단계 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-065',
  name: '글 신고 1단계에서 이유 목록을 보고 이유마다 다음 단계로 가 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_REPORT_001, UI_REPORT_011, UI_REPORT_012, UI_REPORT_014, UI_REPORT_010, FN_REPORT_008, FN_REPORT_012, FN_REPORT_006, FN_REPORT_010],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 신고 = new 신고화면(driver);
  const 둘째글 = 'QA MDA-TP-065 신고 대상';
  const 셋째단계질문 = '이 신고에 대해서 더 참고해야 할 게시물이 있나요?';

  const 신고시작 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 글신고열기(driver, 둘째글);
  };
  const 이유보기 = async (이유: string): Promise<[boolean, string | undefined]> => {
    await 신고시작();
    const 보임 = await 신고.굴려서보이나(이유);
    return [보임, 보임 ? await 신고이유부제읽기(driver, 이유) : undefined];
  };

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-065 글 삭제', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-065');
  });

  await test.step('홈 화면 진입', async () => {
    await 팔로우하기(회원, 사용자명(둘째.아이디));
    await 글올리기(둘째, 둘째글);
    await 홈에들어가기(driver);
  });

  await test.case(UI_REPORT_001, async () => {
    await test.step('두 번째 사용자 공개 글 [추가 옵션] 메뉴의 신고 항목 선택', async () => {
      await 신고시작();
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await verify('화면 제목 "게시물 신고"가 노출된다', await 신고.제목읽기(), '게시물 신고');
      await verify('"이 게시물에 어떤 문제가 있나요?" 질문이 노출된다', await 신고.질문읽기(), '이 게시물에 어떤 문제가 있나요?');
      await verify('"가장 알맞은 것을 선택하세요" 문구가 노출된다', (await 신고.목록글자들()).includes('가장 알맞은 것을 선택하세요'), true);
      await verify('[다음] 버튼이 노출된다', await 신고.다음글읽기(), '다음');
    });
  });

  await test.case(UI_REPORT_011, async () => {
    await test.step('신고 1단계 이유 목록의 스팸 항목까지 스크롤', async () => {
      const [보임, 부제] = await 이유보기('스팸입니다');
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await verify('[스팸입니다] 이유가 노출된다', 보임, true);
      if (부제 === undefined) await verify.unread('"악성 링크, 반응 스팸, 또는 반복적인 답장" 부제가 노출된다', '[스팸입니다] 줄 부제');
      else await verify('"악성 링크, 반응 스팸, 또는 반복적인 답장" 부제가 노출된다', 부제, '악성 링크, 반응 스팸, 또는 반복적인 답장');
    });
  });

  await test.case(UI_REPORT_012, async () => {
    await test.step('신고 1단계 이유 목록의 불법 항목까지 스크롤', async () => {
      const [보임, 부제] = await 이유보기('불법입니다');
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await verify('[불법입니다] 이유가 노출된다', 보임, true);
      if (부제 === undefined) await verify.unread('"당신은 본인 혹은 서버가 속한 국가의 법률을 위반한다고 생각합니다." 부제가 노출된다', '[불법입니다] 줄 부제');
      else await verify('"당신은 본인 혹은 서버가 속한 국가의 법률을 위반한다고 생각합니다." 부제가 노출된다', 부제, '당신은 본인 혹은 서버가 속한 국가의 법률을 위반한다고 생각합니다.');
    });
  });

  await test.case(UI_REPORT_014, async () => {
    await test.step('신고 1단계 이유 목록의 다른 문제 항목까지 스크롤', async () => {
      const [보임, 부제] = await 이유보기('다른 문제가 있습니다');
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await verify('[다른 문제가 있습니다] 이유가 노출된다', 보임, true);
      if (부제 === undefined) await verify.unread('"이슈가 다른 분류에 속하지 않습니다" 부제가 노출된다', '[다른 문제가 있습니다] 줄 부제');
      else await verify('"이슈가 다른 분류에 속하지 않습니다" 부제가 노출된다', 부제, '이슈가 다른 분류에 속하지 않습니다');
    });
  });

  await test.case(UI_REPORT_010, async () => {
    await test.step('신고 1단계 이유 목록의 마음에 안 듦 항목까지 스크롤', async () => {
      const [보임, 부제] = await 이유보기('마음에 안 듭니다');
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await verify('[마음에 안 듭니다] 이유가 노출된다', 보임, true);
      if (부제 === undefined) await verify.unread('"내가 보기 싫은 종류에 속합니다" 부제가 노출된다', '[마음에 안 듭니다] 줄 부제');
      else await verify('"내가 보기 싫은 종류에 속합니다" 부제가 노출된다', 부제, '내가 보기 싫은 종류에 속합니다');
    });
  });

  await test.case(FN_REPORT_008, async () => {
    await test.step('[불법입니다] 선택 후 [다음] 버튼 선택', async () => {
      await 신고시작();
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await 신고.이유누르기('불법입니다');
      await 신고.다음누르기();
      await verify('신고 3단계 글 선택 화면으로 이동한다', await 신고.질문읽기(), 셋째단계질문);
    });
  });

  await test.case(FN_REPORT_012, async () => {
    await test.step('[다른 문제가 있습니다] 선택 후 [다음] 버튼 선택', async () => {
      await 신고시작();
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await 신고.이유누르기('다른 문제가 있습니다');
      await 신고.다음누르기();
      await verify('신고 3단계 글 선택 화면으로 이동한다', await 신고.질문읽기(), 셋째단계질문);
    });
  });

  await test.case(FN_REPORT_006, async () => {
    await test.step('[마음에 안 듭니다] 선택 후 [다음] 버튼 선택', async () => {
      await 신고시작();
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await 신고.이유누르기('마음에 안 듭니다');
      await 신고.다음누르기();
      await verify('"이런 것을 보지 않길 원하나요?" 완료 화면으로 이동한다', await 신고.질문읽기(), '이런 것을 보지 않길 원하나요?');
      const 글들 = await 신고.완료화면글자들();
      await verify('완료 화면에 "신고됨" 도장이 노출되지 않는다', 글들.includes('신고됨'), false);
      await verify('완료 화면에 [팔로우 해제] 줄이 노출된다', 글들.some((글) => 글.includes('팔로우 해제')), true);
      await verify('완료 화면에 [뮤트] 줄이 노출된다', 글들.some((글) => 글.includes('뮤트')), true);
      await verify('완료 화면에 [차단] 줄이 노출된다', 글들.some((글) => 글.includes('차단')), true);
      await 탭줄로돌아가기(driver);
    });
  });

  await test.case(FN_REPORT_010, async () => {
    await test.step('규칙 0개 서버에서 신고 1단계 이유 목록 끝까지 스크롤', async () => {
      await 신고시작();
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await verify('[서버 규칙을 위반합니다] 이유가 노출되지 않는다', await 신고.굴려서보이나('서버 규칙을 위반합니다'), false);
    });
  });

});
