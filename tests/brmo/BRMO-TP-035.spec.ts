import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 감정막대열림기다리기, 단독던전으로, 던전인원, 든물건번호, 한마리만부르기 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM상태 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 버튼수 = defineCase({
  tcId: 'BRMO-FN-ACT-001',
  name: '던전 오른쪽 아래 행동 막대 읽기 시 행동 막대에 버튼이 넷 표시된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 탱커스킬2 = defineCase({
  tcId: 'BRMO-FN-ACT-005',
  name: '던전 행동 막대 [스킬 2] 버튼 읽기 시 [스킬 2] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['탱커 던전 단독 진입 상태'],
  elements: ['class:Tank'],
  params: null,
  expected: null,
});

const 버튼글자 = defineCase({
  tcId: 'BRMO-FN-ACT-007',
  name: '던전 행동 막대 버튼 글자 읽기 시 버튼 글자가 "공격" · "스킬 1" · "스킬 2" · "감정"으로 표시된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

const 내려놓기 = defineCase({
  tcId: 'BRMO-FN-ACT-009',
  name: '던전 항아리를 든 채 [공격] 버튼 글자 읽기 시 [공격] 버튼 이름이 "내려놓기"로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(/PickUpPot(Clone) 을 눌러도 대상으로 선택되지 않음)',
  precondition: ['항아리를 든 상태'],
  elements: ['skill:내려놓기'],
  params: null,
  expected: null,
});

const 말풍선 = defineCase({
  tcId: 'BRMO-FN-ACT-013',
  name: '던전 [공격] 버튼 길게 누르기 중 말풍선 읽기 시 스킬 설명 말풍선이 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

const 탱커공격 = defineCase({
  tcId: 'BRMO-FN-ACT-002',
  name: '던전 [공격] 버튼 선택 후 "/gm stat" 입력 시 쓴스킬이 직업의 첫 번째 스킬로 표시된다',
  platforms: ['android'],
  precondition: ['탱커 던전 단독 진입 상태'],
  elements: ['skill:전투 망치'],
  params: null,
  expected: null,
});

const 궁수스킬1 = defineCase({
  tcId: 'BRMO-FN-ACT-003',
  name: '던전 [스킬 1] 버튼 선택 후 "/gm stat" 입력 시 쓴스킬이 직업의 두 번째 스킬로 표시된다',
  platforms: ['android'],
  precondition: ['궁수 던전 단독 진입 상태'],
  elements: ['skill:강화 사격'],
  params: null,
  expected: null,
});

const 궁수스킬2 = defineCase({
  tcId: 'BRMO-FN-ACT-004',
  name: '던전 [스킬 2] 버튼 선택 후 "/gm stat" 입력 시 쓴스킬이 직업의 세 번째 스킬로 표시된다',
  platforms: ['android'],
  precondition: ['궁수 던전 단독 진입 상태'],
  elements: ['skill:일제 사격'],
  params: null,
  expected: null,
});

const 감정버튼 = defineCase({
  tcId: 'BRMO-FN-ACT-006',
  name: '던전 [감정] 버튼 선택 시 감정 표현 막대가 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-035',
  name: '행동 버튼 — 던전에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [버튼수, 탱커스킬2, 버튼글자, 말풍선, 탱커공격, 궁수스킬1, 궁수스킬2, 감정버튼, 내려놓기],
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
  const 직업인원글 = async (): Promise<string> => `${(await GM상태(game))['직업'] ?? ''} ${await 단독인원글()}`;

  await test.case(버튼수, async () => {
    await test.step('오른쪽 아래 행동 막대 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 2, true);
      await verify('던전 단독 진입 상태', await 단독인원글(), '던전 1명', { blocker: true });
      await verify('행동 막대에 버튼이 넷 표시된다', (await (await 던전화면.열기(game)).보이는행동단추글들()).length, 4);
    });
  });

  await test.case(탱커스킬2, async () => {
    await test.step('행동 막대 [스킬 2] 버튼 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0, true);
      await verify('탱커 던전 단독 진입 상태', await 직업인원글(), '탱커 던전 1명', { blocker: true });
      await verify('[스킬 2] 버튼이 노출되지 않는다', await (await 던전화면.열기(game)).행동단추보이나(2), false);
    });
  });

  await test.case(버튼글자, async () => {
    await test.step('행동 막대 버튼 글자 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 2, true);
      await verify('던전 단독 진입 상태', await 단독인원글(), '던전 1명', { blocker: true });
      await verify('버튼 글자가 "공격" · "스킬 1" · "스킬 2" · "감정"으로 표시된다', (await (await 던전화면.열기(game)).보이는행동단추글들()).join(' · '), '공격 · 스킬 1 · 스킬 2 · 감정');
    });
  });

  await test.case(말풍선, async () => {
    await test.step('[공격] 버튼 길게 누르기 중 말풍선 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 2);
      await verify('던전 단독 진입 상태', await 단독인원글(), '던전 1명', { blocker: true });
      const 던전 = await 던전화면.열기(game);
      const 손가락 = await 던전.행동단추눌러두기(0);
      try {
        await verify('스킬 설명 말풍선이 노출된다', await 던전.말풍선뜰때까지(3), true);
      } finally {
        await 던전.손떼기(손가락);
      }
    });
  });

  await test.case(탱커공격, async () => {
    await test.step('[공격] 버튼 선택 후 "/gm stat" 입력', async () => {
      await 단독던전으로(game, admin, 일반, 0, true);
      await verify('탱커 던전 단독 진입 상태', await 직업인원글(), '탱커 던전 1명', { blocker: true });
      await (await 던전화면.열기(game)).공격();
      await verify('쓴스킬이 직업의 첫 번째 스킬로 표시된다', (await GM상태(game))['쓴스킬'] ?? null, '전투 망치');
    });
  });

  await test.case(궁수스킬1, async () => {
    await test.step('[스킬 1] 버튼 선택 후 "/gm stat" 입력', async () => {
      await 단독던전으로(game, admin, 일반, 2, true);
      await verify('궁수 던전 단독 진입 상태', await 직업인원글(), '궁수 던전 1명', { blocker: true });
      await (await 던전화면.열기(game)).모으기스킬바로떼기(1);
      await verify('쓴스킬이 직업의 두 번째 스킬로 표시된다', (await GM상태(game))['쓴스킬'] ?? null, '강화 사격');
    });
  });

  await test.case(궁수스킬2, async () => {
    await test.step('[스킬 2] 버튼 선택 후 "/gm stat" 입력', async () => {
      await 단독던전으로(game, admin, 일반, 2, true);
      await verify('궁수 던전 단독 진입 상태', await 직업인원글(), '궁수 던전 1명', { blocker: true });
      await (await 던전화면.열기(game)).행동단추누르기(2);
      await verify('쓴스킬이 직업의 세 번째 스킬로 표시된다', (await GM상태(game))['쓴스킬'] ?? null, '일제 사격');
    });
  });

  await test.case(감정버튼, async () => {
    await test.step('[감정] 버튼 선택', async () => {
      await 단독던전으로(game, admin, 일반, 2);
      await verify('던전 단독 진입 상태', await 단독인원글(), '던전 1명', { blocker: true });
      await (await 던전화면.열기(game)).감정단추누르기();
      await verify('감정 표현 막대가 노출된다', await 감정막대열림기다리기(game), true);
    });
  });

  await test.case(내려놓기, async () => {
    await test.step('항아리를 든 채 [공격] 버튼 글자 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 2);
      await 한마리만부르기(game, 'pot');
      const 던전 = await 던전화면.열기(game);
      await 던전.대상고르기(던전화면.항아리);
      await 던전.공격();
      await verify('항아리를 든 상태', (await 든물건번호(game)) !== 0, true, { blocker: true });
      await verify('[공격] 버튼 이름이 "내려놓기"로 표시된다', await 던전.행동단추글(0), '내려놓기');
    });
  });
});
