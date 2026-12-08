import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { GM골드, GM레벨, 계정되돌리기, 캐릭터정보 } from './helpers/game-state.helper.js';
import { 태그색 } from './helpers/read.helper.js';
import { 기준상태로그인, 로비로, 장면 } from './helpers/scene.helper.js';
import { 설정창 } from './pages/settings.page.js';

const HUD노출 = defineCase({
  tcId: 'BRMO-FN-HUD-002',
  name: '로비 화면 진입 시 상단 바 · 메뉴 · 채팅 띠가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 이름줄 = defineCase({
  tcId: 'BRMO-FN-HUD-004',
  name: '로비 화면 상단 바 영역 진입 시 상단 바에 "Lv.1" 과 캐릭터 이름이 공백 둘로 이어져 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 레벨 1 상태'],
  params: null,
  expected: null,
});

const 레벨색 = defineCase({
  tcId: 'BRMO-FN-HUD-005',
  name: '로비 화면 상단 바 레벨 글씨 영역 진입 시 상단 바 레벨 글씨가 금색으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 골드 = defineCase({
  tcId: 'BRMO-FN-HUD-006',
  name: '로비 화면 상단 바 오른쪽 영역 진입 시 상단 바 오른쪽에 "200 G" 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 200 상태'],
  params: null,
  expected: null,
});

const 경험치 = defineCase({
  tcId: 'BRMO-FN-HUD-007',
  name: '로비 화면 상단 바 아래 영역 진입 시 경험치 막대와 "0/100" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 레벨 1 · 경험치 0 상태'],
  params: null,
  expected: null,
});

const 메뉴차례 = defineCase({
  tcId: 'BRMO-FN-HUD-008',
  name: '로비 화면 메뉴 영역 진입 시 메뉴가 "가방" · "상점" · "퀘스트" · "우편" · "친구" · "길드" 차례로 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 메뉴세로 = defineCase({
  tcId: 'BRMO-FN-HUD-009',
  name: '로비 메뉴 영역 진입 시 로비 메뉴가 왼쪽 세로 줄로 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 설정 = defineCase({
  tcId: 'BRMO-FN-SETTING-003',
  name: '로비 화면 오른쪽 위 톱니바퀴 선택 시 [Settings] 설정 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-047',
  name: '로비에서 상단 바 · 메뉴 · 채팅 띠와 설정 창 톱니바퀴를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [HUD노출, 이름줄, 레벨색, 골드, 경험치, 메뉴차례, 메뉴세로, 설정],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const hud = new HUD부품(game);

  await test.cleanup('일반 회원 계정 기준 상태로 되돌리기', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('기준 상태 일반 회원 로그인 후 로비 화면 진입', async () => {
    await 기준상태로그인(game, admin, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(HUD노출, async () => {
    await test.step('로비 화면 진입', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 상단 = await verify('상단 바가 노출된다', await hud.떴나(), true);
      const 메뉴 = await verify('메뉴가 노출된다', (await game.find(HUD부품.메뉴줄)) !== null, true);
      const 띠 = await verify('채팅 띠가 노출된다', (await game.find(HUD부품.채팅띠)) !== null, true);
      await verify('상단 바 · 메뉴 · 채팅 띠가 노출된다', 상단 && 메뉴 && 띠, true);
    });
  });

  await test.case(이름줄, async () => {
    await test.step('상단 바 영역 진입', async () => {
      await GM레벨(game, 1);
      const 경험치글 = await hud.경험치글();
      await verify('상단 바 경험치 글이 "0/100" 으로 맞춰진 채 표시된다', 경험치글, '0/100', { blocker: true });
      const 캐릭터이름 = (await 캐릭터정보(admin, '일반 회원')).name;
      await verify('상단 바에 "Lv.1" 과 캐릭터 이름이 공백 둘로 이어져 표시된다', (await hud.이름줄()) === `Lv.1  ${캐릭터이름}`, true);
    });
  });

  await test.case(레벨색, async () => {
    await test.step('상단 바 레벨 글씨 영역 진입', async () => {
      await verify('상단 바 이름 줄이 "Lv." 로 시작해 표시된다', (await hud.이름줄()).startsWith('Lv.'), true, { blocker: true });
      await verify('상단 바 레벨 글씨가 금색으로 표시된다', 태그색(await hud.이름줄원문()), '#FFD152');
    });
  });

  await test.case(골드, async () => {
    await test.step('상단 바 오른쪽 영역 진입', async () => {
      await GM골드(game, 200);
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await verify('상단 바 오른쪽에 "200 G" 가 표시된다', await hud.골드글기다리기('200 G'), '200 G');
    });
  });

  await test.case(경험치, async () => {
    await test.step('상단 바 아래 영역 진입', async () => {
      await GM레벨(game, 1);
      await verify('상단 바 이름 줄이 "Lv.1" 로 시작해 표시된다', (await hud.이름줄()).startsWith('Lv.1 '), true, { blocker: true });
      const 막대 = await verify('경험치 막대가 빈 채 표시된다', await hud.경험치막대(), 0);
      const 글 = await verify('경험치 막대에 "0/100" 이 표시된다', await hud.경험치글(), '0/100');
      await verify('경험치 막대와 "0/100" 이 표시된다', 막대 && 글, true);
    });
  });

  await test.case(메뉴차례, async () => {
    await test.step('메뉴 영역 진입', async () => {
      await verify('메뉴가 노출된다', (await game.find(HUD부품.메뉴줄)) !== null, true, { blocker: true });
      await verify(
        '메뉴가 "가방" · "상점" · "퀘스트" · "우편" · "친구" · "길드" 차례로 노출된다',
        (await hud.메뉴글들()).map((g) => g.replace(/\s*\d+$/, '')).join(' · '),
        '가방 · 상점 · 퀘스트 · 우편 · 친구 · 길드',
      );
    });
  });

  await test.case(메뉴세로, async () => {
    await test.step('로비 메뉴 영역 진입', async () => {
      const 자리들 = (await hud.메뉴자리들()).map((m) => m.사각형).filter((r): r is number[] => r !== null && r.length >= 4);
      const 상단바 = await hud.사각형('상단바');
      await verify('메뉴 6개가 노출된다', 자리들.length, 6, { blocker: true });
      const 가운데x = 자리들.map((r) => (r[0] ?? 0) + (r[2] ?? 0) / 2);
      const 가운데y = 자리들.map((r) => (r[1] ?? 0) + (r[3] ?? 0) / 2);
      const 가장좁은 = Math.min(...자리들.map((r) => r[2] ?? 0));
      const 한줄 = await verify('메뉴 6개가 같은 세로 줄에 놓인다', Math.max(...가운데x) - Math.min(...가운데x) <= 가장좁은 / 2, true);
      const 위아래 = await verify('메뉴 6개가 위아래로 나뉘어 놓인다', new Set(가운데y.map((y) => Math.round(y))).size, 6);
      const 화면가운데 = 상단바 === null ? null : (상단바[0] ?? 0) + (상단바[2] ?? 0) / 2;
      const 왼쪽 = await verify('메뉴 줄이 화면 왼쪽 절반에 놓인다', 화면가운데 !== null && Math.max(...가운데x) < 화면가운데, true);
      await verify('로비 메뉴가 왼쪽 세로 줄로 노출된다', 한줄 && 위아래 && 왼쪽, true);
    });
  });

  await test.case(설정, async () => {
    await test.step('오른쪽 위 톱니바퀴 선택', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 창 = await 설정창.열기(game);
      await verify('[Settings] 설정 창이 노출된다', await 설정창.열렸나(game), true);
      const 배치 = await game.layout(설정창.창);
      await verify('[Settings] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 배치.problems, []);
      await 창.닫기();
    });
  });
});
