import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글이뜬초, 글이머문초, 끊긴채안내모으기 } from './helpers/entry.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 접속끊기 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 로비화면 } from './pages/lobby.page.js';
import { 안내창 } from './pages/popup.page.js';

const 끊김끝글 = '서버와 연결이 끊어졌습니다';

const 시도횟수 = defineCase({
  tcId: 'BRMO-FN-LOGIN-035',
  name: '로비 화면 접속 중 와이파이를 끊고 다시 연결 시도 횟수 읽기 시 다시 연결 시도가 2번까지 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 첫시도시각 = defineCase({
  tcId: 'BRMO-FN-LOGIN-037',
  name: '로비 화면 접속 중 와이파이를 끊고 다시 연결 시도 시각 읽기 시 첫 시도가 1초 뒤에 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(장면이 로비 · 던전 가 아니다 — 지금 로그인)',
  precondition: ['로비 화면'],
  params: z.object({ 허용오차초: z.number().min(0).describe('첫 시도 시각 허용 오차(초) — test-design 허용 오차').default(0.5) }),
  expected: null,
});

const 로비오른쪽위 = defineCase({
  tcId: 'BRMO-FN-LOGIN-052',
  name: '로비 화면 로비 오른쪽 위 버튼 읽기 시 로비에서도 오른쪽 위에 [X] 버튼과 톱니바퀴가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 와이파이끊김 = defineCase({
  tcId: 'BRMO-FN-LOGIN-033',
  name: '로비 화면 접속 중 와이파이 끊기 시 "연결 끊김" 창에 "서버와 연결이 끊어졌습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 서버종료 = defineCase({
  tcId: 'BRMO-FN-LOGIN-034',
  name: '로비 화면 서버가 일반 회원 접속 종료 시 "연결 끊김" 창에 "서버가 게임을 종료했습니다" 문구가 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-LOGIN-037 가 통과하지 못해 실행되지 않음)',
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 셋째시도없음 = defineCase({
  tcId: 'BRMO-FN-LOGIN-036',
  name: '로비 화면 두 번째 시도가 끝날 때까지 와이파이 끊긴 채 두기 시 세 번째 다시 연결 시도가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 둘째시도1초 = defineCase({
  tcId: 'BRMO-FN-LOGIN-040',
  name: '로비 화면 둘째 다시 연결 시도 안내를 1초 지켜보기 시 둘째 시도 안내가 1초 뒤에도 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-LOGIN-037 가 통과하지 못해 실행되지 않음)',
  precondition: ['로비 화면'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 둘째시도2초 = defineCase({
  tcId: 'BRMO-FN-LOGIN-041',
  name: '로비 화면 둘째 다시 연결 시도 안내를 2초 지켜보기 시 둘째 시도 안내가 2초 동안 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 두번다끝남 = defineCase({
  tcId: 'BRMO-FN-LOGIN-042',
  name: '로비 화면 다시 연결 두 번이 다 끝날 때까지 와이파이 끊긴 채 두기 시 "연결 끊김" 창에 "서버와 연결이 끊어졌습니다" 문구가 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-LOGIN-037 가 통과하지 못해 실행되지 않음)',
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-018',
  name: '로그인 — 로비에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [시도횟수, 로비오른쪽위, 와이파이끊김, 셋째시도없음, 둘째시도2초, 서버종료, 둘째시도1초, 두번다끝남, 첫시도시각],
});

test(procedure, async ({ game, admin, driver, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 로비다시 = async (): Promise<void> => {
    await 로그인화면으로(game);
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
  };
  const 시도글들 = (기록: { 글: string }[]): string[] => [...new Set(기록.flatMap((줄) => 줄.글.match(/시도 \d+\/\d+/g) ?? []))];

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(시도횟수, async () => {
    await test.step('접속 중 와이파이를 끊고 다시 연결 시도 횟수 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 기록 = await 끊긴채안내모으기(game, driver, 60, 끊김끝글);
      await verify('다시 연결 시도가 2번까지 노출된다', Math.max(0, ...시도글들(기록).map((글) => Number(/시도 (\d+)\//.exec(글)?.[1] ?? 0))), 2);
    });
  });

  await test.case(로비오른쪽위, async () => {
    await test.step('로비 오른쪽 위 버튼 읽기', async () => {
      await 로비다시();
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 버튼 = await (await 로비화면.열기(game)).오른쪽위버튼보이나();
      const X = await verify('로비 오른쪽 위에 [X] 버튼이 노출된다', 버튼.X, true);
      const 톱니 = await verify('로비 오른쪽 위에 톱니바퀴가 노출된다', 버튼.톱니바퀴, true);
      await verify('로비에서도 오른쪽 위에 [X] 버튼과 톱니바퀴가 노출된다', X && 톱니, true);
    });
  });

  await test.case(와이파이끊김, async () => {
    await test.step('접속 중 와이파이 끊기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 기록 = await 끊긴채안내모으기(game, driver, 60, 끊김끝글);
      const 줄들 = (기록.find((줄) => 줄.글.includes(끊김끝글))?.글 ?? '').split('\n');
      const 창 = await verify('"연결 끊김" 창이 노출된다', 줄들[0] ?? null, '연결 끊김');
      const 문구 = await verify('"서버와 연결이 끊어졌습니다" 문구가 노출된다', 줄들.slice(1).find((줄) => 줄.includes(끊김끝글)) ?? null, 끊김끝글);
      await verify('"연결 끊김" 창에 "서버와 연결이 끊어졌습니다" 문구가 노출된다', 창 && 문구, true);
    });
  });

  await test.case(셋째시도없음, async () => {
    await test.step('두 번째 시도가 끝날 때까지 와이파이 끊긴 채 두기', async () => {
      await 로비다시();
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 기록 = await 끊긴채안내모으기(game, driver, 60, 끊김끝글);
      await verify('세 번째 다시 연결 시도가 노출되지 않는다', 시도글들(기록).includes('시도 3/2'), false);
    });
  });

  await test.case(둘째시도2초, async () => {
    await test.step('둘째 다시 연결 시도 안내를 2초 지켜보기', async () => {
      await 로비다시();
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 기록 = await 끊긴채안내모으기(game, driver, 60, 끊김끝글);
      const 초 = 글이머문초(기록, '시도 2/2');
      await verify('둘째 시도 안내가 2초 동안 노출된다', 초 !== null && 초 >= 2, true);
    });
  });

  await test.case(서버종료, async () => {
    await test.step('서버가 일반 회원 접속 종료', async () => {
      await 로비다시();
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 접속끊기(admin, 일반.아이디);
      const 안내 = await 안내창.뜰때까지(game);
      await verify('"연결 끊김" 창에 "서버가 게임을 종료했습니다" 문구가 노출된다', `${await 안내.제목()} ${await 안내.본문()}`, '연결 끊김 서버가 게임을 종료했습니다');
    });
  });

  await test.case(둘째시도1초, async () => {
    await test.step('둘째 다시 연결 시도 안내를 1초 지켜보기', async () => {
      await 로비다시();
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 기록 = await 끊긴채안내모으기(game, driver, 60, 끊김끝글);
      const 초 = 글이머문초(기록, '시도 2/2');
      await verify('둘째 시도 안내가 1초 뒤에도 노출된다', 초 !== null && 초 >= 1, true);
    });
  });

  await test.case(두번다끝남, async () => {
    await test.step('다시 연결 두 번이 다 끝날 때까지 와이파이 끊긴 채 두기', async () => {
      await 로비다시();
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 기록 = await 끊긴채안내모으기(game, driver, 60, 끊김끝글);
      const 줄들 = (기록.find((줄) => 줄.글.includes(끊김끝글))?.글 ?? '').split('\n');
      const 창 = await verify('"연결 끊김" 창이 노출된다', 줄들[0] ?? null, '연결 끊김');
      const 문구 = await verify('"서버와 연결이 끊어졌습니다" 문구가 노출된다', 줄들.slice(1).find((줄) => 줄.includes(끊김끝글)) ?? null, 끊김끝글);
      await verify('"연결 끊김" 창에 "서버와 연결이 끊어졌습니다" 문구가 노출된다', 창 && 문구, true);
    });
  });

  await test.case(첫시도시각, async ({ params: 칸 }) => {
    await test.step('접속 중 와이파이를 끊고 다시 연결 시도 시각 읽기', async () => {
      await 로비다시();
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 기록 = await 끊긴채안내모으기(game, driver, 60, '시도 1/2');
      const 초 = 글이뜬초(기록, '시도 1/2');
      await verify('첫 시도가 1초 뒤에 노출된다', 초 !== null && Math.abs(초 - 1) <= 칸.허용오차초, true);
    });
  });
});
