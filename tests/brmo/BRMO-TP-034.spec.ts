import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 단독던전으로, 던전인원, 안내창두고던전들어가기, 체력바뀔때까지, 한마리만부르기 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM상태 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 초상화배치 = defineCase({
  tcId: 'BRMO-FN-CTRL-005',
  name: '던전 왼쪽 위 초상화 배치 읽기 시 초상화가 안전 영역 안에 노출된다',
  platforms: ['android'],
  smoke: true,
  precondition: ['던전 단독 진입 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 안내창제목 = defineCase({
  tcId: 'BRMO-FN-CTRL-006',
  name: '던전 진입 직후 조작 안내 창 읽기 시 조작 안내 창에 "보스를 쓰러뜨리세요!" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

const 안내창그림 = defineCase({
  tcId: 'BRMO-FN-CTRL-007',
  name: '던전 진입 직후 조작 안내 창 그림 읽기 시 조작 안내 창에 마우스 그림이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

const 임프고르기 = defineCase({
  tcId: 'BRMO-FN-CTRL-001',
  name: '던전 화면에서 임프 선택 시 임프가 대상으로 골라져 발밑에 고른 표시가 노출된다',
  platforms: ['android'],
  precondition: ['임프 1마리 소환 상태'],
  elements: ['monster:Imp'],
  params: null,
  expected: null,
});

const 공격체력 = defineCase({
  tcId: 'BRMO-FN-CTRL-002',
  name: '던전 임프 선택 후 [공격] 버튼 선택 시 임프 체력이 공격 전보다 줄어 표시된다',
  platforms: ['android'],
  smoke: true,
  precondition: ['임프 1마리 소환 상태'],
  elements: ['monster:Imp'],
  params: null,
  expected: null,
});

const 스킬1 = defineCase({
  tcId: 'BRMO-FN-CTRL-004',
  name: '던전 오른쪽 아래 [스킬 1] 버튼 선택 시 쓴스킬이 직업의 두 번째 스킬로 표시된다',
  platforms: ['android'],
  precondition: ['탱커 던전 단독 진입 상태'],
  elements: ['skill:방패 오라'],
  params: null,
  expected: null,
});

const 임프만누르기 = defineCase({
  tcId: 'BRMO-FN-CTRL-009',
  name: '던전 임프만 누르기 시 임프 체력이 누르기 전보다 줄어 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(/Imp(Clone) 을 눌러도 대상으로 선택되지 않음 · 입구 항아리 BreakablePot (3) 가 임프 몸을 가림)',
  precondition: ['임프 1마리 소환 상태'],
  elements: ['monster:Imp'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-034',
  name: '조작 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [초상화배치, 안내창제목, 안내창그림, 임프고르기, 공격체력, 스킬1, 임프만누르기],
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

  await test.case(초상화배치, async () => {
    await test.step('던전 왼쪽 위 초상화 배치 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('던전 단독 진입 상태', await 단독인원글(), '던전 1명', { blocker: true });
      const 던전 = await 던전화면.열기(game);
      const 밖 = (await 던전.배치문제()).filter((문제) => 문제.kind === 'outside' && 문제.path.includes('/Party HUD/Hero HUD')).map((문제) => 문제.path);
      const 이름있음 = await verify('왼쪽 위 초상화가 노출된다', (await 던전.내초상화이름()).length > 0, true);
      const 안쪽 = await verify('초상화가 안전 영역 밖으로 나간 자리가 없다', 밖.join(' · ') || '없음', '없음');
      await verify('초상화가 안전 영역 안에 노출된다', 이름있음 && 안쪽, true);
    });
  });

  await test.case(안내창제목, async () => {
    await test.step('던전 진입 직후 조작 안내 창 읽기', async () => {
      const 던전 = await 안내창두고던전들어가기(game, admin, 일반, 0);
      await verify('던전 단독 진입 상태', await 단독인원글(), '던전 1명', { blocker: true });
      await verify('조작 안내 창에 "보스를 쓰러뜨리세요!" 제목이 노출된다', await 던전.안내창제목(), '보스를 쓰러뜨리세요!');
    });
  });

  const 안내창뜬던전 = async (): Promise<던전화면> => {
    const 지금 = (await 지금장면(game)) === '던전' ? await 던전화면.열기(game) : null;
    return 지금 !== null && (await 지금.안내창떠있나()) ? 지금 : 안내창두고던전들어가기(game, admin, 일반, 0);
  };

  await test.case(안내창그림, async () => {
    await test.step('던전 진입 직후 조작 안내 창 그림 읽기', async () => {
      const 던전 = await 안내창뜬던전();
      await verify('던전 단독 진입 상태', await 단독인원글(), '던전 1명', { blocker: true });
      const 마우스 = (await 던전.안내창그림이름들()).filter((이름) => /mouse/i.test(이름));
      await verify('조작 안내 창에 마우스 그림이 노출되지 않는다', 마우스.join(' · ') || '없음', '없음');
    });
  });

  await test.case(임프고르기, async () => {
    await test.step('화면에서 임프 선택', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('임프 1마리 소환 상태', await 한마리만부르기(game, 'imp'), 1, { blocker: true });
      const 던전 = await 던전화면.열기(game);
      const 골라짐 = await verify('임프가 대상으로 골라진다', (await 던전.대상고르기(던전화면.임프)) !== 0, true);
      const 표시 = await verify('임프 발밑에 고른 표시가 노출된다', await 던전.고른표시뜰때까지(던전화면.임프, 5), true);
      await verify('임프가 대상으로 골라져 발밑에 고른 표시가 노출된다', 골라짐 && 표시, true);
    });
  });

  await test.case(공격체력, async () => {
    await test.step('임프 선택 후 [공격] 버튼 선택', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('임프 1마리 소환 상태', await 한마리만부르기(game, 'imp'), 1, { blocker: true });
      const 던전 = await 던전화면.열기(game);
      const 앞 = await 던전.대상체력(던전화면.임프);
      await 던전.대상공격(던전화면.임프);
      await verify('임프 체력이 공격 전보다 줄어 표시된다', (await 체력바뀔때까지(game, 던전화면.임프, 앞, 10)) < 앞, true);
    });
  });

  await test.case(스킬1, async () => {
    await test.step('오른쪽 아래 [스킬 1] 버튼 선택', async () => {
      await 단독던전으로(game, admin, 일반, 0, true);
      await verify('탱커 던전 단독 진입 상태', `${(await GM상태(game))['직업'] ?? ''} ${await 단독인원글()}`, '탱커 던전 1명', { blocker: true });
      await (await 던전화면.열기(game)).모으기스킬바로떼기(1);
      await verify('쓴스킬이 직업의 두 번째 스킬로 표시된다', (await GM상태(game))['쓴스킬'] ?? null, '방패 오라');
    });
  });

  await test.case(임프만누르기, async () => {
    await test.step('임프만 누르기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('임프 1마리 소환 상태', await 한마리만부르기(game, 'imp'), 1, { blocker: true });
      const 던전 = await 던전화면.열기(game);
      const 앞 = await 던전.대상체력(던전화면.임프);
      await 던전.대상고르기(던전화면.임프);
      await verify('임프 체력이 누르기 전보다 줄어 표시된다', (await 체력바뀔때까지(game, 던전화면.임프, 앞, 10)) < 앞, true);
    });
  });
});
