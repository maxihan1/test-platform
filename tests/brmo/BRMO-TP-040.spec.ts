import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 단독던전으로, 던전인원 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM상태 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 탱커스킬 = defineCase({
  tcId: 'BRMO-FN-SKILL-001',
  name: '던전 채팅 칸에 "/gm stat" 입력 후 탱커 스킬 줄 읽기 시 탱커 스킬이 "전투 망치" · "방패 오라" 로 표시된다',
  platforms: ['android'],
  precondition: ['탱커 던전 단독 진입 상태'],
  elements: ['class:Tank', 'skill:전투 망치', 'skill:방패 오라'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 궁수스킬 = defineCase({
  tcId: 'BRMO-FN-SKILL-002',
  name: '던전 채팅 칸에 "/gm stat" 입력 후 궁수 스킬 줄 읽기 시 궁수 스킬이 "화살 쏘기" · "강화 사격" · "일제 사격" 으로 표시된다',
  platforms: ['android'],
  precondition: ['궁수 던전 단독 진입 상태'],
  elements: ['class:Archer', 'skill:화살 쏘기', 'skill:강화 사격', 'skill:일제 사격'],
  params: null,
  expected: null,
});

const 마법사스킬 = defineCase({
  tcId: 'BRMO-FN-SKILL-003',
  name: '던전 채팅 칸에 "/gm stat" 입력 후 마법사 스킬 줄 읽기 시 마법사 스킬이 "마력탄" · "치유의 손길" 로 표시된다',
  platforms: ['android'],
  precondition: ['마법사 던전 단독 진입 상태'],
  elements: ['class:Mage', 'skill:마력탄', 'skill:치유의 손길'],
  params: null,
  expected: null,
});

const 도적스킬 = defineCase({
  tcId: 'BRMO-FN-SKILL-004',
  name: '던전 채팅 칸에 "/gm stat" 입력 후 도적 스킬 줄 읽기 시 도적 스킬이 "급소 찌르기" · "질주 공격" · "은신" 으로 표시된다',
  platforms: ['android'],
  precondition: ['도적 던전 단독 진입 상태'],
  elements: ['class:Rogue', 'skill:급소 찌르기', 'skill:질주 공격', 'skill:은신'],
  params: null,
  expected: null,
});

const 돌진없음 = defineCase({
  tcId: 'BRMO-FN-SKILL-021',
  name: '던전 탱커로 "/gm stat" 입력 후 스킬 줄 읽기 시 탱커 행동 버튼 스킬에 "돌진" 이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['탱커 던전 단독 진입 상태'],
  elements: ['skill:돌진'],
  params: null,
  expected: null,
});

const 탱커말풍선 = defineCase({
  tcId: 'BRMO-FN-SKILL-023',
  name: '던전 [공격] 버튼 길게 누르기 중 말풍선 글 읽기 시 말풍선에 "전투 망치 — 믿음직한 망치를 힘껏 휘두릅니다" 가 노출된다',
  platforms: ['android'],
  precondition: ['탱커 던전 단독 진입 상태'],
  elements: ['skill:전투 망치'],
  params: null,
  expected: null,
});

const 궁수말풍선 = defineCase({
  tcId: 'BRMO-FN-SKILL-024',
  name: '던전 궁수 [공격] 버튼 길게 누르기 중 말풍선 글 읽기 시 말풍선에 "화살 쏘기 — 대상에게 화살을 쏩니다" 가 노출된다',
  platforms: ['android'],
  precondition: ['궁수 던전 단독 진입 상태'],
  elements: ['skill:화살 쏘기'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-040',
  name: '스킬 — 던전에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [탱커스킬, 궁수스킬, 마법사스킬, 도적스킬, 돌진없음, 탱커말풍선, 궁수말풍선],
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

  const 직업으로들어가기 = async (자리번호: number): Promise<Record<string, string>> => {
    await 단독던전으로(game, admin, 일반, 자리번호, true);
    return GM상태(game);
  };
  const 직업인원글 = async (상태: Record<string, string>): Promise<string> => `${상태['직업'] ?? ''} ${await 지금장면(game)} ${String(await 던전인원(admin))}명`;
  const 말풍선읽기 = async (): Promise<string | null> => {
    const 던전 = await 던전화면.열기(game);
    const 손가락 = await 던전.행동단추눌러두기(0);
    try {
      await 던전.말풍선뜰때까지(3);
      return await 던전.말풍선글();
    } finally {
      await 던전.손떼기(손가락);
    }
  };
  const 스킬글 = (상태: Record<string, string>): string => (상태['스킬'] ?? '').split(',').filter((이름) => 이름 !== '-' && 이름 !== '').join(' · ');

  await test.case(탱커스킬, async () => {
    await test.step('채팅 칸에 "/gm stat" 입력 후 탱커 스킬 줄 읽기', async () => {
      const 상태 = await 직업으로들어가기(0);
      await verify('탱커 던전 단독 진입 상태', await 직업인원글(상태), '탱커 던전 1명', { blocker: true });
      await verify('탱커 스킬이 "전투 망치" · "방패 오라" 로 표시된다', 스킬글(상태), '전투 망치 · 방패 오라');
    });
  });

  await test.case(궁수스킬, async () => {
    await test.step('채팅 칸에 "/gm stat" 입력 후 궁수 스킬 줄 읽기', async () => {
      const 상태 = await 직업으로들어가기(2);
      await verify('궁수 던전 단독 진입 상태', await 직업인원글(상태), '궁수 던전 1명', { blocker: true });
      await verify('궁수 스킬이 "화살 쏘기" · "강화 사격" · "일제 사격" 으로 표시된다', 스킬글(상태), '화살 쏘기 · 강화 사격 · 일제 사격');
    });
  });

  await test.case(마법사스킬, async () => {
    await test.step('채팅 칸에 "/gm stat" 입력 후 마법사 스킬 줄 읽기', async () => {
      const 상태 = await 직업으로들어가기(4);
      await verify('마법사 던전 단독 진입 상태', await 직업인원글(상태), '마법사 던전 1명', { blocker: true });
      await verify('마법사 스킬이 "마력탄" · "치유의 손길" 로 표시된다', 스킬글(상태), '마력탄 · 치유의 손길');
    });
  });

  await test.case(도적스킬, async () => {
    await test.step('채팅 칸에 "/gm stat" 입력 후 도적 스킬 줄 읽기', async () => {
      const 상태 = await 직업으로들어가기(6);
      await verify('도적 던전 단독 진입 상태', await 직업인원글(상태), '도적 던전 1명', { blocker: true });
      await verify('도적 스킬이 "급소 찌르기" · "질주 공격" · "은신" 으로 표시된다', 스킬글(상태), '급소 찌르기 · 질주 공격 · 은신');
    });
  });

  await test.case(돌진없음, async () => {
    await test.step('탱커로 "/gm stat" 입력 후 스킬 줄 읽기', async () => {
      const 상태 = await 직업으로들어가기(0);
      await verify('탱커 던전 단독 진입 상태', await 직업인원글(상태), '탱커 던전 1명', { blocker: true });
      await verify('탱커 행동 버튼 스킬에 "돌진" 이 노출되지 않는다', 스킬글(상태).includes('돌진'), false);
    });
  });

  await test.case(탱커말풍선, async () => {
    await test.step('[공격] 버튼 길게 누르기 중 말풍선 글 읽기', async () => {
      const 상태 = await 직업으로들어가기(0);
      await verify('탱커 던전 단독 진입 상태', await 직업인원글(상태), '탱커 던전 1명', { blocker: true });
      await verify('말풍선에 "전투 망치 — 믿음직한 망치를 힘껏 휘두릅니다" 가 노출된다', await 말풍선읽기(), '전투 망치 — 믿음직한 망치를 힘껏 휘두릅니다');
    });
  });

  await test.case(궁수말풍선, async () => {
    await test.step('궁수 [공격] 버튼 길게 누르기 중 말풍선 글 읽기', async () => {
      const 상태 = await 직업으로들어가기(2);
      await verify('궁수 던전 단독 진입 상태', await 직업인원글(상태), '궁수 던전 1명', { blocker: true });
      await verify('말풍선에 "화살 쏘기 — 대상에게 화살을 쏩니다" 가 노출된다', await 말풍선읽기(), '화살 쏘기 — 대상에게 화살을 쏩니다');
    });
  });
});
