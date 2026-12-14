import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림, HUD상단바 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 길드나와두기, 길드만들어두기, 길드새로열기, 길드원줄기다리기, 길드이름, 길드있음기다리기, 시각글, 시각이름 } from './helpers/social.helper.js';
import { GM골드 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 새알림기다리기 } from './helpers/wait.helper.js';

const 만든사람길드장 = defineCase({
  tcId: 'BRMO-FN-GUILD-002',
  name: '로비 길드를 만든 뒤 길드원 목록 읽기 시 길드원 목록에 내 이름이 "[길드장]" 으로 표시된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 골드 600 상태'],
  elements: ['state:길드=있음'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 없음안내 = defineCase({
  tcId: 'BRMO-FN-GUILD-043',
  name: '로비 길드 창 안내 글 읽기 시 "아직 길드가 없습니다" 다음 줄에 "길드를 만들거나 길드장의 초대를 받아 보세요" 가 표시된다',
  platforms: ['android'],
  precondition: ['길드 없음 상태'],
  params: null,
  expected: null,
});

const 이름칸안내 = defineCase({
  tcId: 'BRMO-FN-GUILD-044',
  name: '로비 길드 이름 칸 안내 글 읽기 시 길드 이름 칸 안내 글이 "길드 이름 (2~12자)" 로 표시된다',
  platforms: ['android'],
  precondition: ['길드 없음 상태'],
  params: null,
  expected: null,
});

const 만들기골드 = defineCase({
  tcId: 'BRMO-FN-GUILD-001',
  name: '로비 길드 이름 "QA길드401<시각>" 입력 후 [만들기 · 500G] 버튼 선택 시 골드가 500 줄어 100 G 로 표시된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 골드 600 상태'],
  elements: ['flow:골드-길드 만들기'],
  params: z.object({
    길드이름: z.string().min(1).max(7).describe('만들 길드 이름 앞부분 — 7자까지 · 뒤에 시각 5자리를 붙인다').default('QA길드401'),
  }),
  expected: null,
});

const 한자 = defineCase({
  tcId: 'BRMO-FN-GUILD-003',
  name: '로비 길드 이름 칸에 1자 입력 후 [만들기 · 500G] 버튼 선택 시 길드 창에 "아직 길드가 없습니다" 가 표시된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 골드 600 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    길드이름: z.string().length(1).describe('길드 이름 — 1자').default('가'),
  }),
  expected: null,
});

const 두자 = defineCase({
  tcId: 'BRMO-FN-GUILD-004',
  name: '로비 길드 이름 칸에 2자 입력 후 [만들기 · 500G] 버튼 선택 시 2자 이름 길드가 길드 창에 표시된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 골드 600 상태'],
  techniques: ['경계값 분석'],
  elements: ['state:길드=있음'],
  params: z.object({
    글자수: z.number().int().describe('만들 길드 이름 글자 수 — 2 · 이름은 시각으로 짓는다').default(2),
  }),
  expected: null,
});

const 열두자 = defineCase({
  tcId: 'BRMO-FN-GUILD-005',
  name: '로비 길드 이름 칸에 12자 입력 후 [만들기 · 500G] 버튼 선택 시 12자 이름 길드가 길드 창에 표시된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 골드 600 상태'],
  techniques: ['경계값 분석'],
  elements: ['state:길드=있음'],
  params: z.object({
    글자수: z.number().int().describe('만들 길드 이름 글자 수 — 12 · 이름은 시각으로 짓는다').default(12),
  }),
  expected: null,
});

const 열세자 = defineCase({
  tcId: 'BRMO-FN-GUILD-006',
  name: '로비 길드 이름 칸에 13자 입력 후 [만들기 · 500G] 버튼 선택 시 앞 12자 이름 길드가 길드 창에 표시된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 골드 600 상태'],
  techniques: ['경계값 분석'],
  elements: ['state:길드=있음'],
  params: z.object({
    글자수: z.number().int().describe('만들 길드 이름 글자 수 — 13 · 이름은 시각으로 짓는다').default(13),
  }),
  expected: null,
});

const 입력막힘 = defineCase({
  tcId: 'BRMO-FN-GUILD-007',
  name: '로비 길드 이름 칸에 13자 입력 시 입력 칸에 12자만 들어간다',
  platforms: ['android'],
  precondition: ['길드 없음 상태'],
  params: z.object({
    길드이름: z.string().length(13).describe('넣을 길드 이름 — 13자').default('QC열세글자길드이름이다요'),
  }),
  expected: null,
});

const 혼자탈퇴 = defineCase({
  tcId: 'BRMO-FN-GUILD-023',
  name: '로비 혼자인 길드에서 [길드 탈퇴] 버튼 선택 시 길드가 없어져 "아직 길드가 없습니다" 가 표시된다',
  platforms: ['android'],
  precondition: ['혼자인 길드 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-094',
  name: '길드 — 로비에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [만든사람길드장, 없음안내, 이름칸안내, 만들기골드, 한자, 두자, 열두자, 열세자, 입력막힘, 혼자탈퇴],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  const 길드없음골드 = async (골드: number): Promise<string> => {
    await 길드나와두기(game);
    await GM골드(game, 골드);
    const 있음 = await (await 길드새로열기(game)).길드있음();
    return `${있음 ? '길드 있음' : '길드 없음'} · 골드 ${String(await new HUD상단바(game).골드())}`;
  };

  const 길드없음 = async (): Promise<string> => {
    await 길드나와두기(game);
    return (await (await 길드새로열기(game)).길드있음()) ? '길드 있음' : '길드 없음';
  };

  await test.case(만든사람길드장, async () => {
    await test.step('길드를 만든 뒤 길드원 목록 읽기', async () => {
      await verify('길드 없음 · 골드 600 상태', await 길드없음골드(600), '길드 없음 · 골드 600', { blocker: true });
      const 길드 = await 길드새로열기(game);
      await 길드.만들기(`QA94-${String(Date.now()).slice(-6)}`);
      await 길드있음기다리기(길드, true);
      await verify('길드원 목록에 내 이름이 "[길드장]" 으로 표시된다', await 길드원줄기다리기(길드, 일반.아이디), '[길드장]');
    });
  });

  await test.case(없음안내, async () => {
    await test.step('길드 창 안내 글 읽기', async () => {
      await verify('길드 없음 상태', await 길드없음(), '길드 없음', { blocker: true });
      const 길드 = await 길드새로열기(game);
      await verify('"아직 길드가 없습니다" 다음 줄에 "길드를 만들거나 길드장의 초대를 받아 보세요" 가 표시된다', (await 길드.머리글()).split('\n').map((줄) => 줄.trim()).join(' / '), '아직 길드가 없습니다 / 길드를 만들거나 길드장의 초대를 받아 보세요');
    });
  });

  await test.case(이름칸안내, async () => {
    await test.step('길드 이름 칸 안내 글 읽기', async () => {
      await verify('길드 없음 상태', await 길드없음(), '길드 없음', { blocker: true });
      const 길드 = await 길드새로열기(game);
      await verify('길드 이름 칸 안내 글이 "길드 이름 (2~12자)" 로 표시된다', await 길드.이름칸안내글(), '길드 이름 (2~12자)');
    });
  });

  await test.case(만들기골드, async ({ params }) => {
    await test.step('길드 이름 "QA길드401<시각>" 입력 후 [만들기 · 500G] 버튼 선택', async () => {
      await verify('길드 없음 · 골드 600 상태', await 길드없음골드(600), '길드 없음 · 골드 600', { blocker: true });
      const 길드 = await 길드새로열기(game);
      await 길드.만들기(`${params.길드이름}${시각글()}`);
      await 길드있음기다리기(길드, true);
      await verify('골드가 500 줄어 100 G 로 표시된다', await new HUD상단바(game).골드글(), '100 G');
    });
  });

  await test.case(한자, async ({ params }) => {
    await test.step('길드 이름 칸에 1자 입력 후 [만들기 · 500G] 버튼 선택', async () => {
      await verify('길드 없음 · 골드 600 상태', await 길드없음골드(600), '길드 없음 · 골드 600', { blocker: true });
      const 길드 = await 길드새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 길드.만들기(params.길드이름);
      await 새알림기다리기(game, 앞알림, '길드 이름은');
      await verify('길드 창에 "아직 길드가 없습니다" 가 표시된다', await 길드.머리글(), '아직 길드가 없습니다');
    });
  });

  await test.case(두자, async ({ params }) => {
    await test.step('길드 이름 칸에 2자 입력 후 [만들기 · 500G] 버튼 선택', async () => {
      await verify('길드 없음 · 골드 600 상태', await 길드없음골드(600), '길드 없음 · 골드 600', { blocker: true });
      const 길드 = await 길드새로열기(game);
      const 이름 = 시각이름(params.글자수);
      await 길드.만들기(이름);
      await 길드있음기다리기(길드, true);
      await verify('2자 이름 길드가 길드 창에 표시된다', 길드이름(await 길드.머리글()), 이름);
    });
  });

  await test.case(열두자, async ({ params }) => {
    await test.step('길드 이름 칸에 12자 입력 후 [만들기 · 500G] 버튼 선택', async () => {
      await verify('길드 없음 · 골드 600 상태', await 길드없음골드(600), '길드 없음 · 골드 600', { blocker: true });
      const 길드 = await 길드새로열기(game);
      const 이름 = 시각이름(params.글자수);
      await 길드.만들기(이름);
      await 길드있음기다리기(길드, true);
      await verify('12자 이름 길드가 길드 창에 표시된다', 길드이름(await 길드.머리글()), 이름);
    });
  });

  await test.case(열세자, async ({ params }) => {
    await test.step('길드 이름 칸에 13자 입력 후 [만들기 · 500G] 버튼 선택', async () => {
      await verify('길드 없음 · 골드 600 상태', await 길드없음골드(600), '길드 없음 · 골드 600', { blocker: true });
      const 길드 = await 길드새로열기(game);
      const 이름 = 시각이름(params.글자수);
      await 길드.만들기(이름);
      await 길드있음기다리기(길드, true);
      await verify('앞 12자 이름 길드가 길드 창에 표시된다', 길드이름(await 길드.머리글()), 이름.slice(0, 12));
    });
  });

  await test.case(입력막힘, async ({ params }) => {
    await test.step('길드 이름 칸에 13자 입력', async () => {
      await verify('길드 없음 상태', await 길드없음(), '길드 없음', { blocker: true });
      const 길드 = await 길드새로열기(game);
      await verify('입력 칸에 12자만 들어간다', (await 길드.이름넣기(params.길드이름)).length, 12);
    });
  });

  await test.case(혼자탈퇴, async () => {
    await test.step('혼자인 길드에서 [길드 탈퇴] 버튼 선택', async () => {
      const 길드 = await 길드만들어두기(game, `QA94-${String(Date.now()).slice(-6)}`);
      await verify('혼자인 길드 상태', await 길드.머리글(), '길드원 1명', { blocker: true });
      await 길드.탈퇴누르기();
      await 길드있음기다리기(길드, false);
      await verify('길드가 없어져 "아직 길드가 없습니다" 가 표시된다', await 길드.머리글(), '아직 길드가 없습니다');
    });
  });
});
