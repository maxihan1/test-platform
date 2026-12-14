import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내장비글, 단독던전으로, 던전인원, 인원글, 장비갖춰두기 } from './helpers/dungeon.helper.js';
import { type 로그줄, 계정꺼내기, 기준으로되돌리기, 로그읽기, 설명안되는줄, 회복줄 } from './helpers/game-state.helper.js';
import { GM레벨, GM상태, GM체력 } from './helpers/gm.helper.js';
import { 로비로 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-DMG-002',
  name: 'BRMO-REQ-147 레벨 30 마법사의 회복이 보정 없이 기록된다',
  platforms: ['android'],
  precondition: ['마법사 · 레벨 30 · 장비 없음 · 혼자 · 체력 300'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ game, admin, params }) => {
  const 나 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 계정을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [나]);
  });

  await test.step('시작 조건 맞추기', async () => {
    await 로비로(game, admin, 나.아이디, 나.비밀번호);
    await 장비갖춰두기(game, admin, 나.아이디, []);
    await 단독던전으로(game, admin, 나, 4, true);
    await GM레벨(game, 30);
    await GM체력(game, 300);
    const 상태 = await GM상태(game);
    await verify('마법사 · 레벨 30 · 장비 없음 · 혼자 · 체력 300', `${상태['직업'] ?? ''} · 레벨 ${상태['레벨'] ?? ''} · ${await 내장비글(game)} · ${인원글(await 던전인원(admin), 0)} · 체력 ${(상태['체력'] ?? '').split('/')[0] ?? ''}`, '마법사 · 레벨 30 · 장비 없음 · 혼자 · 체력 300', { blocker: true });
  });

  const 로그 = await gameLog((since) => 로그읽기(admin, since));
  await test.step('치유의 손길로 자기 회복', async () => {
    let 줄들: 로그줄[] = [];
    let 멈춤: unknown;
    try {
      await repeatUntil(
        async () => {
          const 던전 = await 던전화면.열기(game);
          await 던전.내초상화누르기();
          await 던전.행동단추누르기(1);
        },
        {
          progress: async () => {
            줄들 = await 로그.lines();
            return 회복줄(줄들, 나.아이디).length;
          },
          goal: 1,
          stallMs: 30_000,
        },
      );
    } catch (오류) {
      멈춤 = 오류;
    }
    await verify.log('BRMO-REQ-147 레벨 30 마법사의 회복이 보정 없이 기록된다', 회복줄(줄들, 나.아이디).map((줄) => 줄.value), 250);
    for (const 줄 of 설명안되는줄(줄들, 나.아이디, 1)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
