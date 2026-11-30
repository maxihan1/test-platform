import { defineCase, test, verify } from '@platform/kit';

import { 메인메뉴로 } from './helpers/flow.helper.js';
import { 튜토리얼끝까지 } from './helpers/tutorial-full.helper.js';

export const spec = defineCase({
  tcId: 'CGP-GS-003',
  name: '튜토리얼 마지막 웨이브의 악마와 보스를 처치하면 보스 큰 유령이 나오고 「승 리」가 뜬다',
  platforms: ['windows'],
  precondition: ['루미 · 튜토리얼 「악마의 습격」 단계 앞'],
  params: null,
  expected: null,
});

test(spec, async ({ game }) => {
  await test.cleanup('메인 메뉴로 돌아가기', async () => {
    await 메인메뉴로(game).catch(() => undefined);
  });
  await test.step('불꽃을 심고 Z · 폭탄으로 마지막 웨이브 악마와 보스를 처치한다', async () => {
    let 보스이름 = '';
    let 끝글 = '';
    let 멈춤: unknown;
    try {
      const 값 = (await 튜토리얼끝까지(game)).튜끝 as { 보스?: { 이름: string } | null; 끝글?: string; 못들어감?: string };
      if (값.못들어감 !== undefined) throw new Error(`튜토리얼 마지막 웨이브까지 가지 못했습니다 — ${값.못들어감}`);
      보스이름 = 값.보스?.이름 ?? '';
      끝글 = 값.끝글 ?? '';
    } catch (e) {
      멈춤 = e;
    }
    await verify('마지막 웨이브에서 보통 악마를 다 처치하면 보스 큰 유령이 나온다', /GhostBig/.test(보스이름), true);
    await verify('마지막 웨이브 악마를 다 처치하면 「승 리」가 뜬다', 끝글, '승 리');
    if (멈춤 !== undefined) throw 멈춤;
  });
});
