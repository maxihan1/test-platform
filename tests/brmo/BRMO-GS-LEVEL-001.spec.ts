import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내장비글, 단독던전으로, 던전인원, 무적인가, 인원글, 장비갖춰두기, 지금구역, 퀘스트진행, 한번싸우기 } from './helpers/dungeon.helper.js';
import { type 로그줄, 계정꺼내기, 기준으로되돌리기, 로그읽기, 설명안되는줄, 아이템줄, 처치줄 } from './helpers/game-state.helper.js';
import { GM레벨, GM무적, GM상태, GM순간이동 } from './helpers/gm.helper.js';
import { 로비기다리기, 로비로, 지금장면 } from './helpers/play.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-LEVEL-001',
  name: 'BRMO-REQ-182 보스 처치 경험치가 300 으로 기록된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(미션이 120초 동안 나아가지 않았습니다 (진행 0 / 목표 1))',
  precondition: ['탱커 · 레벨 1 · 장비 없음 · 혼자 · 무적 · 보스 방'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ game, admin, params }) => {
  const 나 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('무적을 끄고 봇 · 점검 · QA 공지를 치우고 계정을 기준 상태로 되돌린다', async () => {
    if ((await 지금장면(game)) === '던전') await GM무적(game, false);
    await 기준으로되돌리기(admin, [나]);
  });

  let 앞진행 = 0;

  await test.step('시작 조건 맞추기', async () => {
    await 로비로(game, admin, 나.아이디, 나.비밀번호);
    await 장비갖춰두기(game, admin, 나.아이디, []);
    await 단독던전으로(game, admin, 나, 0, true);
    await GM레벨(game, 1);
    await GM무적(game, true);
    await GM순간이동(game, 'boss');
    앞진행 = await 퀘스트진행(game, '던전 보스 처치');
    const 상태 = await GM상태(game);
    const 무적 = (await 무적인가(game)) ? '무적' : '무적 아님';
    await verify('탱커 · 레벨 1 · 장비 없음 · 혼자 · 무적 · 보스 방', `${상태['직업'] ?? ''} · 레벨 ${상태['레벨'] ?? ''} · ${await 내장비글(game)} · ${인원글(await 던전인원(admin), 0)} · ${무적} · ${await 지금구역(game)}`, '탱커 · 레벨 1 · 장비 없음 · 혼자 · 무적 · 보스 방', { blocker: true });
  });

  const 로그 = await gameLog((since) => 로그읽기(admin, since));
  await test.step('보스 임프를 공격해 처치', async () => {
    let 줄들: 로그줄[] = [];
    let 멈춤: unknown;
    try {
      await repeatUntil(() => 한번싸우기(game, 'boss', 8), {
        progress: async () => {
          줄들 = await 로그.lines();
          return 처치줄(줄들, 나.아이디, 'ImpBoss').length;
        },
        goal: 1,
        stallMs: 120_000,
      });
    } catch (오류) {
      멈춤 = 오류;
    }
    const 보스처치 = 처치줄(줄들, 나.아이디, 'ImpBoss')[0];
    const 뒤줄 = 보스처치 === undefined ? [] : 줄들.filter((줄) => 줄.seq > 보스처치.seq);
    const 끝 = 뒤줄.findIndex((줄) => 줄.kind !== 'item');
    const 보스전리품 = 아이템줄(끝 < 0 ? 뒤줄 : 뒤줄.slice(0, 끝), 나.아이디);
    await verify.log('BRMO-REQ-182 보스 처치 경험치가 300 으로 기록된다', 처치줄(줄들, 나.아이디, 'ImpBoss').map((줄) => 줄.exp), 300);
    await verify.log('BRMO-REQ-190 보스 처치 골드가 200 으로 기록된다', 처치줄(줄들, 나.아이디, 'ImpBoss').map((줄) => 줄.gold), 200);
    await verify('BRMO-REQ-191 보스 처치 전리품 아이템 줄이 1줄 기록된다', 보스전리품.length, 1);
    for (const 줄 of 설명안되는줄(줄들, 나.아이디, 1)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
    await 로비기다리기(game, 60);
    await verify('BRMO-REQ-321 보스 처치 뒤 "던전 보스 처치" 진행이 1 오른다', (await 퀘스트진행(game, '던전 보스 처치')) - 앞진행, 1);
  });
});
