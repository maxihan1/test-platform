import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 결과화면으로 } from './helpers/entry.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 접속읽기 } from './helpers/game-state.helper.js';
import { GM보스처치, GM순간이동, GM쓰러지기 } from './helpers/gm.helper.js';
import { 던전들어가기, 로비로, 메인메뉴로, 지금장면 } from './helpers/play.helper.js';
import { HUD상단바 } from './components/hud-window.component.js';
import { 로그인화면 } from './pages/login.page.js';
import { 결과화면 } from './pages/postgame.page.js';

const 조명색 = defineCase({
  tcId: 'BRMO-FN-RESULT-001',
  name: '던전 단독 진입 상태에서 승리 · 패배 결과 화면 조명 색 읽기 시 승리와 패배의 조명 색이 다르게 표시된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 돌아감안내 = defineCase({
  tcId: 'BRMO-FN-RESULT-002',
  name: '결과 화면 결과 화면 안내 글 읽기 시 "잠시 뒤 로비로 돌아갑니다" 가 노출된다',
  platforms: ['android'],
  precondition: ['결과 화면'],
  params: null,
  expected: null,
});

const 다시하기없음 = defineCase({
  tcId: 'BRMO-FN-RESULT-004',
  name: '결과 화면 결과 화면 버튼 읽기 시 [다시 하기] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['결과 화면'],
  params: null,
  expected: null,
});

const 메인메뉴 = defineCase({
  tcId: 'BRMO-FN-RESULT-003',
  name: '결과 화면 [메인 메뉴로] 버튼 선택 시 로그인 창으로 이동한다',
  platforms: ['android'],
  precondition: ['결과 화면'],
  params: null,
  expected: null,
});

const 결과HUD = defineCase({
  tcId: 'BRMO-FN-RESULT-005',
  name: '결과 화면 결과 화면 공통 HUD 읽기 시 결과 화면에 상단 바 · 메뉴 · 채팅 띠가 노출된다',
  platforms: ['android'],
  precondition: ['결과 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-135',
  name: '결과 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [조명색, 돌아감안내, 다시하기없음, 메인메뉴, 결과HUD],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 결과로 = async (): Promise<string> => {
    await 결과화면으로(game, admin, 일반.아이디, 일반.비밀번호);
    return 지금장면(game);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다(방을 로비로)', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(조명색, async () => {
    await test.step('혼자 던전 진입', async () => {
      await 던전들어가기(game);
      const 상태 = await 접속읽기(admin);
      await verify('던전 단독 진입 상태', (await 지금장면(game)) === '던전' && 상태.players.length === 1, true, { blocker: true });
    });
    await test.step('승리 · 패배 결과 화면 조명 색 읽기', async () => {
      await GM순간이동(game, 'boss');
      await GM보스처치(game);
      const 승리색 = await (await 결과화면.열기(game, 40)).조명색();
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await 던전들어가기(game);
      await GM쓰러지기(game);
      const 패배색 = await (await 결과화면.열기(game, 40)).조명색();
      await verify('승리와 패배의 조명 색이 다르게 표시된다', JSON.stringify(승리색) === JSON.stringify(패배색), false);
    });
  });

  await test.case(돌아감안내, async () => {
    await test.step('결과 화면 안내 글 읽기', async () => {
      await verify('결과 화면', await 결과로(), '결과', { blocker: true });
      await verify('"잠시 뒤 로비로 돌아갑니다" 가 노출된다', await (await 결과화면.열기(game)).안내글(), '잠시 뒤 로비로 돌아갑니다');
    });
  });

  await test.case(다시하기없음, async () => {
    await test.step('결과 화면 버튼 읽기', async () => {
      await verify('결과 화면', await 결과로(), '결과', { blocker: true });
      await verify('[다시 하기] 버튼이 노출되지 않는다', (await (await 결과화면.열기(game)).보이는글들()).some((글) => 글.includes('다시 하기')), false);
    });
  });

  await test.case(메인메뉴, async () => {
    await test.step('[메인 메뉴로] 버튼 선택', async () => {
      await verify('결과 화면', await 결과로(), '결과', { blocker: true });
      await 메인메뉴로(game);
      await verify('로그인 창으로 이동한다', await (await 로그인화면.열기(game)).로그인창보이나(), true);
    });
  });

  await test.case(결과HUD, async () => {
    await test.step('결과 화면 공통 HUD 읽기', async () => {
      await verify('결과 화면', await 결과로(), '결과', { blocker: true });
      const 상단바 = new HUD상단바(game);
      const 바 = await verify('결과 화면에 상단 바가 노출된다', (await 상단바.레벨이름글()) !== '', true);
      const 메뉴 = await verify('결과 화면에 메뉴가 노출된다', await 상단바.메뉴단추글('가방'), '가방');
      const 채팅 = await verify('결과 화면에 채팅 띠가 노출된다', (await 상단바.채팅띠글()) !== '', true);
      await verify('결과 화면에 상단 바 · 메뉴 · 채팅 띠가 노출된다', 바 && 메뉴 && 채팅, true);
    });
  });
});
