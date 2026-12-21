import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM골드 } from './helpers/gm.helper.js';
import { 로그인, 로그인화면으로, 로비로, 메인메뉴로, 지금장면 } from './helpers/play.helper.js';
import { HUD상단바, 색떼기 } from './components/hud-window.component.js';
import { 채팅창 } from './pages/chat.page.js';

const 로비상단바 = defineCase({
  tcId: 'BRMO-FN-HUD-001',
  name: '로비 화면 로그인 후 로비 공통 HUD 읽기 시 로비에 공통 HUD 상단 바가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 레벨금색 = defineCase({
  tcId: 'BRMO-FN-HUD-004',
  name: '로비 화면 상단 바 레벨 글씨 색 읽기 시 상단 바 레벨 글씨가 금색으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 메뉴차례 = defineCase({
  tcId: 'BRMO-FN-HUD-007',
  name: '로비 화면 메뉴 버튼 차례 읽기 시 메뉴가 "가방" · "상점" · "퀘스트" · "우편" · "친구" · "길드" 차례로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 메뉴자리 = defineCase({
  tcId: 'BRMO-FN-HUD-008',
  name: '로비 화면 로비 메뉴 자리 읽기 시 로비 메뉴가 왼쪽 세로 줄로 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 채팅띠두줄 = defineCase({
  tcId: 'BRMO-FN-HUD-010',
  name: '채팅 3줄 보낸 상태에서 채팅 띠 글 읽기 시 채팅 띠에 최근 채팅 2줄이 표시된다',
  platforms: ['android'],
  precondition: ['채팅 3줄 보낸 상태'],
  params: null,
  expected: null,
});

const 채팅띠자리 = defineCase({
  tcId: 'BRMO-FN-HUD-012',
  name: '로비 화면 로비 채팅 띠 자리 읽기 시 로비 채팅 띠가 오른쪽 아래에 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const HUD사라짐 = defineCase({
  tcId: 'BRMO-FN-HUD-002',
  name: '로비 화면 [X] 버튼으로 메인 메뉴로 돌아가기 시 공통 HUD 가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 레벨이름 = defineCase({
  tcId: 'BRMO-FN-HUD-003',
  name: '로비 화면 상단 바 레벨 · 이름 글 읽기 시 상단 바에 "Lv.1  <일반 회원>" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 골드자리 = defineCase({
  tcId: 'BRMO-FN-HUD-005',
  name: '골드 200 상태에서 상단 바 골드 자리 읽기 시 상단 바 오른쪽에 "200 G" 가 노출된다',
  platforms: ['android'],
  precondition: ['골드 200 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-129',
  name: '공통 HUD — 로비에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: [],
  cases: [로비상단바, 레벨금색, 메뉴차례, 메뉴자리, 채팅띠두줄, 채팅띠자리, HUD사라짐, 레벨이름, 골드자리],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 상단바 = new HUD상단바(game);
  const 보낼글들 = ['QA TP129 1', 'QA TP129 2', 'QA TP129 3'];

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다(레벨 1 · 골드 200)', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(로비상단바, async () => {
    await test.step('로그인 후 로비 공통 HUD 읽기', async () => {
      await 로그인(game, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await verify('로비에 공통 HUD 상단 바가 노출된다', (await 상단바.레벨이름글()) !== '', true);
    });
  });

  await test.case(레벨금색, async () => {
    await test.step('상단 바 레벨 글씨 색 읽기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 색 = /<color=(#[0-9A-Fa-f]{6})>\s*Lv\./.exec(await 상단바.레벨이름원문())?.[1]?.toUpperCase() ?? null;
      await verify('상단 바 레벨 글씨가 금색으로 표시된다', 색, '#FFD152');
    });
  });

  await test.case(메뉴차례, async () => {
    await test.step('메뉴 버튼 차례 읽기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await verify('메뉴가 "가방" · "상점" · "퀘스트" · "우편" · "친구" · "길드" 차례로 표시된다', (await 상단바.메뉴단추글들()).join(' · '), '가방 · 상점 · 퀘스트 · 우편 · 친구 · 길드');
    });
  });

  await test.case(메뉴자리, async () => {
    await test.step('로비 메뉴 자리 읽기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 자리 = await 상단바.메뉴자리();
      const 화면 = await 상단바.화면크기();
      const 왼쪽 = await verify('로비 메뉴가 화면 왼쪽 절반에 노출된다', 자리 !== null && 화면 !== null && 자리[0] + 자리[2] / 2 < 화면[0] / 2, true);
      const 세로 = await verify('로비 메뉴가 세로로 길게 노출된다', 자리 !== null && 자리[3] > 자리[2], true);
      await verify('로비 메뉴가 왼쪽 세로 줄로 노출된다', 왼쪽 && 세로, true);
    });
  });

  await test.case(채팅띠두줄, async () => {
    await test.step('채팅 3줄 보내기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      const 채팅 = await 채팅창.열기(game);
      for (const 글 of 보낼글들) await 채팅.보내기(글);
      const 줄들 = await 바뀔때까지읽기(async () => 채팅.줄들(), (들) => 보낼글들.every((글) => 들.some((줄) => 줄.includes(글))), 10);
      await 채팅.닫기();
      await verify('채팅 3줄 보낸 상태', 보낼글들.filter((글) => 줄들.some((줄) => 줄.includes(글))).length, 3, { blocker: true });
    });
    await test.step('채팅 띠 글 읽기', async () => {
      const 띠줄들 = (await 상단바.채팅띠글()).split('\n').map((줄) => 색떼기(줄)).filter((줄) => 줄 !== '');
      const 수 = await verify('채팅 띠에 채팅 2줄이 표시된다', 띠줄들.length, 2);
      const 최근 = await verify('채팅 띠에 마지막 두 채팅이 차례로 표시된다', 띠줄들.join(' / '), 보낼글들.slice(1).map((글) => `[전체] ${일반.아이디}: ${글}`).join(' / '));
      await verify('채팅 띠에 최근 채팅 2줄이 표시된다', 수 && 최근, true);
    });
  });

  await test.case(채팅띠자리, async () => {
    await test.step('로비 채팅 띠 자리 읽기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 자리 = await 상단바.채팅띠자리();
      const 화면 = await 상단바.화면크기();
      const 오른쪽 = await verify('로비 채팅 띠가 화면 오른쪽 절반에 노출된다', 자리 !== null && 화면 !== null && 자리[0] + 자리[2] / 2 > 화면[0] / 2, true);
      const 아래 = await verify('로비 채팅 띠가 화면 아래쪽 절반에 노출된다', 자리 !== null && 화면 !== null && 자리[1] + 자리[3] / 2 < 화면[1] / 2, true);
      await verify('로비 채팅 띠가 오른쪽 아래에 노출된다', 오른쪽 && 아래, true);
    });
  });

  await test.case(HUD사라짐, async () => {
    await test.step('[X] 버튼으로 메인 메뉴로 돌아가기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 메인메뉴로(game);
      await verify('공통 HUD 가 노출되지 않는다', await 상단바.보이나(), false);
    });
  });

  await test.case(레벨이름, async () => {
    await test.step('상단 바 레벨 · 이름 글 읽기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await verify('상단 바에 "Lv.1  <일반 회원>" 이 표시된다', await 상단바.레벨이름글(), `Lv.1  ${일반.아이디}`);
    });
  });

  await test.case(골드자리, async () => {
    await test.step('채팅 칸 "/gm gold 200" 으로 골드 맞추기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await GM골드(game, 200);
      await verify('골드 200 상태', await 상단바.골드(), 200, { blocker: true });
    });
    await test.step('상단 바 골드 자리 읽기', async () => {
      await verify('상단 바 오른쪽에 "200 G" 가 노출된다', await 상단바.골드글(), '200 G');
    });
  });
});
