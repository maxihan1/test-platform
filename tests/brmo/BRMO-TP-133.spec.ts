import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 단독던전으로, 던전인원, 안내창두고던전들어가기 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM상태 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';
import { HUD상단바 } from './components/hud-window.component.js';

const 내초상화 = defineCase({
  tcId: 'BRMO-FN-DHUD-001',
  name: '던전 왼쪽 위 초상화 읽기 시 초상화에 내 이름과 체력 막대가 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 상단바크기 = defineCase({
  tcId: 'BRMO-FN-DHUD-005',
  name: '던전 상단 바 크기 읽기 시 던전 상단 바가 가운데 위에 로비보다 작게 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

const 내고른표시 = defineCase({
  tcId: 'BRMO-FN-DHUD-002',
  name: '던전 왼쪽 위 초상화 선택 시 내 영웅 발밑에 고른 표시가 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

const 안내창닫기 = defineCase({
  tcId: 'BRMO-FN-DHUD-006',
  name: '던전 조작 안내 창 [확인] 버튼 선택 시 조작 안내 창이 닫힌다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

const 탱커행동막대 = defineCase({
  tcId: 'BRMO-FN-DHUD-007',
  name: '던전 탱커 행동 막대 단추 읽기 시 행동 막대에 [공격] · [스킬 1] · [감정] · [물약 3] 이 노출된다',
  platforms: ['android'],
  precondition: ['탱커 던전 단독 진입 상태'],
  elements: ['class:Tank'],
  params: null,
  expected: null,
});

const 머리위이름 = defineCase({
  tcId: 'BRMO-FN-DHUD-008',
  name: '던전 내 영웅 머리 위 글 읽기 시 내 영웅 머리 위에 이름이 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-133',
  name: '던전 HUD — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [내초상화, 상단바크기, 내고른표시, 안내창닫기, 탱커행동막대, 머리위이름],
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

  const 단독인원글 = async (): Promise<string> => `${await 지금장면(game)} ${String(await 던전인원(admin))}명`;

  await test.case(내초상화, async () => {
    await test.step('왼쪽 위 초상화 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('던전 단독 진입 상태', await 단독인원글(), '던전 1명', { blocker: true });
      const 던전 = await 던전화면.열기(game);
      const 이름 = await verify('초상화에 내 이름이 노출된다', (await 던전.내초상화이름()) === 일반.아이디, true);
      const 막대 = await verify('초상화에 체력 막대가 노출된다', await 던전.내체력막대최대값().then((값) => 값 > 0, () => false), true);
      await verify('초상화에 내 이름과 체력 막대가 노출된다', 이름 && 막대, true);
    });
  });

  await test.case(상단바크기, async () => {
    await test.step('던전 상단 바 크기 읽기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      const 바 = new HUD상단바(game);
      const 로비 = await 바.크기();
      await 단독던전으로(game, admin, 일반, 0);
      await verify('던전 단독 진입 상태', await 단독인원글(), '던전 1명', { blocker: true });
      const 던전 = await 바.크기();
      const 화면 = await 바.화면크기();
      const 가운데 = await verify('던전 상단 바가 화면 가로 가운데에 걸쳐 노출된다', 던전 !== null && 화면 !== null && 던전[0] < 화면[0] / 2 && 던전[0] + 던전[2] > 화면[0] / 2, true);
      const 위 = await verify('던전 상단 바가 화면 위쪽 절반에 노출된다', 던전 !== null && 화면 !== null && 던전[1] + 던전[3] / 2 > 화면[1] / 2, true);
      const 작게 = await verify('던전 상단 바 너비가 로비 상단 바보다 작다', 던전 !== null && 로비 !== null && 던전[2] < 로비[2], true);
      await verify('던전 상단 바가 가운데 위에 로비보다 작게 노출된다', 가운데 && 위 && 작게, true);
    });
  });

  await test.case(내고른표시, async () => {
    await test.step('왼쪽 위 초상화 선택', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('던전 단독 진입 상태', await 단독인원글(), '던전 1명', { blocker: true });
      const 던전 = await 던전화면.열기(game);
      await 던전.내초상화누르기();
      await verify('내 영웅 발밑에 고른 표시가 노출된다', await 던전.고른표시뜰때까지(await 던전.내캐릭터주소(), 5), true);
    });
  });

  await test.case(안내창닫기, async () => {
    await test.step('조작 안내 창 [확인] 버튼 선택', async () => {
      const 던전 = await 안내창두고던전들어가기(game, admin, 일반, 0);
      await verify('던전 단독 진입 상태', await 단독인원글(), '던전 1명', { blocker: true });
      await 던전.안내창확인();
      await verify('조작 안내 창이 닫힌다', await 던전.안내창떠있나(), false);
    });
  });

  await test.case(탱커행동막대, async () => {
    await test.step('탱커 행동 막대 단추 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0, true);
      await verify('탱커 던전 단독 진입 상태', `${(await GM상태(game))['직업'] ?? ''} ${await 단독인원글()}`, '탱커 던전 1명', { blocker: true });
      const 던전 = await 던전화면.열기(game);
      const 글들 = [...(await 던전.보이는행동단추글들()), await 던전.물약버튼글()];
      await verify('행동 막대에 [공격] · [스킬 1] · [감정] · [물약 3] 이 노출된다', 글들.join(' · '), '공격 · 스킬 1 · 감정 · 물약 3');
    });
  });

  await test.case(머리위이름, async () => {
    await test.step('내 영웅 머리 위 글 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('던전 단독 진입 상태', await 단독인원글(), '던전 1명', { blocker: true });
      await verify('내 영웅 머리 위에 이름이 노출된다', (await (await 던전화면.열기(game)).머리위이름들()).includes(일반.아이디), true);
    });
  });
});
