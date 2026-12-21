import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 끊긴채안내모으기, 안내모으기 } from './helpers/entry.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 제재걸기, 제재모두풀기 } from './helpers/game-state.helper.js';
import { 다시켜고로그인화면, 로그인화면으로, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 로비화면 } from './pages/lobby.page.js';
import { 안내창 } from './pages/popup.page.js';

const 끊김끝글 = '서버와 연결이 끊어졌습니다';

const 실패뒤확인 = defineCase({
  tcId: 'BRMO-FN-LOGIN-043',
  name: '로비 화면 다시 연결 실패 뒤 안내 창 [확인] 버튼 선택 시 로그인 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 정지뒤재연결없음 = defineCase({
  tcId: 'BRMO-FN-LOGIN-044',
  name: '로비 화면 접속 중 두 번째 플레이어 정지 뒤 30초 기다리기 시 정지로 내보낸 뒤 "다시 연결하는 중…" 문구가 노출되지 않는다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(장면이 로비 · 던전 가 아니다 — 지금 로그인)',
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 메뉴로확인창 = defineCase({
  tcId: 'BRMO-FN-LOGIN-054',
  name: '로비 화면 로비 [X] 버튼 선택 시 "Return to Menu?" 확인 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 재연결중안내 = defineCase({
  tcId: 'BRMO-FN-LOGIN-038',
  name: '로비 화면 접속 중 와이파이 끊긴 채 안내 창 읽기 시 "연결 끊김" 창에 "다시 연결하는 중…" 과 "시도 1/2" 가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-019',
  name: '로그인 — 로비에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [실패뒤확인, 메뉴로확인창, 재연결중안내, 정지뒤재연결없음],
});

test(procedure, async ({ game, admin, driver, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(실패뒤확인, async () => {
    await test.step('다시 연결 실패 뒤 안내 창 [확인] 버튼 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 끊긴채안내모으기(game, driver, 60, 끊김끝글);
      await (await 안내창.뜰때까지(game)).확인누르기();
      await verify('로그인 화면으로 이동한다', await 지금장면(game), '로그인');
    });
  });

  await test.case(메뉴로확인창, async () => {
    await test.step('로비 [X] 버튼 선택', async () => {
      await 제재모두풀기(admin, 둘째.아이디);
      await 로그인화면으로(game);
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await verify('"Return to Menu?" 확인 창이 노출된다', await (await 로비화면.열기(game)).X누르고확인창글(), 'Return to Menu?');
    });
  });

  await test.case(재연결중안내, async () => {
    await test.step('접속 중 와이파이 끊긴 채 안내 창 읽기', async () => {
      await 다시켜고로그인화면(game);
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 기록 = await 끊긴채안내모으기(game, driver, 60, '시도 1/2');
      const 줄들 = (기록.find((줄) => 줄.글.includes('시도 1/2'))?.글 ?? '').split('\n');
      const 본문줄들 = 줄들.slice(1).flatMap((줄) => 줄.split(/\s*·\s*|\s{2,}/)).map((줄) => 줄.trim()).filter((줄) => 줄 !== '');
      await verify('"연결 끊김" 창이 노출된다', 줄들[0] ?? null, '연결 끊김', { blocker: true });
      const 재연결 = await verify('"연결 끊김" 창에 "다시 연결하는 중…" 이 노출된다', 본문줄들.find((줄) => 줄.includes('다시 연결하는 중')) ?? null, '다시 연결하는 중…');
      const 시도 = await verify('"연결 끊김" 창에 "시도 1/2" 가 노출된다', 본문줄들.find((줄) => 줄.includes('시도')) ?? null, '시도 1/2');
      await verify('"연결 끊김" 창에 "다시 연결하는 중…" 과 "시도 1/2" 가 노출된다', 재연결 && 시도, true);
    });
  });

  await test.case(정지뒤재연결없음, async () => {
    await test.step('두 번째 플레이어로 로비 진입', async () => {
      await 로그인화면으로(game);
      await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
    });
    await test.step('접속 중 두 번째 플레이어 정지 뒤 30초 기다리기', async () => {
      await 제재걸기(admin, 둘째.아이디, 'SUSPEND');
      const 기록 = [...(await 안내모으기(game, 45, '이용 정지 계정')), ...(await 안내모으기(game, 10))];
      await verify('정지로 내보낸 뒤 "다시 연결하는 중…" 문구가 노출되지 않는다', 기록.some((줄) => 줄.글.includes('다시 연결하는 중')), false);
    });
  });
});
