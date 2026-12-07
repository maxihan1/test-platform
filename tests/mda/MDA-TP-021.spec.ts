import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 공유받기화면 } from './pages/share-receive.page.js';

const FN_SHARE_002 = defineCase({
  tcId: 'MDA-FN-SHARE-002',
  name: '[공유받기] 화면 딥링크 mastodon://share?text=QA공유 진입 시 계정 선택 창 없이 [새 게시물] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 로그인 계정 1개 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_SHARE_008 = defineCase({
  tcId: 'MDA-FN-SHARE-008',
  name: '[공유받기] 화면 딥링크 mastodon://share?text=QA본문만 진입 시 본문 입력칸에 "QA본문만"이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 로그인 계정 1개 상태'],
  params: z.object({}),
  expected: null,
});

const FN_SHARE_011 = defineCase({
  tcId: 'MDA-FN-SHARE-011',
  name: '[공유받기] 화면 공유로 진입한 [새 게시물] 화면 [닫기] 선택 후 [지우기] 선택 시 앱 화면이 닫힌다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 딥링크 mastodon://share?text=QA닫기 로 진입한 [새 게시물] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_SHARE_009 = defineCase({
  tcId: 'MDA-FN-SHARE-009',
  name: '[공유받기] 화면 딥링크 mastodon://share/extra?text=QA 진입 시 "Unexpected intent URI" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_SHARE_004 = defineCase({
  tcId: 'MDA-FN-SHARE-004',
  name: '[공유받기] 화면 ACTION_SEND 텍스트 공유로 앱 진입 시 본문 입력칸에 "QA 제목", 줄바꿈, "QA 본문" 순서로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 제목 "QA 제목"과 본문 "QA 본문"을 실은 텍스트 공유'],
  held: '보류 — ACTION_SEND 공유를 보내는 kit 도구가 정해지지 않았다. 딥링크 공유만 된다 (해 본 것: 20261205104540516-공유보내기.json · 공유 딥링크 1번)',
  params: z.object({}),
  expected: null,
});

const FN_SHARE_005 = defineCase({
  tcId: 'MDA-FN-SHARE-005',
  name: '[공유받기] 화면 ACTION_SEND 사진 1장 공유로 앱 진입 시 첨부 조각이 1개 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 디바이스에 png 사진 1장', '일반 회원 로그인 상태; 디바이스에 png 사진 2장; 디바이스에 mp4 영상 1개'],
  held: '보류 — ACTION_SEND 공유를 보내는 kit 도구가 정해지지 않았다. 딥링크 공유만 된다 (해 본 것: 20261205104540516-공유보내기.json · 공유 딥링크 1번)',
  params: z.object({}),
  expected: null,
});

const FN_SHARE_006 = defineCase({
  tcId: 'MDA-FN-SHARE-006',
  name: '[공유받기] 화면 ACTION_SEND_MULTIPLE 사진 5장 공유로 앱 진입 시 "4개의 미디어를 초과해서 첨부할 수 없습니다" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 디바이스에 png 사진 5장'],
  techniques: ['동등 분할'],
  held: '보류 — ACTION_SEND 공유를 보내는 kit 도구가 정해지지 않았다. 딥링크 공유만 된다 (해 본 것: 20261205104540516-공유보내기.json · 공유 딥링크 1번)',
  params: z.object({}),
  expected: null,
});

const FN_SHARE_007 = defineCase({
  tcId: 'MDA-FN-SHARE-007',
  name: '[공유받기] 화면 ACTION_SEND txt 파일 공유로 앱 진입 시 "파일은 지원되지 않는 타입입니다" 가 든 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 디바이스 다운로드 폴더에 txt 파일 1개'],
  techniques: ['동등 분할'],
  held: '보류 — ACTION_SEND 공유를 보내는 kit 도구가 정해지지 않았다. 딥링크 공유만 된다 (해 본 것: 20261205104540516-공유보내기.json · 공유 딥링크 1번)',
  params: z.object({}),
  expected: null,
});

const FN_SHARE_010 = defineCase({
  tcId: 'MDA-FN-SHARE-010',
  name: '[공유받기] 화면 공유 화면에 다른 인텐트 동작으로 앱 진입 시 "Unexpected intent action" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 공유 화면에 다른 인텐트 동작을 보내는 kit 도구가 정해지지 않았다. 딥링크 공유만 된다 (해 본 것: 20261205104540516-공유보내기.json · 공유 딥링크 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-021',
  name: '공유받기 — 다른 앱에서 글을 공유받아 글쓰기를 열고 닫는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [FN_SHARE_002, FN_SHARE_008, FN_SHARE_011, FN_SHARE_009, FN_SHARE_004, FN_SHARE_005, FN_SHARE_006, FN_SHARE_007, FN_SHARE_010],
});

test(procedure, async ({ driver }) => {
  const 공유 = new 공유받기화면(driver);
  const 홈 = new 홈화면(driver);

  const 공유글버리기 = async (): Promise<void> => {
    if (!(await 공유.떴나(3_000))) return;
    await 공유.글쓰기.닫기누르기();
    if (await 공유.글쓰기.창떴나(5_000)) await 공유.글쓰기.창버튼누르기('지우기');
    await 공유.닫혔나();
  };

  const 홈으로 = async (): Promise<void> => {
    await 공유글버리기();
    await driver.activateApp(꾸러미);
    await 홈에들어가기(driver);
  };

  await test.cleanup('공유로 연 글쓰기 화면 닫기', async () => {
    await 공유글버리기();
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_SHARE_002, async () => {
    await test.step('딥링크 mastodon://share?text=QA공유 진입', async () => {
      await verify('홈 타임라인 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 공유.딥링크로열기('mastodon://share?text=QA공유');
      await verify('계정 선택 창 없이 [새 게시물] 화면으로 이동한다', (await 공유.떴나()) && (await 공유.글쓰기.떴나()), true);
    });
  });

  await test.case(FN_SHARE_008, async () => {
    await test.step('앞서 공유로 연 글쓰기 화면 닫기', async () => {
      await 홈으로();
    });
    await test.step('딥링크 mastodon://share?text=QA본문만 진입', async () => {
      await 공유.딥링크로열기('mastodon://share?text=QA본문만');
      await verify('[공유받기] 화면이 노출된다', (await 공유.떴나()) && (await 공유.글쓰기.떴나()), true, { blocker: true });
      await verify('본문 입력칸에 "QA본문만"이 표시된다', await 공유.글쓰기.본문읽기(), 'QA본문만');
      await verify('첨부 조각이 노출되지 않는다', await 공유.글쓰기.첨부.조각수(), 0);
    });
  });

  await test.case(FN_SHARE_011, async () => {
    await test.step('딥링크 mastodon://share?text=QA닫기 로 글쓰기 화면 열기', async () => {
      await 홈으로();
      await 공유.딥링크로열기('mastodon://share?text=QA닫기');
      await verify('[공유받기] 화면이 노출된다', (await 공유.떴나()) && (await 공유.글쓰기.떴나()), true, { blocker: true });
    });
    await test.step('공유로 진입한 [새 게시물] 화면 [닫기] 선택 후 [지우기] 선택', async () => {
      await 공유.글쓰기.닫기누르기();
      if (await 공유.글쓰기.창떴나(10_000)) await 공유.글쓰기.창버튼누르기('지우기');
      await verify('앱 화면이 닫힌다', await 공유.닫혔나(), true);
    });
  });

  await test.case(FN_SHARE_009, async () => {
    await test.step('딥링크 mastodon://share/extra?text=QA 진입', async () => {
      await 홈으로();
      await verify('홈 타임라인 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 공유.딥링크로열기('mastodon://share/extra?text=QA');
      await verify('"Unexpected intent URI" 토스트가 노출된다', await 홈.토스트읽기(15_000), 'Unexpected intent URI');
      await verify('공유 화면이 닫힌다', await 공유.닫혔나(), true);
    });
  });

  await test.case(FN_SHARE_004, async () => {
    await test.step('ACTION_SEND 텍스트 공유로 앱 진입', async () => {
      await 홈으로();
      await verify('홈 타임라인 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await verify('본문 입력칸에 "QA 제목", 줄바꿈, "QA 본문" 순서로 표시된다', await 공유.글쓰기.본문읽기(), 'QA 제목\nQA 본문');
    });
  });

  await test.case(FN_SHARE_005, async () => {
    await test.step('ACTION_SEND 사진 1장 공유로 앱 진입', async () => {
      await 홈으로();
      await verify('홈 타임라인 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await verify('첨부 조각이 1개 표시된다', await 공유.글쓰기.첨부.조각수(), 1);
    });
    await test.step('ACTION_SEND_MULTIPLE 사진 2장과 영상 1개 공유로 앱 진입', async () => {
      await verify('첨부 조각이 3개 표시된다', await 공유.글쓰기.첨부.조각수(), 3);
    });
  });

  await test.case(FN_SHARE_006, async () => {
    await test.step('ACTION_SEND_MULTIPLE 사진 5장 공유로 앱 진입', async () => {
      await 홈으로();
      await verify('홈 타임라인 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await verify('"4개의 미디어를 초과해서 첨부할 수 없습니다" 토스트가 노출된다', await 홈.토스트읽기(15_000), '4개의 미디어를 초과해서 첨부할 수 없습니다');
    });
  });

  await test.case(FN_SHARE_007, async () => {
    await test.step('ACTION_SEND txt 파일 공유로 앱 진입', async () => {
      await 홈으로();
      await verify('홈 타임라인 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await verify('"파일은 지원되지 않는 타입입니다" 가 든 토스트가 노출된다', (await 홈.토스트읽기(15_000)).includes('파일은 지원되지 않는 타입입니다'), true);
    });
  });

  await test.case(FN_SHARE_010, async () => {
    await test.step('공유 화면에 다른 인텐트 동작으로 앱 진입', async () => {
      await 홈으로();
      await verify('홈 타임라인 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await verify('"Unexpected intent action" 토스트가 노출된다', await 홈.토스트읽기(15_000), 'Unexpected intent action');
      await verify('공유 화면이 닫힌다', await 공유.닫혔나(), true);
    });
  });
});
