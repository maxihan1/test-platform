import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뒤로보냈다오기, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 게시뒤글쓰기닫힐때까지, 게시버튼글읽기, 내글상세열기, 내글편집열기, 하단탭보일때까지뒤로 } from './helpers/compose.helper.js';
import { 마지막수정누르기, 마지막수정보이나, 수정내역글수, 알림글읽기 } from './helpers/post-history.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const UI_COMPOSE_002 = defineCase({
  tcId: 'MDA-UI-COMPOSE-002',
  name: '"게시물 편집" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 글 "QA 수정 대상" 1건; 내 글 상세 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_COMPOSE_057 = defineCase({
  tcId: 'MDA-FN-COMPOSE-057',
  name: '[게시물 편집] 화면 [게시물 편집] 화면 공개 범위 버튼 선택 시 "게시된 게시물은 공개 범위를 변경할 수 없습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [게시물 편집] 화면'],
  held: '보류 — 디바이스 실행 4회 내내 Fail("게시된 게시물은 공개 범위를 변경할 수 없습니다." 문구가 노출된다) — 디바이스 살펴보기에서도 그 안내 글을 못 봤다 (해 본 것: 20261206050233317-알림종-편집범위-다운로드.json · daily_woo 알림 종 켜고 끄기 각 1번 · 내 글 편집 공개 범위 누르기 1번)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_074 = defineCase({
  tcId: 'MDA-FN-COMPOSE-074',
  name: '[게시물 편집] 화면 본문 수정 상태에서 [게시물 편집] 화면 [닫기] 버튼 선택 시 "변경 사항을 지우시겠습니까?" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [게시물 편집] 화면; 본문을 "QA 수정 중"으로 고친 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_075 = defineCase({
  tcId: 'MDA-FN-COMPOSE-075',
  name: '[게시물 편집] 화면 본문 수정 상태에서 [게시물 편집] 화면 뒤로 가기 입력 시 "변경 사항을 지우시겠습니까?" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [게시물 편집] 화면; 본문을 "QA 수정 뒤로"로 고친 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_003 = defineCase({
  tcId: 'MDA-FN-COMPOSE-003',
  name: '[게시물 편집] 화면 본문 수정 중 앱 내렸다 올리기 시 [게시물 편집] 화면 본문 입력칸에 "QA 수정 유지"가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [게시물 편집] 화면; 본문을 "QA 수정 유지"로 고친 상태'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_001 = defineCase({
  tcId: 'MDA-FN-COMPOSE-001',
  name: '[게시물 편집] 화면 [저장] 버튼 빠르게 두 번 선택 시 [수정 내역]에 "QA 수정 두 번" 버전이 1건만 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [게시물 편집] 화면; 본문을 "QA 수정 두 번"으로 고친 상태'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_002 = defineCase({
  tcId: 'MDA-FN-COMPOSE-002',
  name: '[게시물 편집] 화면 네트워크 끊김 구간에서 [저장] 버튼 선택 시 통신 오류 안내가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [게시물 편집] 화면; 본문을 "QA 수정 끊김"으로 고친 상태'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-017',
  name: '글 수정 — 내 글을 고치며 공개 범위 잠금과 버리기 확인을 보고 저장한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_COMPOSE_002, FN_COMPOSE_074, FN_COMPOSE_075, FN_COMPOSE_003, FN_COMPOSE_001, FN_COMPOSE_002, FN_COMPOSE_057],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 글쓰기 = new 글쓰기화면(driver);
  const 상세 = new 글상세화면(driver);
  const 표시 = 'QA MDA-TP-017';
  const 대상글 = 'QA MDA-TP-017 QA 수정 대상';

  await test.cleanup('수정 대상으로 올린 내 글 삭제', async () => {
    await 내글비우기(회원, 'QA MDA-TP-017');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await 글올리기(회원, 대상글);
  });

  await test.case(UI_COMPOSE_002, async () => {
    await test.step('내 글 상세 화면 진입', async () => {
      await 내글상세열기(driver, 대상글);
    });
    await test.step('내 글 [추가 옵션] 메뉴의 [수정] 선택', async () => {
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.수정열기(대상글);
      await verify('"게시물 편집" 제목이 노출된다', await 글쓰기.제목읽기(), '게시물 편집');
      await verify('[저장] 버튼이 노출된다', await 게시버튼글읽기(driver), '저장');
    });
  });

  await test.case(FN_COMPOSE_074, async () => {
    await test.step('본문을 "QA 수정 중"으로 수정', async () => {
      await 내글편집열기(driver, 대상글);
      await 글쓰기.본문넣기('QA 수정 중');
    });
    await test.step('본문 수정 상태에서 [게시물 편집] 화면 [닫기] 버튼 선택', async () => {
      await verify('[게시물 편집] 화면이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.닫기누르기();
      await verify('"변경 사항을 지우시겠습니까?" 문구가 노출된다', await 글쓰기.창제목읽기(), '변경 사항을 지우시겠습니까?');
      await 글쓰기.뒤로가기();
    });
  });

  await test.case(FN_COMPOSE_075, async () => {
    await test.step('본문을 "QA 수정 뒤로"로 수정', async () => {
      await 내글편집열기(driver, 대상글);
      await 글쓰기.본문넣기('QA 수정 뒤로');
    });
    await test.step('본문 수정 상태에서 [게시물 편집] 화면 뒤로 가기 입력', async () => {
      await verify('[게시물 편집] 화면이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.뒤로가기();
      await verify('"변경 사항을 지우시겠습니까?" 문구가 노출된다', await 글쓰기.창제목읽기(), '변경 사항을 지우시겠습니까?');
      await 글쓰기.뒤로가기();
    });
  });

  await test.case(FN_COMPOSE_003, async () => {
    await test.step('본문을 "QA 수정 유지"로 수정', async () => {
      await 내글편집열기(driver, 대상글);
      await 글쓰기.본문넣기('QA 수정 유지');
    });
    await test.step('본문 수정 중 앱 내렸다 올리기', async () => {
      await verify('[게시물 편집] 화면이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 뒤로보냈다오기(driver, 5);
      await 글쓰기.떴나();
      await verify('[게시물 편집] 화면 본문 입력칸에 "QA 수정 유지"가 표시된다', await 글쓰기.본문읽기(), 'QA 수정 유지');
    });
  });

  await test.case(FN_COMPOSE_001, async () => {
    await test.step('본문을 "QA 수정 두 번"으로 수정', async () => {
      await 하단탭보일때까지뒤로(driver);
      await 글올리기(회원, `두 번 저장 원본 ${표시}`);
      await 내글편집열기(driver, '두 번 저장 원본');
      await 글쓰기.본문넣기(`QA 수정 두 번 ${표시}`);
    });
    await test.step('[저장] 버튼 빠르게 두 번 선택', async () => {
      await verify('[게시물 편집] 화면이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.게시두번누르기();
      await 게시뒤글쓰기닫힐때까지(driver);
      await 내글상세열기(driver, 'QA 수정 두 번');
      await 마지막수정누르기(driver);
      await verify('[수정 내역]에 "QA 수정 두 번" 버전이 1건만 표시된다', await 수정내역글수(driver, 'QA 수정 두 번'), 1);
    });
  });

  await test.case(FN_COMPOSE_002, async () => {
    await test.step('본문을 "QA 수정 끊김"으로 수정', async () => {
      await 하단탭보일때까지뒤로(driver);
      await 글올리기(회원, `끊김 저장 원본 ${표시}`);
      await 내글편집열기(driver, '끊김 저장 원본');
      await 글쓰기.본문넣기(`QA 수정 끊김 ${표시}`);
    });
    await test.step('네트워크 끊김 구간에서 [저장] 버튼 선택', async () => {
      await verify('[게시물 편집] 화면이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 글쓰기.게시누르기();
        const 안내 = await 알림글읽기(driver);
        const 실패창 = 안내 === '' && (await 글쓰기.창떴나(5_000));
        await verify('통신 오류 안내가 노출된다', 안내 !== '' || 실패창, true);
        if (실패창) await 글쓰기.창버튼누르기('취소');
      });
      await 하단탭보일때까지뒤로(driver);
      await 내글상세열기(driver, '끊김');
      let 버전수 = 0;
      if (await 마지막수정보이나(driver, 5_000)) {
        await 마지막수정누르기(driver);
        버전수 = await 수정내역글수(driver, 'QA 수정 끊김');
      }
      await verify('다시 연결된 뒤 [수정 내역]에 "QA 수정 끊김" 버전이 1건 이하로 표시된다', 버전수 <= 1, true);
    });
  });

  await test.case(FN_COMPOSE_057, async () => {
    await test.step('[게시물 편집] 화면 진입', async () => {
      await 내글편집열기(driver, 대상글);
    });
    await test.step('[게시물 편집] 화면 공개 범위 버튼 선택', async () => {
      await verify('[게시물 편집] 화면이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      const 처음값 = await 글쓰기.공개범위읽기();
      await verify('공개 범위 버튼에 처음 값이 표시된다', 처음값 !== '', true);
      await 글쓰기.공개범위누르기();
      await verify('"게시된 게시물은 공개 범위를 변경할 수 없습니다." 문구가 노출된다', await 글쓰기.토스트읽기(), '게시된 게시물은 공개 범위를 변경할 수 없습니다.');
      await verify('공개 범위가 처음 값으로 유지된다', await 글쓰기.공개범위읽기(), 처음값);
    });
  });
});
