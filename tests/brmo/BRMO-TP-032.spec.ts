import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 안내닫힌던전으로 } from './helpers/dungeon.helper.js';
import { 던전들어가기, 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 감정막대열기 = defineCase({
  tcId: 'BRMO-FN-SCREEN-021',
  name: '던전 화면 행동 막대 [감정] 버튼 선택 시 감정 표현 막대가 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 감정열림닫힘 = defineCase({
  tcId: 'BRMO-FN-ACT-006',
  name: '던전 화면 [감정] 버튼 선택 시 감정 표현 막대 열림과 닫힘이 변경된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 감정 표현 막대 닫힘 상태'],
  params: null,
  expected: null,
});

const 감정단추 = defineCase({
  tcId: 'BRMO-FN-EMOTE-002',
  name: '던전 화면 감정 표현 막대 진입 시 단추 "CHEER" · "DANCE" · "WAVE" · "SIT" 4개가 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 감정 표현 막대 열림 상태'],
  params: null,
  expected: null,
});

const 감정키번호 = defineCase({
  tcId: 'BRMO-FN-EMOTE-003',
  name: '던전 화면 감정 표현 막대 단추 아래 글자 영역 진입 시 단추 아래에 키 번호 5 · 6 · 7 · 8 이 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 감정 표현 막대 열림 상태'],
  params: null,
  expected: null,
});

const 감정막대닫기 = defineCase({
  tcId: 'BRMO-FN-EMOTE-001',
  name: '던전 화면 [감정] 버튼 한 번 더 선택 시 감정 표현 막대가 닫힌다',
  platforms: ['android'],
  precondition: ['던전 화면 · 감정 표현 막대 열림 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-032',
  name: '던전에서 [감정]으로 감정 표현 막대를 열고 닫으며 단추와 키 번호를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '탱커 던전 입장 상태'],
  cases: [감정막대열기, 감정열림닫힘, 감정단추, 감정키번호, 감정막대닫기],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);
  const 막대 = 화면.감정막대;

  await test.cleanup('치울 것 없음(감정 표현 막대만 연다)', async () => {
    await Promise.resolve();
  });

  await test.step('일반 회원 로그인 후 탱커로 던전 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 던전들어가기(game, 0);
  });

  await test.case(감정막대열기, async () => {
    await test.step('행동 막대 [감정] 버튼 선택', async () => {
      await 안내닫힌던전으로(game);
      if (await 막대.열렸나()) await 막대.닫기();
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 열림 = await 막대.열기().then(
        () => true,
        () => false,
      );
      await verify('감정 표현 막대가 노출된다', 열림, true);
    });
  });

  await test.case(감정열림닫힘, async () => {
    let 열림 = false;
    await test.step('[감정] 버튼 선택', async () => {
      if (await 막대.열렸나()) await 막대.닫기();
      await verify('감정 표현 막대가 노출되지 않는다', await 막대.열렸나(), false, { blocker: true });
      열림 = await verify(
        '감정 표현 막대가 열린다',
        await 막대.열기().then(
          () => true,
          () => false,
        ),
        true,
      );
    });
    await test.step('[감정] 버튼 다시 선택', async () => {
      const 닫힘 = await verify(
        '감정 표현 막대가 닫힌다',
        await 막대.닫기().then(
          () => true,
          () => false,
        ),
        true,
      );
      await verify('감정 표현 막대 열림과 닫힘이 변경된다', 열림 && 닫힘, true);
    });
  });

  await test.case(감정단추, async () => {
    await test.step('감정 표현 막대 진입', async () => {
      if (!(await 막대.열렸나())) await 막대.열기();
      await verify('감정 표현 막대가 노출된다', await 막대.열렸나(), true, {
        blocker: true,
      });
      const 글 = (await 막대.단추들()).map((d) => d.글).join(' · ');
      await verify('단추 "CHEER" · "DANCE" · "WAVE" · "SIT" 4개가 노출된다', 글, 'CHEER · DANCE · WAVE · SIT');
    });
  });

  await test.case(감정키번호, async () => {
    await test.step('감정 표현 막대 단추 아래 글자 영역 진입', async () => {
      if (!(await 막대.열렸나())) await 막대.열기();
      await verify('감정 표현 막대가 노출된다', await 막대.열렸나(), true, {
        blocker: true,
      });
      const 키 = (await 막대.단추들()).map((d) => d.키).join(' · ');
      await verify('단추 아래에 키 번호 5 · 6 · 7 · 8 이 표시된다', 키, '5 · 6 · 7 · 8');
    });
  });

  await test.case(감정막대닫기, async () => {
    await test.step('[감정] 버튼 한 번 더 선택', async () => {
      if (!(await 막대.열렸나())) await 막대.열기();
      await verify('감정 표현 막대가 노출된다', await 막대.열렸나(), true, {
        blocker: true,
      });
      const 닫힘 = await 막대.닫기().then(
        () => true,
        () => false,
      );
      await verify('감정 표현 막대가 닫힌다', 닫힘, true);
    });
  });
});
