import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 서버 as 서버주소 } from './helpers/app.helper.js';
import { 서버고르기맞추기, 서버안내창보이나, 서버창글들, 서버창닫혔나, 서버창확인누르기, 누르고진행창글읽기 } from './helpers/signup.helper.js';
import { 요소글자빨간가 } from './helpers/png.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 시작화면 } from './pages/start.page.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 서버규칙화면 } from './pages/server-rules.page.js';

const FN_START_024 = defineCase({
  tcId: 'MDA-FN-START-024',
  name: '가입 경로 [서버 고르기] 화면 서버 입력칸에 "mastodon.maxihan.com" 입력 후 1초 대기 시 서버 목록 맨 위에 "mastodon.maxihan.com" 카드가 표시된다',
  platforms: ['android'],
  precondition: ['가입 경로 서버 고르기 화면'],
  params: z.object({}),
  expected: null,
});

const FN_SERVER_027 = defineCase({
  tcId: 'MDA-FN-SERVER-027',
  name: '[서버 고르기] 화면 가입 경로 [다음] 버튼 선택 시 진행 창이 노출된다',
  platforms: ['android'],
  precondition: ['가입 경로 서버 고르기 화면', '서버 입력칸에 "https://mastodon.maxihan.com/invite/qajoinmt" 입력 상태'],
  params: z.object({
    초대링크: z.string().min(1).describe('서버 입력칸에 넣을 초대 링크 — 이 서버에서 쓸 수 있는 초대 링크').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

const FN_SERVER_028 = defineCase({
  tcId: 'MDA-FN-SERVER-028',
  name: '[서버 고르기] 화면 키보드 완료 키 입력 시 진행 창이 노출된다',
  platforms: ['android'],
  precondition: ['가입 경로 서버 고르기 화면', '서버 입력칸에 "https://mastodon.maxihan.com/invite/qajoinmt" 입력 상태'],
  params: z.object({
    초대링크: z.string().min(1).describe('서버 입력칸에 넣을 초대 링크 — 이 서버에서 쓸 수 있는 초대 링크').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

const FN_SERVER_033 = defineCase({
  tcId: 'MDA-FN-SERVER-033',
  name: '[서버 고르기] 화면 서버 입력칸에 만료된 초대 링크 입력 후 [다음] 버튼 선택 시 "만료된 초대 링크" 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['가입 경로 서버 고르기 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    만료링크: z.string().min(1).describe('넣을 초대 링크 — 기간이 끝난 초대 링크').default('https://mastodon.maxihan.com/invite/qaexpird'),
  }),
  expected: null,
});

const FN_SERVER_032 = defineCase({
  tcId: 'MDA-FN-SERVER-032',
  name: '[서버 고르기] 화면 초대 링크 입력칸에 만료된 초대 링크 입력 후 창의 확인 버튼 선택 시 입력칸 아래 "이 초대 링크는 만료되었습니다." 문구가 빨간색으로 노출된다',
  platforms: ['android'],
  precondition: ['가입 경로 서버 고르기 화면', '[초대 링크 입력하기] 창'],
  techniques: ['동등 분할'],
  params: z.object({
    만료링크: z.string().min(1).describe('넣을 초대 링크 — 기간이 끝난 초대 링크').default('https://mastodon.maxihan.com/invite/qaexpird'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-189',
  name: '가입 경로 서버 고르기 — 주소와 초대 링크를 넣어 카드와 서버 규칙 이동을 보고 만료된 링크를 넣어 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_START_024, FN_SERVER_027, FN_SERVER_028, FN_SERVER_033, FN_SERVER_032],
});

test(procedure, async ({ driver }) => {
  const 서버 = new 서버고르기화면(driver);
  const 규칙 = new 서버규칙화면(driver);

  const 가입경로로 = async (): Promise<boolean> => {
    if (await 서버.초대창떴나(1_000)) await 서버.초대창취소누르기();
    if (!(await 서버창닫혔나(driver, 1_000))) await 서버창확인누르기(driver);
    await 서버고르기맞추기(driver, '가입');
    return 서버.가입경로떴나();
  };

  const 다음켜두기 = async (): Promise<void> => {
    if (await 될때까지(driver, async () => 서버.다음켜졌나(), 5_000)) return;
    const 맨위 = await 서버.맨위서버이름읽기();
    if (맨위 !== '') await 서버.서버카드누르기(맨위);
  };

  const 앱로그비우기 = async (): Promise<void> => {
    await driver.getLogs('logcat');
  };
  const 앱로그에있나 = async (조각: string): Promise<boolean> => (await driver.getLogs('logcat')).some((줄) => JSON.stringify(줄).includes(조각));

  await test.cleanup('치울 것 없음 — 가입 양식까지 가지 않는다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
    await verify('로그아웃 상태', await new 시작화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_START_024, async () => {
    await test.step('서버 입력칸에 "mastodon.maxihan.com" 입력 후 1초 대기', async () => {
      await verify('가입 경로 서버 고르기 화면', await 가입경로로(), true, { blocker: true });
      await 서버.서버칸에치기('mastodon.maxihan.com');
      await 될때까지(driver, async () => (await 서버.맨위서버이름읽기(2_000)) === 'mastodon.maxihan.com', 15_000);
      await verify('서버 목록 맨 위에 "mastodon.maxihan.com" 카드가 표시된다', await 서버.맨위서버이름읽기(), 'mastodon.maxihan.com');
      await 시작화면열기(driver);
      await new 시작화면(driver).다른서버고르기열기();
    });
  });

  await test.case(FN_SERVER_027, async ({ params: 값 }) => {
    await test.step('가입 경로 [다음] 버튼 선택', async () => {
      await verify('가입 경로 서버 고르기 화면', await 가입경로로(), true, { blocker: true });
      await 서버.서버칸적기(값.초대링크);
      await 다음켜두기();
      await verify('서버 입력칸에 "https://mastodon.maxihan.com/invite/qajoinmt" 입력 상태', await 서버.서버칸읽기(), 값.초대링크, { blocker: true });
      await 앱로그비우기();
      const 진행창글 = await 누르고진행창글읽기(driver, () => 서버.다음누르기());
      const 규칙뜸 = await 규칙.떴나(20_000);
      await verify('앱 로그에 mastodon.maxihan.com 서버 정보 요청이 남는다', await 앱로그에있나(`${서버주소}/api/`), true);
      await verify('[서버 규칙] 화면으로 이동한다', 규칙뜸, true);
      if (진행창글 === '') await verify.unread('진행 창이 노출된다', '[다음]을 누른 직후 진행 창이 금방 닫혀 못 읽었다');
      await verify('진행 창이 노출된다', 진행창글 !== '', true);
    });
  });

  await test.case(FN_SERVER_028, async ({ params: 값 }) => {
    await test.step('키보드 완료 키 입력', async () => {
      await verify('가입 경로 서버 고르기 화면', await 가입경로로(), true, { blocker: true });
      await 서버.서버칸적기(값.초대링크);
      await verify('서버 입력칸에 "https://mastodon.maxihan.com/invite/qajoinmt" 입력 상태', await 서버.서버칸읽기(), 값.초대링크, { blocker: true });
      await 앱로그비우기();
      const 진행창글 = await 누르고진행창글읽기(driver, () => 서버.키보드완료누르기());
      const 규칙뜸 = await 규칙.떴나(20_000);
      await verify('앱 로그에 mastodon.maxihan.com 서버 정보 요청이 남는다', await 앱로그에있나(`${서버주소}/api/`), true);
      await verify('[서버 규칙] 화면으로 이동한다', 규칙뜸, true);
      if (진행창글 === '') await verify.unread('진행 창이 노출된다', '완료 키를 누른 직후 진행 창이 금방 닫혀 못 읽었다');
      await verify('진행 창이 노출된다', 진행창글 !== '', true);
    });
  });

  await test.case(FN_SERVER_033, async ({ params: 값 }) => {
    await test.step('서버 입력칸에 만료된 초대 링크 입력 후 [다음] 버튼 선택', async () => {
      await verify('가입 경로 서버 고르기 화면', await 가입경로로(), true, { blocker: true });
      await 서버.서버칸적기(값.만료링크);
      await 다음켜두기();
      await 서버.다음누르기();
      const 창글 = await 서버창글들(driver);
      await verify('"만료된 초대 링크" 안내 창이 노출된다', 창글.some((글) => 글.includes('만료된 초대 링크')), true);
      if (!(await 서버창닫혔나(driver, 1_000))) await 서버창확인누르기(driver);
    });
  });

  await test.case(FN_SERVER_032, async ({ params: 값 }) => {
    await test.step('초대 링크 입력칸에 만료된 초대 링크 입력 후 창의 확인 버튼 선택', async () => {
      await verify('가입 경로 서버 고르기 화면', await 가입경로로(), true, { blocker: true });
      await 서버.초대창열기();
      await verify('[초대 링크 입력하기] 창', await 서버.초대창떴나(), true, { blocker: true });
      await 서버.초대링크적기(값.만료링크);
      await 서버.초대창다음누르기();
      await verify('입력칸 아래 "이 초대 링크는 만료되었습니다." 문구가 노출된다', await 서버.초대안내읽기(), '이 초대 링크는 만료되었습니다.');
      await verify('입력칸 아래 "이 초대 링크는 만료되었습니다." 문구가 빨간색으로 노출된다', await 요소글자빨간가(driver, 서버고르기화면.초대안내), true);
      await verify('안내 창이 노출되지 않는다', await 서버안내창보이나(driver), false);
    });
  });
});
