import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM스킬표, 스킬글, type 스킬값 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';

const 공통행동 = defineCase({
  tcId: 'BRMO-FN-SKILL-005',
  name: '로비 채팅 칸에 "/gm data skill" 입력 후 공통 행동 줄 읽기 시 공통 행동이 "부활" · "들기" · "내려놓기" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['skill:부활', 'skill:들기', 'skill:내려놓기'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 전투망치 = defineCase({
  tcId: 'BRMO-FN-SKILL-008',
  name: '로비 "/gm data skill" 의 "전투 망치" 값 읽기 시 "전투 망치" 가 피해 10 · 사거리 2 · 재사용 0초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['skill:전투 망치'],
  params: null,
  expected: null,
});

const 방패오라 = defineCase({
  tcId: 'BRMO-FN-SKILL-009',
  name: '로비 "/gm data skill" 의 "방패 오라" 값 읽기 시 "방패 오라" 가 설정값 30 · 재사용 1.2초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['skill:방패 오라'],
  params: null,
  expected: null,
});

const 화살쏘기 = defineCase({
  tcId: 'BRMO-FN-SKILL-010',
  name: '로비 "/gm data skill" 의 "화살 쏘기" 값 읽기 시 "화살 쏘기" 가 피해 5 · 사거리 20 · 재사용 0.25초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['skill:화살 쏘기'],
  params: null,
  expected: null,
});

const 강화사격 = defineCase({
  tcId: 'BRMO-FN-SKILL-011',
  name: '로비 "/gm data skill" 의 "강화 사격" 값 읽기 시 "강화 사격" 이 사거리 20 · 재사용 0.7초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['skill:강화 사격'],
  params: null,
  expected: null,
});

const 일제사격 = defineCase({
  tcId: 'BRMO-FN-SKILL-012',
  name: '로비 "/gm data skill" 의 "일제 사격" 값 읽기 시 "일제 사격" 이 피해 7 · 사거리 20 · 재사용 0초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['skill:일제 사격'],
  params: null,
  expected: null,
});

const 마력탄 = defineCase({
  tcId: 'BRMO-FN-SKILL-013',
  name: '로비 "/gm data skill" 의 "마력탄" 값 읽기 시 "마력탄" 이 피해 5 · 사거리 20 · 재사용 0.5초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['skill:마력탄'],
  params: null,
  expected: null,
});

const 치유 = defineCase({
  tcId: 'BRMO-FN-SKILL-014',
  name: '로비 "/gm data skill" 의 "치유의 손길" 값 읽기 시 "치유의 손길" 이 회복 250 · 사거리 10 · 재사용 0초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['skill:치유의 손길'],
  params: null,
  expected: null,
});

const 급소 = defineCase({
  tcId: 'BRMO-FN-SKILL-015',
  name: '로비 "/gm data skill" 의 "급소 찌르기" 값 읽기 시 "급소 찌르기" 가 피해 15 · 사거리 2 · 재사용 0초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['skill:급소 찌르기'],
  params: null,
  expected: null,
});

const 질주 = defineCase({
  tcId: 'BRMO-FN-SKILL-016',
  name: '로비 "/gm data skill" 의 "질주 공격" 값 읽기 시 "질주 공격" 이 피해 30 · 사거리 20 · 재사용 2초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['skill:질주 공격'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-042',
  name: '스킬 — 로비에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [공통행동, 전투망치, 방패오라, 화살쏘기, 강화사격, 일제사격, 마력탄, 치유, 급소, 질주],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  let 표: Record<string, 스킬값> = {};

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(공통행동, async () => {
    await test.step('채팅 칸에 "/gm data skill" 입력 후 공통 행동 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      표 = await GM스킬표(game);
      await verify('공통 행동이 "부활" · "들기" · "내려놓기" 로 표시된다', ['부활', '들기', '내려놓기'].filter((x) => 표[x] !== undefined).join(' · '), '부활 · 들기 · 내려놓기');
    });
  });

  await test.case(전투망치, async () => {
    await test.step('"/gm data skill" 의 "전투 망치" 값 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      if (표['전투 망치'] === undefined) 표 = await GM스킬표(game);
      await verify('"전투 망치" 가 피해 10 · 사거리 2 · 재사용 0초로 표시된다', 스킬글(표['전투 망치'], '피해'), '피해 10 · 사거리 2 · 재사용 0초');
    });
  });

  await test.case(방패오라, async () => {
    await test.step('"/gm data skill" 의 "방패 오라" 값 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      if (표['방패 오라'] === undefined) 표 = await GM스킬표(game);
      await verify('"방패 오라" 가 설정값 30 · 재사용 1.2초로 표시된다', 스킬글(표['방패 오라'], '설정'), '설정값 30 · 재사용 1.2초');
    });
  });

  await test.case(화살쏘기, async () => {
    await test.step('"/gm data skill" 의 "화살 쏘기" 값 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      if (표['화살 쏘기'] === undefined) 표 = await GM스킬표(game);
      await verify('"화살 쏘기" 가 피해 5 · 사거리 20 · 재사용 0.25초로 표시된다', 스킬글(표['화살 쏘기'], '피해'), '피해 5 · 사거리 20 · 재사용 0.25초');
    });
  });

  await test.case(강화사격, async () => {
    await test.step('"/gm data skill" 의 "강화 사격" 값 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      if (표['강화 사격'] === undefined) 표 = await GM스킬표(game);
      await verify('"강화 사격" 이 사거리 20 · 재사용 0.7초로 표시된다', 스킬글(표['강화 사격'], '사거리'), '사거리 20 · 재사용 0.7초');
    });
  });

  await test.case(일제사격, async () => {
    await test.step('"/gm data skill" 의 "일제 사격" 값 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      if (표['일제 사격'] === undefined) 표 = await GM스킬표(game);
      await verify('"일제 사격" 이 피해 7 · 사거리 20 · 재사용 0초로 표시된다', 스킬글(표['일제 사격'], '피해'), '피해 7 · 사거리 20 · 재사용 0초');
    });
  });

  await test.case(마력탄, async () => {
    await test.step('"/gm data skill" 의 "마력탄" 값 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      if (표['마력탄'] === undefined) 표 = await GM스킬표(game);
      await verify('"마력탄" 이 피해 5 · 사거리 20 · 재사용 0.5초로 표시된다', 스킬글(표['마력탄'], '피해'), '피해 5 · 사거리 20 · 재사용 0.5초');
    });
  });

  await test.case(치유, async () => {
    await test.step('"/gm data skill" 의 "치유의 손길" 값 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      if (표['치유의 손길'] === undefined) 표 = await GM스킬표(game);
      await verify('"치유의 손길" 이 회복 250 · 사거리 10 · 재사용 0초로 표시된다', 스킬글(표['치유의 손길'], '회복'), '회복 250 · 사거리 10 · 재사용 0초');
    });
  });

  await test.case(급소, async () => {
    await test.step('"/gm data skill" 의 "급소 찌르기" 값 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      if (표['급소 찌르기'] === undefined) 표 = await GM스킬표(game);
      await verify('"급소 찌르기" 가 피해 15 · 사거리 2 · 재사용 0초로 표시된다', 스킬글(표['급소 찌르기'], '피해'), '피해 15 · 사거리 2 · 재사용 0초');
    });
  });

  await test.case(질주, async () => {
    await test.step('"/gm data skill" 의 "질주 공격" 값 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      if (표['질주 공격'] === undefined) 표 = await GM스킬표(game);
      await verify('"질주 공격" 이 피해 30 · 사거리 20 · 재사용 2초로 표시된다', 스킬글(표['질주 공격'], '피해'), '피해 30 · 사거리 20 · 재사용 2초');
    });
  });
});
