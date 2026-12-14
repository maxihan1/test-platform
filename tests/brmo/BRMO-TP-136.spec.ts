import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 다시켜고로그인화면, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 설정창 } from './pages/settings.page.js';

const 화질차례 = ['Low', 'Medium', 'High'];
const 다음화질 = (지금: string): string | null => {
  const 순번 = 화질차례.indexOf(지금);
  return 순번 < 0 ? null : (화질차례[(순번 + 1) % 화질차례.length] ?? null);
};

const 설정제목 = defineCase({
  tcId: 'BRMO-FN-SETTING-003',
  name: '설정 창 열림 상태에서 설정 창 제목 읽기 시 설정 창 제목이 "Settings" 로 표시된다',
  platforms: ['android'],
  precondition: ['설정 창 열림 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 소리막대 = defineCase({
  tcId: 'BRMO-FN-SETTING-004',
  name: '설정 창 열림 상태에서 설정 창 소리 막대 읽기 시 "Overall Volume" · "Music Volume" 막대가 노출된다',
  platforms: ['android'],
  precondition: ['설정 창 열림 상태'],
  params: null,
  expected: null,
});

const 지금화질 = defineCase({
  tcId: 'BRMO-FN-SETTING-006',
  name: '설정 창 열림 상태에서 화질 버튼 글 읽기 시 화질 버튼에 지금 화질 이름이 표시된다',
  platforms: ['android'],
  precondition: ['설정 창 열림 상태'],
  params: null,
  expected: null,
});

const 로비톱니 = defineCase({
  tcId: 'BRMO-FN-SETTING-001',
  name: '로비 화면 로비 톱니바퀴 선택 시 로비에서 설정 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 톱니로닫기 = defineCase({
  tcId: 'BRMO-FN-SETTING-002',
  name: '설정 창 열림 상태에서 톱니바퀴 다시 선택 시 설정 창이 닫힌다',
  platforms: ['android'],
  precondition: ['설정 창 열림 상태'],
  params: null,
  expected: null,
});

const 소리저장 = defineCase({
  tcId: 'BRMO-FN-SETTING-005',
  name: '설정 창 열림 상태에서 소리 막대를 끌어 바꾼 뒤 게임 다시 켜기 시 소리 막대 값이 바꾼 값으로 표시된다',
  platforms: ['android'],
  precondition: ['설정 창 열림 상태'],
  params: null,
  expected: null,
});

const 화질한번 = defineCase({
  tcId: 'BRMO-FN-SETTING-007',
  name: '설정 창 열림 상태에서 화질 버튼 한 번 선택 시 화질 버튼 글이 다음 화질로 바뀌어 표시된다',
  platforms: ['android'],
  precondition: ['설정 창 열림 상태'],
  params: null,
  expected: null,
});

const 화질세번 = defineCase({
  tcId: 'BRMO-FN-SETTING-008',
  name: '설정 창 열림 상태에서 화질 버튼 세 번 선택 시 화질이 "Low" → "Medium" → "High" → "Low" 차례로 표시된다',
  platforms: ['android'],
  precondition: ['설정 창 열림 상태'],
  params: null,
  expected: null,
});

const 닫기버튼 = defineCase({
  tcId: 'BRMO-FN-SETTING-009',
  name: '설정 창 열림 상태에서 설정 창 닫기 버튼 선택 시 닫기 버튼으로 설정 창이 닫힌다',
  platforms: ['android'],
  precondition: ['설정 창 열림 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-136',
  name: '설정 창 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [설정제목, 소리막대, 지금화질, 로비톱니, 톱니로닫기, 소리저장, 화질한번, 화질세번, 닫기버튼],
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

  await test.case(설정제목, async () => {
    await test.step('로비 톱니바퀴로 설정 창 열기', async () => {
      await 설정창.열기(game);
      await verify('설정 창 열림 상태', await 설정창.열렸나(game), true, { blocker: true });
    });
    await test.step('설정 창 제목 읽기', async () => {
      await verify('설정 창 제목이 "Settings" 로 표시된다', await (await 설정창.열기(game)).제목(), 'Settings');
    });
  });

  await test.case(소리막대, async () => {
    await test.step('설정 창 소리 막대 읽기', async () => {
      const 창 = await 설정창.열기(game);
      await verify('설정 창 열림 상태', await 설정창.열렸나(game), true, { blocker: true });
      await verify('"Overall Volume" · "Music Volume" 막대가 노출된다', (await 창.소리막대이름들()).join(' · '), 'Overall Volume · Music Volume');
    });
  });

  await test.case(지금화질, async () => {
    await test.step('화질 버튼 글 읽기', async () => {
      const 창 = await 설정창.열기(game);
      await verify('설정 창 열림 상태', await 설정창.열렸나(game), true, { blocker: true });
      await verify('화질 버튼에 지금 화질 이름이 표시된다', 화질차례.includes(await 창.화질()), true);
    });
  });

  await test.case(로비톱니, async () => {
    await test.step('로비 톱니바퀴 선택', async () => {
      if (await 설정창.열렸나(game)) await (await 설정창.열기(game)).닫기누르기();
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 설정창.열기(game);
      await verify('로비에서 설정 창이 노출된다', await 설정창.열렸나(game), true);
    });
  });

  await test.case(톱니로닫기, async () => {
    await test.step('톱니바퀴 다시 선택', async () => {
      const 창 = await 설정창.열기(game);
      await verify('설정 창 열림 상태', await 설정창.열렸나(game), true, { blocker: true });
      await 창.톱니바퀴로닫기();
      await verify('설정 창이 닫힌다', await 설정창.열렸나(game), false);
    });
  });

  await test.case(소리저장, async () => {
    await test.step('설정 창 다시 열기', async () => {
      await 설정창.열기(game);
      await verify('설정 창 열림 상태', await 설정창.열렸나(game), true, { blocker: true });
    });
    await test.step('소리 막대를 끌어 바꾼 뒤 게임 다시 켜기', async () => {
      const 창 = await 설정창.열기(game);
      const 앞 = await 창.소리막대값('MasterVolume');
      const 바꾼값 = await 창.소리막대옮기기('MasterVolume', 앞 > 0.5 ? 0.15 : 0.85);
      await 다시켜고로그인화면(game);
      const 다시 = await 설정창.열기(game);
      await verify('소리 막대 값이 바꾼 값으로 표시된다', await 다시.소리막대값('MasterVolume'), 바꾼값);
    });
  });

  await test.case(화질한번, async () => {
    await test.step('화질 버튼 한 번 선택', async () => {
      const 창 = await 설정창.열기(game);
      await verify('설정 창 열림 상태', await 설정창.열렸나(game), true, { blocker: true });
      const 앞 = await 창.화질();
      await verify('화질 버튼 글이 다음 화질로 바뀌어 표시된다', await 창.화질누르기(), 다음화질(앞));
    });
  });

  await test.case(화질세번, async () => {
    await test.step('화질을 "Low" 로 맞추기', async () => {
      const 창 = await 설정창.열기(game);
      for (let 번 = 0; 번 < 화질차례.length && (await 창.화질()) !== 'Low'; 번 += 1) await 창.화질누르기();
      await verify('설정 창 열림 상태', await 설정창.열렸나(game), true, { blocker: true });
      await verify('화질이 "Low" 로 표시된다', await 창.화질(), 'Low', { blocker: true });
    });
    await test.step('화질 버튼 세 번 선택', async () => {
      const 창 = await 설정창.열기(game);
      const 본것 = [await 창.화질()];
      for (let 번 = 0; 번 < 3; 번 += 1) 본것.push(await 창.화질누르기());
      await verify('화질이 "Low" → "Medium" → "High" → "Low" 차례로 표시된다', 본것.join(' → '), 'Low → Medium → High → Low');
    });
  });

  await test.case(닫기버튼, async () => {
    await test.step('설정 창 닫기 버튼 선택', async () => {
      const 창 = await 설정창.열기(game);
      await verify('설정 창 열림 상태', await 설정창.열렸나(game), true, { blocker: true });
      await 창.닫기누르기();
      await verify('닫기 버튼으로 설정 창이 닫힌다', await 설정창.열렸나(game), false);
    });
  });
});
