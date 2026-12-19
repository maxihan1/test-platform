import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA공지수, 켜진공지수, 점검읽기 } from './helpers/entry.helper.js';
import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { QA공지모두지우기, 계정꺼내기, 공지올리기, 기준으로되돌리기, 점검끄기 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 로비로, 지금장면 } from './helpers/play.helper.js';
import { HUD상단바 } from './components/hud-window.component.js';
import { 로그인화면 } from './pages/login.page.js';

const 로그인공지 = defineCase({
  tcId: 'BRMO-FN-NOTICE-002',
  name: '[QA] 공지 1건 상태에서 로그인 화면 공지 띠 읽기 시 로그인 화면 위쪽 공지 띠에 "[QA]" 공지가 표시된다',
  platforms: ['android'],
  precondition: ['[QA] 공지 1건 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    공지제목: z.string().regex(/^\[QA\]/).describe('올릴 공지 제목 — "[QA]" 로 시작').default('[QA] 제목'),
    공지본문: z.string().min(1).describe('올릴 공지 본문').default('본문'),
  }),
  expected: null,
});

const 로비공지 = defineCase({
  tcId: 'BRMO-FN-NOTICE-003',
  name: '[QA] 공지 1건 상태에서 로비 공지 띠 읽기 시 로비 위쪽 공지 띠에 "[QA]" 공지가 표시된다',
  platforms: ['android'],
  precondition: ['[QA] 공지 1건 상태'],
  params: null,
  expected: null,
});

const 공지머리 = defineCase({
  tcId: 'BRMO-FN-NOTICE-006',
  name: '[QA] 공지 1건 상태에서 공지 띠 "[공지]" 색 읽기 시 공지 띠에 "[공지]" 가 노출된다',
  platforms: ['android'],
  precondition: ['[QA] 공지 1건 상태'],
  params: null,
  expected: null,
});

const 공지바탕 = defineCase({
  tcId: 'BRMO-FN-NOTICE-007',
  name: '[QA] 공지 1건 상태에서 공지 띠 바탕 색 읽기 시 공지 띠 바탕이 반투명 검정으로 표시된다',
  platforms: ['android'],
  precondition: ['[QA] 공지 1건 상태'],
  params: null,
  expected: null,
});

const 한줄 = defineCase({
  tcId: 'BRMO-FN-NOTICE-008',
  name: '긴 [QA] 공지 1건 상태에서 공지 띠 줄 수 읽기 시 공지 띠 글이 한 줄로 표시된다',
  platforms: ['android'],
  precondition: ['긴 [QA] 공지 1건 상태'],
  params: z.object({ 긴본문: z.string().min(80).describe('긴 공지 본문 — 80자 이상').default('QA 긴 공지 본문입니다 '.repeat(8)) }),
  expected: null,
});

const 공지없음 = defineCase({
  tcId: 'BRMO-FN-NOTICE-010',
  name: '공지 · 점검 없음 상태에서 공지 없이 로그인 화면 공지 띠 읽기 시 공지 띠가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['공지 · 점검 없음 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 공지하나 = defineCase({
  tcId: 'BRMO-FN-NOTICE-011',
  name: '공지 1건 상태에서 공지 1건으로 로그인 화면 공지 띠 읽기 시 공지 띠가 노출된다',
  platforms: ['android'],
  precondition: ['공지 1건 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 새공지 = defineCase({
  tcId: 'BRMO-FN-NOTICE-001',
  name: '로그인 화면 운영툴로 공지 등록 후 1분 기다리기 시 공지 띠에 새 공지가 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(Device VISION 이 게임 명령을 HTTP 502 로 거절했습니다)',
  precondition: ['로그인 화면'],
  params: z.object({ 새공지제목: z.string().regex(/^\[QA\]/).describe('새로 올릴 공지 제목 — "[QA]" 로 시작').default('[QA] 새 공지') }),
  expected: null,
});

const 다음공지 = defineCase({
  tcId: 'BRMO-FN-NOTICE-009',
  name: '[QA] 공지 2건 상태에서 공지 띠를 10초 지켜보기 시 10초 뒤 다음 공지로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-NOTICE-001 가 통과하지 못해 실행되지 않음)',
  precondition: ['[QA] 공지 2건 상태'],
  params: z.object({ 허용오차초: z.number().min(0).describe('공지 넘김 간격 허용 오차(초) — test-design 허용 오차').default(1) }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-101',
  name: '공지 — 로그인 화면에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: [],
  cases: [로그인공지, 로비공지, 공지머리, 공지바탕, 한줄, 공지없음, 공지하나, 다음공지, 새공지],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 상단바 = new HUD상단바(game);
  const 공지모양 = `[공지] ${params.공지제목} — ${params.공지본문}`;
  const 로그인공지글 = async (): Promise<string | null> => (await 로그인화면.열기(game)).공지글();
  const QA공지하나 = async (): Promise<number> => {
    if ((await QA공지수(admin)) !== 1) {
      await QA공지모두지우기(admin);
      await 공지올리기(admin, params.공지제목 ?? '[QA] 제목', params.공지본문 ?? '본문');
    }
    return QA공지수(admin);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(로그인공지, async () => {
    await test.step('운영툴로 [QA] 공지 1건 올리기', async () => {
      await verify('[QA] 공지 1건 상태', await QA공지하나(), 1, { blocker: true });
    });
    await test.step('로그인 화면 공지 띠 읽기', async () => {
      const 글 = await 바뀔때까지읽기(로그인공지글, (값) => (값 ?? '').includes('[QA]'), 75);
      await verify('로그인 화면 위쪽 공지 띠에 "[QA]" 공지가 표시된다', 글, 공지모양);
    });
  });

  await test.case(로비공지, async () => {
    await test.step('운영툴 [QA] 공지 1건 확인', async () => {
      await verify('[QA] 공지 1건 상태', await QA공지하나(), 1, { blocker: true });
    });
    await test.step('로비 공지 띠 읽기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      const 글 = await 바뀔때까지읽기(async () => 상단바.공지글(), (값) => (값 ?? '').includes('[QA]'), 75);
      await verify('로비 위쪽 공지 띠에 "[QA]" 공지가 표시된다', 글, 공지모양);
    });
  });

  await test.case(공지머리, async () => {
    await test.step('로그인 화면으로 나가 [QA] 공지 띠 기다리기', async () => {
      await verify('[QA] 공지 1건 상태', await QA공지하나(), 1, { blocker: true });
      await 로그인화면으로(game);
    });
    await test.step('공지 띠 "[공지]" 색 읽기', async () => {
      const 글 = await 바뀔때까지읽기(로그인공지글, (값) => (값 ?? '').includes('[QA]'), 75);
      await verify('공지 띠에 "[공지]" 가 노출된다', 글, 공지모양);
    });
  });

  await test.case(공지바탕, async () => {
    await test.step('로그인 화면에서 [QA] 공지 띠 기다리기', async () => {
      await verify('[QA] 공지 1건 상태', await QA공지하나(), 1, { blocker: true });
      await 로그인화면으로(game);
      const 글 = await 바뀔때까지읽기(로그인공지글, (값) => (값 ?? '').includes('[QA]'), 75);
      await verify('로그인 화면 공지 띠에 "[QA]" 공지가 노출된다', 글, 공지모양, { blocker: true });
    });
    await test.step('공지 띠 바탕 색 읽기', async () => {
      const 색 = await (await 로그인화면.열기(game)).공지바탕색();
      const 검정 = await verify('공지 띠 바탕이 검정으로 표시된다', (색 ?? []).slice(0, 3).join(','), '0,0,0');
      const 반투명 = await verify('공지 띠 바탕이 반투명으로 표시된다', 색 !== null && (색[3] ?? 1) > 0 && (색[3] ?? 1) < 1, true);
      await verify('공지 띠 바탕이 반투명 검정으로 표시된다', 검정 && 반투명, true);
    });
  });

  await test.case(한줄, async ({ params: 칸 }) => {
    await test.step('운영툴로 긴 [QA] 공지 1건 올리기', async () => {
      await QA공지모두지우기(admin);
      await 공지올리기(admin, '[QA] 긴 공지', 칸.긴본문);
      await verify('긴 [QA] 공지 1건 상태', await QA공지수(admin), 1, { blocker: true });
    });
    await test.step('공지 띠 줄 수 읽기', async () => {
      await 로그인화면으로(game);
      const 창 = await 로그인화면.열기(game);
      await 바뀔때까지읽기(async () => 창.공지글(), (값) => (값 ?? '').includes('[QA] 긴 공지'), 75);
      const 원문 = (await 창.공지원문()) ?? '';
      await verify('공지 띠 글이 한 줄로 표시된다', 원문.split('\n').length, 1);
    });
  });

  await test.case(공지없음, async () => {
    await test.step('운영툴로 QA 공지를 지우고 점검 끄기', async () => {
      await QA공지모두지우기(admin);
      await 점검끄기(admin);
      await verify('공지 · 점검 없음 상태', (await 켜진공지수(admin)) === 0 && !(await 점검읽기(admin)).enabled, true, { blocker: true });
    });
    await test.step('공지 없이 로그인 화면 공지 띠 읽기', async () => {
      await 로그인화면으로(game);
      const 글 = await 바뀔때까지읽기(로그인공지글, (값) => 값 === null, 75);
      await verify('공지 띠가 노출되지 않는다', 글 !== null, false);
    });
  });

  await test.case(공지하나, async () => {
    await test.step('운영툴로 공지 1건 올리기', async () => {
      await verify('로그인 화면이 노출된다', await 지금장면(game), '로그인', { blocker: true });
      await verify('공지 1건 상태', (await QA공지하나()) === 1 && (await 켜진공지수(admin)) === 1, true, { blocker: true });
    });
    await test.step('공지 1건으로 로그인 화면 공지 띠 읽기', async () => {
      const 글 = await 바뀔때까지읽기(로그인공지글, (값) => 값 !== null, 75);
      await verify('공지 띠가 노출된다', 글 !== null, true);
    });
  });

  await test.case(다음공지, async ({ params: 칸 }) => {
    await test.step('운영툴로 [QA] 공지 2건 올리기', async () => {
      await QA공지모두지우기(admin);
      await 공지올리기(admin, '[QA] 첫 공지', '첫 본문');
      await 공지올리기(admin, '[QA] 둘째 공지', '둘째 본문');
      await verify('[QA] 공지 2건 상태', await QA공지수(admin), 2, { blocker: true });
      await 바뀔때까지읽기(로그인공지글, (값) => (값 ?? '').includes('둘째 공지'), 90);
    });
    await test.step('공지 띠를 10초 지켜보기', async () => {
      const 앞글 = await 로그인공지글();
      const 첫바뀜글 = await 바뀔때까지읽기(로그인공지글, (값) => 값 !== 앞글, 15);
      const 첫때 = Date.now();
      const 둘째바뀜글 = await 바뀔때까지읽기(로그인공지글, (값) => 값 !== 첫바뀜글, 15);
      const 간격 = (Date.now() - 첫때) / 1000;
      const 바뀜 = await verify('공지 띠가 다른 공지로 바뀐다', 둘째바뀜글 !== 첫바뀜글, true);
      const 때 = await verify('공지 띠가 10초 간격으로 바뀐다', Math.abs(간격 - 10) <= 칸.허용오차초, true);
      await verify('10초 뒤 다음 공지로 표시된다', 바뀜 && 때, true);
    });
  });

  await test.case(새공지, async ({ params: 칸 }) => {
    await test.step('운영툴로 공지 등록 후 1분 기다리기', async () => {
      await 로그인화면으로(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await 공지올리기(admin, 칸.새공지제목, '새 공지 본문');
      const 글 = await 바뀔때까지읽기(로그인공지글, (값) => (값 ?? '').includes(칸.새공지제목), 75);
      await verify('공지 띠에 새 공지가 표시된다', 글, 칸.새공지제목);
    });
  });
});
