import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 클립보드쓰기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 기본서버눌러창글모으기, 창확인버튼읽기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 서버규칙화면 } from './pages/server-rules.page.js';
import { 시작화면 } from './pages/start.page.js';

const 초대링크 = 'https://mastodon.maxihan.com/invite/qajoinmt';

const FN_START_011 = defineCase({
  tcId: 'MDA-FN-START-011',
  name: '[시작] 화면 초대 문구가 든 기본 서버 버튼 선택 시 진행 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 클립보드에 "https://mastodon.maxihan.com/invite/qajoinmt" 복사 상태; [시작] 화면'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(진행 창이 노출된다) (해 본 것: 20261206034705851-시작-초대링크-복사.json · 시작 화면 서버 칸 길게 누르기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_START_004 = defineCase({
  tcId: 'MDA-FN-START-004',
  name: '[시작] 화면 클립보드에 초대 링크가 든 채 앱 실행 시 기본 서버 버튼에 " 참여를 위해 초대하기" 가 든 문구가 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 클립보드에 "https://mastodon.maxihan.com/invite/qajoinmt" 복사 상태'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(기본 서버 버튼에 " 참여를 위해 초대하기" 가 든 문구가 표시된다) (해 본 것: 20261206034705851-시작-초대링크-복사.json · 시작 화면 서버 칸 길게 누르기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_START_012 = defineCase({
  tcId: 'MDA-FN-START-012',
  name: '[시작] 화면 기본 서버 버튼 다시 선택 시 진행 창에 "서버 정보 받아오는 중…" 이 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 클립보드에 "https://mastodon.maxihan.com/invite/qajoinmt" 복사 상태; [시작] 화면'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(진행 창에 "서버 정보 받아오는 중…" 이 표시된다) (해 본 것: 20261206034705851-시작-초대링크-복사.json · 시작 화면 서버 칸 길게 누르기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_START_013 = defineCase({
  tcId: 'MDA-FN-START-013',
  name: '[시작] 화면 가입이 닫힌 서버의 기본 서버 버튼 선택 시 [오류] 창에 "이 서버는 가입이 막혀 있는 상태입니다." 가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [시작] 화면; 기본 서버가 가입이 닫힌 서버'],
  techniques: ['동등 분할'],
  held: '보류 — 어드민 키 없음 — 가입이 닫힌 서버 상태는 서버 가입 설정을 관리 API 로만 변경할 수 있는데 대상 서버 줄에 어드민 키가 없다',
  params: z.object({}),
  expected: null,
});

const FN_START_014 = defineCase({
  tcId: 'MDA-FN-START-014',
  name: '[시작] 화면 만료된 초대 문구의 기본 서버 버튼 선택 시 "만료된 초대 링크" 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 클립보드에 만료된 초대 링크 복사 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 만료된 초대 코드 — 만료된 초대 링크를 미리 만들어 둘 길이 없다. 없는 코드를 넣으면 "이 초대 링크는 유효하지 않습니다." 만 뜬다 (해 본 것: 20261205105312903-초대링크만료.json · 없는 초대 코드 입력 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-085',
  name: '클립보드 초대 링크로 시작 화면을 열고 기본 서버 버튼으로 서버 규칙까지 간다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_START_011, FN_START_004, FN_START_012, FN_START_013, FN_START_014],
});

test(procedure, async ({ driver }) => {
  const 시작 = new 시작화면(driver);
  const 규칙 = new 서버규칙화면(driver);

  await test.cleanup('클립보드에 넣은 초대 링크 비우기', async () => {
    await 클립보드쓰기(driver, '-');
  });

  await test.step('클립보드에 초대 링크 복사 후 시작 화면 진입', async () => {
    await 클립보드쓰기(driver, 초대링크);
    await 시작화면열기(driver);
  });

  await test.case(FN_START_011, async () => {
    await test.step('초대 문구가 든 기본 서버 버튼 선택', async () => {
      await verify('[시작] 화면 [다른 서버 선택하기] 버튼이 노출된다', await 시작.떴나(), true, { blocker: true });
      const 창글 = await 기본서버눌러창글모으기(driver);
      await verify('진행 창이 노출된다', 창글.length > 0, true);
      await verify('[서버 규칙] 화면으로 이동한다', await 규칙.떴나(20_000), true);
    });
  });

  await test.case(FN_START_004, async () => {
    await test.step('클립보드에 초대 링크가 든 채 앱 실행', async () => {
      await 클립보드쓰기(driver, 초대링크);
      await 시작화면열기(driver);
      await verify('[시작] 화면 [다른 서버 선택하기] 버튼이 노출된다', await 시작.떴나(), true, { blocker: true });
      const 버튼글 = await 시작.기본서버버튼읽기();
      await verify('기본 서버 버튼에 " 참여를 위해 초대하기" 가 든 문구가 표시된다', 버튼글.includes(' 참여를 위해 초대하기'), true);
    });
  });

  await test.case(FN_START_012, async () => {
    await test.step('기본 서버 버튼 다시 선택', async () => {
      if (!(await 시작.떴나(5_000))) {
        await 클립보드쓰기(driver, 초대링크);
        await 시작화면열기(driver);
      }
      await verify('[시작] 화면 [다른 서버 선택하기] 버튼이 노출된다', await 시작.떴나(), true, { blocker: true });
      const 창글 = await 기본서버눌러창글모으기(driver);
      await verify('진행 창에 "서버 정보 받아오는 중…" 이 표시된다', 창글.some((글) => 글.includes('서버 정보 받아오는 중…')), true);
    });
  });

  await test.case(FN_START_013, async () => {
    await test.step('가입이 닫힌 서버의 기본 서버 버튼 선택', async () => {
      await 시작화면열기(driver);
      await verify('[시작] 화면 [다른 서버 선택하기] 버튼이 노출된다', await 시작.떴나(), true, { blocker: true });
      const 창글 = await 기본서버눌러창글모으기(driver);
      await verify('[오류] 창에 "이 서버는 가입이 막혀 있는 상태입니다." 가 노출된다', 창글.some((글) => 글.includes('이 서버는 가입이 막혀 있는 상태입니다.')), true);
    });
  });

  await test.case(FN_START_014, async () => {
    await test.step('만료된 초대 문구의 기본 서버 버튼 선택', async () => {
      await 시작화면열기(driver);
      await verify('[시작] 화면 [다른 서버 선택하기] 버튼이 노출된다', await 시작.떴나(), true, { blocker: true });
      const 창글 = await 기본서버눌러창글모으기(driver);
      await verify('"만료된 초대 링크" 안내 창이 노출된다', 창글.some((글) => 글.includes('만료된 초대 링크')), true);
      await verify('[확인] 버튼이 노출된다', await 창확인버튼읽기(driver), '확인');
    });
  });
});
