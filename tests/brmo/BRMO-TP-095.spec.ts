import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림, HUD상단바 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 길드나와두기, 길드새로열기, 길드이름, 길드있음기다리기, 시각글 } from './helpers/social.helper.js';
import { GM골드, 열린창모두닫기 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 새알림기다리기 } from './helpers/wait.helper.js';
import { 길드창 } from './pages/guild.page.js';

const 같은이름다시 = defineCase({
  tcId: 'BRMO-FN-GUILD-024',
  name: '로비 탈퇴한 길드 이름으로 다시 만들기 시 같은 이름 길드가 길드 창에 표시된다',
  platforms: ['android'],
  precondition: ['혼자인 길드 탈퇴 상태'],
  elements: ['state:길드=있음'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 한자문구 = defineCase({
  tcId: 'BRMO-FN-GUILD-032',
  name: '로비 길드 이름 칸에 "가" 입력 후 [만들기 · 500G] 버튼 선택 시 "길드 이름은 2~12자로 지어 주세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 골드 600 상태'],
  params: z.object({
    길드이름: z.string().length(1).describe('길드 이름 — 1자').default('가'),
  }),
  expected: null,
});

const 골드499 = defineCase({
  tcId: 'BRMO-FN-GUILD-035',
  name: '로비 골드 499 에서 길드 만들기 시 "길드를 만들려면 500 골드가 필요합니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 골드 499 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    골드: z.number().int().describe('만들기 전 골드 — 499').default(499),
  }),
  expected: null,
});

const 골드500 = defineCase({
  tcId: 'BRMO-FN-GUILD-036',
  name: '로비 골드 500 에서 길드 만들기 시 골드가 0 G 로 표시된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 골드 500 상태'],
  techniques: ['경계값 분석'],
  elements: ['flow:골드-길드 만들기'],
  params: z.object({
    골드: z.number().int().describe('만들기 전 골드 — 500').default(500),
  }),
  expected: null,
});

const 창제목 = defineCase({
  tcId: 'BRMO-FN-GUILD-042',
  name: '로비 [길드] 메뉴 선택 시 길드 창 제목이 "길드" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 창설알림 = defineCase({
  tcId: 'BRMO-FN-GUILD-008',
  name: '로비 길드를 만든 뒤 알림 읽기 시 "길드 창설 완료: ‘QA길드405<시각>’" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 골드 600 상태'],
  elements: ['state:길드=있음'],
  params: z.object({
    길드이름: z.string().min(1).max(7).describe('만들 길드 이름 앞부분 — 7자까지 · 뒤에 시각 5자리를 붙인다').default('QA길드405'),
  }),
  expected: null,
});

const 머리줄 = defineCase({
  tcId: 'BRMO-FN-GUILD-030',
  name: '로비 길드 창 위쪽 머리줄 읽기 시 머리줄이 "‘QA길드426<시각>’ · 길드원 1명" 으로 표시된다',
  platforms: ['android'],
  precondition: ['길드 있음 상태'],
  elements: ['state:길드=있음'],
  params: z.object({
    길드이름: z.string().min(1).max(7).describe('만들 길드 이름 앞부분 — 7자까지 · 뒤에 시각 5자리를 붙인다').default('QA길드426'),
  }),
  expected: null,
});

const 골드300 = defineCase({
  tcId: 'BRMO-FN-GUILD-051',
  name: '로비 골드 300 에서 길드 만들기 후 골드 읽기 시 골드가 300 G 그대로 표시된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 골드 300 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    골드: z.number().int().describe('만들기 전 골드 — 500 보다 적은 값').default(300),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-095',
  name: '길드 — 로비에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [같은이름다시, 한자문구, 골드499, 골드500, 창제목, 골드300, 머리줄, 창설알림],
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

  await test.case(같은이름다시, async () => {
    await test.step('탈퇴한 길드 이름으로 다시 만들기', async () => {
      const 이름 = `QA95-${String(Date.now()).slice(-6)}`;
      await 길드없음골드(600);
      const 첫길드 = await 길드새로열기(game);
      await 첫길드.만들기(이름);
      await 길드있음기다리기(첫길드, true);
      const 혼자 = await 첫길드.머리글();
      await 첫길드.탈퇴누르기();
      const 남음 = await 길드있음기다리기(첫길드, false);
      await verify('혼자인 길드 탈퇴 상태', `${String(길드이름(혼자) === 이름)} · ${남음 ? '길드 있음' : '길드 없음'}`, 'true · 길드 없음', { blocker: true });
      await GM골드(game, 600);
      const 길드 = await 길드새로열기(game);
      await 길드.만들기(이름);
      await 길드있음기다리기(길드, true);
      await verify('같은 이름 길드가 길드 창에 표시된다', 길드이름(await 길드.머리글()), 이름);
    });
  });

  await test.case(한자문구, async ({ params }) => {
    await test.step('길드 이름 칸에 "가" 입력 후 [만들기 · 500G] 버튼 선택', async () => {
      await verify('길드 없음 · 골드 600 상태', await 길드없음골드(600), '길드 없음 · 골드 600', { blocker: true });
      const 길드 = await 길드새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 길드.만들기(params.길드이름);
      await verify('"길드 이름은 2~12자로 지어 주세요" 문구가 노출된다', await 새알림기다리기(game, 앞알림, '길드 이름은 2~12자로 지어 주세요'), '길드 이름은 2~12자로 지어 주세요');
    });
  });

  await test.case(골드499, async ({ params }) => {
    await test.step('골드 499 에서 길드 만들기', async () => {
      await verify('길드 없음 · 골드 499 상태', await 길드없음골드(params.골드), `길드 없음 · 골드 ${String(params.골드)}`, { blocker: true });
      const 길드 = await 길드새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 길드.만들기(`QA95-${String(Date.now()).slice(-6)}`);
      await verify('"길드를 만들려면 500 골드가 필요합니다" 문구가 노출된다', await 새알림기다리기(game, 앞알림, '길드를 만들려면 500 골드가 필요합니다'), '길드를 만들려면 500 골드가 필요합니다');
    });
  });

  await test.case(골드500, async ({ params }) => {
    await test.step('골드 500 에서 길드 만들기', async () => {
      await verify('길드 없음 · 골드 500 상태', await 길드없음골드(params.골드), `길드 없음 · 골드 ${String(params.골드)}`, { blocker: true });
      const 길드 = await 길드새로열기(game);
      await 길드.만들기(`QA95-${String(Date.now()).slice(-6)}`);
      await 길드있음기다리기(길드, true);
      await verify('골드가 0 G 로 표시된다', await new HUD상단바(game).골드글(), `${String(params.골드 - 500)} G`);
    });
  });

  await test.case(창제목, async () => {
    await test.step('[길드] 메뉴 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 열린창모두닫기(game);
      const 길드 = await 길드창.열기(game);
      await verify('길드 창 제목이 "길드" 로 표시된다', await 길드.제목(), '길드');
    });
  });

  await test.case(골드300, async ({ params }) => {
    await test.step('골드 300 에서 길드 만들기 후 골드 읽기', async () => {
      await verify('길드 없음 · 골드 300 상태', await 길드없음골드(params.골드), `길드 없음 · 골드 ${String(params.골드)}`, { blocker: true });
      const 길드 = await 길드새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 길드.만들기(`QA95-${String(Date.now()).slice(-6)}`);
      await 새알림기다리기(game, 앞알림, '500 골드');
      await verify('골드가 300 G 그대로 표시된다', await new HUD상단바(game).골드글(), `${String(params.골드)} G`);
    });
  });

  await test.case(머리줄, async ({ params }) => {
    await test.step('길드 창 위쪽 머리줄 읽기', async () => {
      await 길드없음골드(600);
      const 길드 = await 길드새로열기(game);
      const 이름 = `${params.길드이름}${시각글()}`;
      await 길드.만들기(이름);
      await verify('길드 있음 상태', (await 길드있음기다리기(길드, true)) ? '길드 있음' : '길드 없음', '길드 있음', { blocker: true });
      await verify('머리줄이 "‘QA길드426<시각>’ · 길드원 1명" 으로 표시된다', await 길드.머리글(), `‘${이름}’ · 길드원 1명`);
    });
  });

  await test.case(창설알림, async ({ params }) => {
    await test.step('길드를 만든 뒤 알림 읽기', async () => {
      await verify('길드 없음 · 골드 600 상태', await 길드없음골드(600), '길드 없음 · 골드 600', { blocker: true });
      const 길드 = await 길드새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      const 이름 = `${params.길드이름}${시각글()}`;
      await 길드.만들기(이름);
      await verify('"길드 창설 완료: ‘QA길드405<시각>’" 알림이 노출된다', await 새알림기다리기(game, 앞알림, `길드 창설 완료: ‘${이름}’`), `길드 창설 완료: ‘${이름}’`);
    });
  });
});
