import { defineCase, defineProcedure, test, verify, 폰에파일넣기 } from '@platform/kit';
import { 뒤로보냈다오기, 뜰때까지, 스크롤해서찾기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 글읽기, 앱id } from './helpers/app.helper.js';
import { 계정꺼내기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 게시뒤글쓰기닫힐때까지, 내프로필글수, 새게시물새로열기, 홈첫화면으로 } from './helpers/compose.helper.js';
import { 동작열기, 설정스위치맞추기 } from './helpers/profile.helper.js';
import { 끊김안내떴나 } from './helpers/signup.helper.js';
import { 대체텍스트화면 } from './pages/alt-text.page.js';
import { 제목줄 } from './helpers/system.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';

const UI_COMPOSE_021 = defineCase({
  tcId: 'MDA-UI-COMPOSE-021',
  name: '"대체 텍스트 추가" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 사진 1장 첨부 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_COMPOSE_071 = defineCase({
  tcId: 'MDA-FN-COMPOSE-071',
  name: '[새 게시물] 화면 대체 텍스트 없는 사진 글 [게시] 버튼 선택 시 "미디어에 대체 텍스트가 없습니다" 창 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 대체 텍스트 리마인더 켬 상태; [새 게시물] 화면; 본문 입력칸에 "QA 리마인더" 입력 상태; 대체 텍스트 없는 사진 1장 첨부 상태'],
  params: z.object({
    본문: z.string().min(1).max(500).describe('올릴 글 — "QA 리마인더"로 시작하고 "QA MDA-TP-014"가 든 글').default('QA 리마인더 QA MDA-TP-014'),
  }),
  expected: null,
});

const UI_COMPOSE_022 = defineCase({
  tcId: 'MDA-UI-COMPOSE-022',
  name: '사진 미리보기가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 사진 1장 첨부 상태', '일반 회원 로그인 상태; 사진 1장 첨부 상태; [대체 텍스트 추가] 화면'],
  params: null,
  expected: null,
});

const FN_COMPOSE_090 = defineCase({
  tcId: 'MDA-FN-COMPOSE-090',
  name: '[대체 텍스트 추가] 화면 다시 진입 시 대체 텍스트 입력칸에 "QA 설명"이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 사진 1장 첨부 상태; 대체 텍스트 "QA 설명" 입력 후 뒤로 나온 상태', '일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 대체 저장" 입력 상태; 대체 텍스트 "QA 설명"을 단 사진 1장 첨부 상태'],
  params: null,
  expected: null,
});

const FN_COMPOSE_088 = defineCase({
  tcId: 'MDA-FN-COMPOSE-088',
  name: '[새 게시물] 화면 대체 텍스트 10000자 사진 글 [게시] 버튼 선택 시 내 프로필에 "QA 대체 10000" 글이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 대체 10000" 입력 상태; 대체 텍스트 10000자를 단 사진 1장 첨부 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const FN_COMPOSE_089 = defineCase({
  tcId: 'MDA-FN-COMPOSE-089',
  name: '[대체 텍스트 추가] 화면 대체 텍스트 입력칸에 10001자 입력 시 대체 텍스트 입력칸에 10001자가 입력된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 사진 1장 첨부 상태; [대체 텍스트 추가] 화면'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const FN_COMPOSE_087 = defineCase({
  tcId: 'MDA-FN-COMPOSE-087',
  name: '[대체 텍스트 추가] 화면 대체 텍스트 입력 중 앱 내렸다 올리기 시 대체 텍스트 입력칸에 "QA 유지 설명"이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 사진 1장 첨부 상태; [대체 텍스트 추가] 화면; 대체 텍스트 입력칸에 "QA 유지 설명" 입력 상태'],
  techniques: ['오류 추정'],
  params: null,
  expected: null,
});

const FN_COMPOSE_094 = defineCase({
  tcId: 'MDA-FN-COMPOSE-094',
  name: '[새 게시물] 화면 대체 텍스트 10001자 사진 글 [게시] 버튼 선택 시 게시 오류 안내가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 대체 10001" 입력 상태; 대체 텍스트 10001자를 단 사진 1장 첨부 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-014',
  name: '글쓰기 — 사진에 대체 텍스트를 달고 대체 텍스트 리마인더를 거쳐 게시한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_COMPOSE_021, UI_COMPOSE_022, FN_COMPOSE_090, FN_COMPOSE_088, FN_COMPOSE_089, FN_COMPOSE_094, FN_COMPOSE_071, FN_COMPOSE_087],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 글쓰기 = new 글쓰기화면(driver);

  const 대체 = new 대체텍스트화면(driver);
  const 만자 = '설'.repeat(10_000);

  const 사진달고열기 = async <T>(본문: string, 일: (사진이름: string) => Promise<T>): Promise<T> => {
    const 사진 = await 폰에파일넣기(driver, '사진');
    try {
      await 새게시물새로열기(driver);
      if (본문 !== '') await 글쓰기.본문넣기(본문);
      await 글쓰기.첨부.파일로첨부(사진.이름);
      await 글쓰기.첨부.조각기다리기(1);
      return await 일(사진.이름);
    } finally {
      await 사진.지우기();
    }
  };

  const 대체텍스트열기 = async (): Promise<void> => {
    await 글쓰기.첨부.대체텍스트추가누르기(1);
    await 대체.떴나();
  };

  const 글사진설명보이나 = async (본문: string, 설명: string): Promise<boolean> => {
    const 사진 = `android=new UiSelector().descriptionContains(${JSON.stringify(설명)})`;
    try {
      await 스크롤해서찾기(driver, 본문, { 목록: 'list', 최대: 8 });
    } catch (err) {
      if (err instanceof Error && err.message.includes('굴려도 찾지 못했다')) return false;
      throw err;
    }
    if (await 뜰때까지(driver, 사진, 3_000)) return true;
    await driver.swipe({ direction: 'up', percent: 0.3, duration: 1_500, scrollableElement: driver.$(앱id('list')) });
    return 뜰때까지(driver, 사진, 10_000);
  };

  await test.cleanup('올린 "QA MDA-TP-014" · "QA 대체" 글 삭제 · [대체 텍스트 리마인더 추가] 끔으로 되돌리기', async () => {
    await 내글비우기(회원, 'QA MDA-TP-014');
    await 내글비우기(회원, 'QA 대체');
    await 동작열기(driver);
    await 설정스위치맞추기(driver, '대체 텍스트 리마인더 추가', false);
    await 홈첫화면으로(driver);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_COMPOSE_021, async () => {
    await test.step('첨부 조각 [대체 텍스트 추가] 버튼 선택', async () => {
      const 사진 = await 폰에파일넣기(driver, '사진');
      try {
        await 새게시물새로열기(driver);
        await 글쓰기.첨부.파일로첨부(사진.이름);
        await verify('[새 게시물] 화면에 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각기다리기(1), true, { blocker: true });
        await 글쓰기.첨부.대체텍스트추가누르기(1);
        await verify('"대체 텍스트 추가" 제목이 노출된다', await 글읽기(driver, 제목줄(), 15_000), '대체 텍스트 추가');
      } finally {
        await 사진.지우기();
      }
    });
  });

  await test.case(UI_COMPOSE_022, async () => {
    await test.step('[대체 텍스트 추가] 화면 진입', async () => {
      await 사진달고열기('', async () => {
        await verify('[새 게시물] 화면에 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각기다리기(1), true, { blocker: true });
        await 대체텍스트열기();
      });
      await verify('사진 미리보기가 노출된다', await 대체.사진보이나(), true);
      await verify('"대체 텍스트" 힌트 입력칸이 노출된다', await 대체.칸읽기(), '대체 텍스트');
      await verify('도움말(?) 버튼이 노출된다', await 대체.도움말보이나(), true);
    });
    await test.step('사진 미리보기 선택', async () => {
      await 대체.사진누르기();
      await verify('사진이 확대되어 표시된다', await 대체.확대화면떴나(), true);
      await driver.back();
      await 대체.떴나();
    });
    await test.step('도움말(?) 버튼 선택', async () => {
      await 대체.도움말누르기();
      await verify('"대체 텍스트란 무엇인가요?" 문구가 노출된다', await 대체.도움말창떴나(), true);
      await 대체.창확인누르기();
    });
  });

  await test.case(FN_COMPOSE_090, async () => {
    await test.step('대체 텍스트 "QA 설명" 입력 후 뒤로 나오기', async () => {
      await 사진달고열기('QA 대체 저장', async () => {
        await verify('[새 게시물] 화면에 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각기다리기(1), true, { blocker: true });
        await 대체텍스트열기();
        await 대체.칸넣기('QA 설명');
        await 대체.뒤로누르기();
      });
    });
    await test.step('[대체 텍스트 추가] 화면 다시 진입', async () => {
      await 대체텍스트열기();
      await verify('대체 텍스트 입력칸에 "QA 설명"이 표시된다', await 대체.칸읽기(), 'QA 설명');
      await 대체.뒤로누르기();
    });
    await test.step('대체 텍스트를 단 사진 글 [게시] 버튼 선택', async () => {
      await 글쓰기.게시누르기();
      await 게시뒤글쓰기닫힐때까지(driver);
      await 내프로필글수(driver, 'QA 대체 저장');
      await verify('게시된 글 사진의 대체 텍스트가 "QA 설명"으로 표시된다', await 글사진설명보이나('QA 대체 저장', 'QA 설명'), true);
    });
  });

  await test.case(FN_COMPOSE_088, async () => {
    await test.step('대체 텍스트 10000자 사진 글 [게시] 버튼 선택', async () => {
      await 사진달고열기('QA 대체 10000', async () => {
        await verify('[새 게시물] 화면에 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각기다리기(1), true, { blocker: true });
        await 대체텍스트열기();
        await 대체.칸넣기(만자);
        await 대체.뒤로누르기();
        await 글쓰기.게시누르기();
        await 게시뒤글쓰기닫힐때까지(driver);
      });
      await verify('내 프로필에 "QA 대체 10000" 글이 표시된다', (await 내프로필글수(driver, 'QA 대체 10000')) > 0, true);
    });
  });

  await test.case(FN_COMPOSE_089, async () => {
    await test.step('대체 텍스트 입력칸에 10001자 입력', async () => {
      await 사진달고열기('', async () => {
        await verify('[새 게시물] 화면에 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각기다리기(1), true, { blocker: true });
        await 대체텍스트열기();
      });
      await 대체.칸넣기(`${만자}설`);
      await verify('대체 텍스트 입력칸에 10001자가 입력된다', await 대체.칸글자수(), 10_001);
      await 대체.뒤로누르기();
    });
  });

  await test.case(FN_COMPOSE_094, async () => {
    await test.step('대체 텍스트 10001자 사진 글 [게시] 버튼 선택', async () => {
      const 안내 = await 사진달고열기('QA 대체 10001', async () => {
        await verify('[새 게시물] 화면에 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각기다리기(1), true, { blocker: true });
        await 대체텍스트열기();
        await 대체.칸넣기(`${만자}설`);
        await 대체.뒤로누르기();
        await 글쓰기.게시누르기();
        return 끊김안내떴나(driver, 30_000);
      });
      await verify('게시 오류 안내가 표시된다', 안내, true);
    });
  });

  await test.case(FN_COMPOSE_071, async ({ params: 입력 }) => {
    await test.step('대체 텍스트 없는 사진 글 [게시] 버튼 선택', async () => {
      await 동작열기(driver);
      await 설정스위치맞추기(driver, '대체 텍스트 리마인더 추가', true);
      await 홈첫화면으로(driver);
      const 사진 = await 폰에파일넣기(driver, '사진');
      try {
        await 새게시물새로열기(driver);
        await 글쓰기.본문넣기(입력.본문);
        await 글쓰기.첨부.파일로첨부(사진.이름);
        await verify('[새 게시물] 화면에 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각기다리기(1), true, { blocker: true });
        await 글쓰기.게시누르기();
        const 창제목 = await 글쓰기.창제목읽기();
        const 창문구 = await 글쓰기.창문구읽기();
        const 창버튼들 = await 글쓰기.창버튼들읽기();
        await verify('"미디어에 대체 텍스트가 없습니다" 창 제목이 노출된다', 창제목, '미디어에 대체 텍스트가 없습니다');
        await verify('"이미지 1개에 대체 텍스트를 입력하지 않았습니다.그대로 포스트 하시겠습니까?" 문구가 노출된다', 창문구, '이미지 1개에 대체 텍스트를 입력하지 않았습니다.그대로 포스트 하시겠습니까?');
        await verify('창에 [게시] 버튼이 노출된다', 창버튼들.includes('게시'), true);
        await verify('창에 [취소] 버튼이 노출된다', 창버튼들.includes('취소'), true);
        if (창버튼들.includes('취소')) await 글쓰기.창버튼누르기('취소');
      } finally {
        await 사진.지우기();
      }
    });
  });

  await test.case(FN_COMPOSE_087, async () => {
    await test.step('대체 텍스트 입력 중 앱 내렸다 올리기', async () => {
      await 사진달고열기('', async () => {
        await verify('[새 게시물] 화면에 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각기다리기(1), true, { blocker: true });
        await 대체텍스트열기();
      });
      await 대체.칸넣기('QA 유지 설명');
      await 뒤로보냈다오기(driver, 5);
      await 대체.떴나(10_000);
      await verify('대체 텍스트 입력칸에 "QA 유지 설명"이 표시된다', await 대체.칸읽기(), 'QA 유지 설명');
      await 대체.뒤로누르기();
    });
  });

});
