import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM골드, GM퀘스트처음, 계정되돌리기, 우편지급, 캐릭터정보, QA우편회수 } from './helpers/game-state.helper.js';
import { 아이템수기다리기, 저장될때까지 } from './helpers/ops-wait.helper.js';
import { 로그인하기, 로비로, 메인메뉴로 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 길드창 } from './pages/guild.page.js';
import { 우편함창 } from './pages/mail.page.js';
import { 퀘스트창 } from './pages/quest.page.js';
import { 상점창 } from './pages/shop.page.js';

const 우편제목 = '[QA] TP016 물약 2개';

const 받기저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-003',
  name: '로비 화면 [우편함] 창 [받기] 선택 후 5초 대기 시 운영 API 캐릭터 아이템의 체력 물약이 2개 늘어난다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 2개 첨부 우편 도착 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 가방남음 = defineCase({
  tcId: 'BRMO-FN-SAVE-009',
  name: '로비 화면 메인 메뉴로 나간 뒤 다시 로그인 시 가방에 [조약돌] 줄이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 조약돌 구매 후 저장 완료 상태'],
  params: null,
  expected: null,
});

const 장착남음 = defineCase({
  tcId: 'BRMO-FN-SAVE-010',
  name: '로비 화면 녹슨 단검 장착 저장 뒤 메인 메뉴로 나갔다가 다시 로그인 시 가방 [무기] 칸에 [녹슨 단검] 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 장착 후 저장 완료 상태'],
  params: null,
  expected: null,
});

const 퀘스트남음 = defineCase({
  tcId: 'BRMO-FN-SAVE-011',
  name: '로비 화면 퀘스트 진행 저장 뒤 메인 메뉴로 나갔다가 다시 로그인 시 [일일 퀘스트] 창 [상점에서 물건 구매] 진행이 "1/1" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 구매 퀘스트 1/1 저장 완료 상태'],
  params: null,
  expected: null,
});

const 길드남음 = defineCase({
  tcId: 'BRMO-FN-SAVE-013',
  name: '로비 화면 길드 만들기 저장 뒤 메인 메뉴로 나갔다가 다시 로그인 시 [길드] 창 위쪽에 만든 길드 이름이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 만들기 후 저장 완료 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-016',
  name: '가방 · 장비 · 퀘스트 · 길드 · 우편 받기를 바꾸고 다시 로그인하거나 운영 API 로 남은 값을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [받기저장, 가방남음, 장착남음, 퀘스트남음, 길드남음],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const 로비에서기 = async (): Promise<void> => {
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
  };
  const 다시들어가기 = async (): Promise<void> => {
    await 메인메뉴로(game);
    await 로그인하기(game, 아이디, 비밀번호);
  };

  await test.cleanup('안 받은 [QA] 우편 회수 · 일반 회원 가방 · 장비 · 길드를 기준 상태로 되돌린다', async () => {
    await QA우편회수(admin);
    await 메인메뉴로(game);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 로비 진입', async () => {
    await 로비에서기();
  });

  await test.case(받기저장, async () => {
    await test.step('[우편함] 창 [받기] 선택 후 5초 대기', async () => {
      await 로비에서기();
      await 우편지급(admin, '일반 회원', {
        제목: 우편제목,
        아이템: [{ itemName: '체력 물약', quantity: 2 }],
      });
      const 앞 = (await 캐릭터정보(admin, '일반 회원')).items['체력 물약'] ?? 0;
      const 창 = await 우편함창.열기(game);
      await verify('[우편함] 창에 체력 물약 2개 첨부 우편이 노출된다', (await 창.줄기다리기(우편제목)) !== null, true, { blocker: true });
      await 창.받기(우편제목);
      await verify('운영 API 캐릭터 아이템의 체력 물약이 2개 늘어난다', await 아이템수기다리기(admin, '일반 회원', '체력 물약', 앞 + 2, 5_000), 앞 + 2);
      await 창.닫기();
    });
  });

  await test.case(가방남음, async () => {
    await test.step('메인 메뉴로 나간 뒤 다시 로그인', async () => {
      await 로비에서기();
      const 앞 = (await 캐릭터정보(admin, '일반 회원')).items['조약돌'] ?? 0;
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      await 상점.닫기();
      await verify('운영 API 캐릭터 아이템에 조약돌 구매가 저장된다', await 아이템수기다리기(admin, '일반 회원', '조약돌', 앞 + 1, 20_000), 앞 + 1, { blocker: true });
      await 다시들어가기();
      const 가방 = await 가방창.열기(game);
      await verify('가방에 [조약돌] 줄이 표시된다', (await 가방.이름줄들('조약돌')).length > 0, true);
      await 가방.닫기();
    });
  });

  await test.case(장착남음, async () => {
    await test.step('녹슨 단검 장착 저장 뒤 메인 메뉴로 나갔다가 다시 로그인', async () => {
      await 로비에서기();
      const 상점 = await 상점창.열기(game);
      await 상점.구매('녹슨 단검');
      await 상점.닫기();
      const 가방 = await 가방창.열기(game);
      await 가방.장착('녹슨 단검');
      await 가방.칸아이템기다리기('무기', '녹슨 단검');
      await 가방.닫기();
      await 저장될때까지(game);
      const 다시가방 = await 가방창.열기(game);
      await verify('가방 [무기] 칸에 [녹슨 단검] 장착이 저장된다', await 다시가방.칸아이템('무기'), '녹슨 단검', { blocker: true });
      await 다시가방.닫기();
      await 다시들어가기();
      const 들어온가방 = await 가방창.열기(game);
      await verify('가방 [무기] 칸에 [녹슨 단검] 이 표시된다', await 들어온가방.칸아이템기다리기('무기', '녹슨 단검'), '녹슨 단검');
      await 들어온가방.닫기();
    });
  });

  await test.case(퀘스트남음, async () => {
    await test.step('퀘스트 진행 저장 뒤 메인 메뉴로 나갔다가 다시 로그인', async () => {
      await 로비에서기();
      await GM퀘스트처음(game);
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      await 상점.닫기();
      await 저장될때까지(game);
      const 퀘스트 = await 퀘스트창.열기(game);
      await verify('[상점에서 물건 구매] 진행 "1/1" 이 저장된다', await 퀘스트.진행글기다리기('상점에서 물건 구매', '1/1'), '1/1', { blocker: true });
      await 퀘스트.닫기();
      await 다시들어가기();
      const 다시퀘스트 = await 퀘스트창.열기(game);
      await verify('[일일 퀘스트] 창 [상점에서 물건 구매] 진행이 "1/1" 로 표시된다', await 다시퀘스트.진행글('상점에서 물건 구매'), '1/1');
      await 다시퀘스트.닫기();
    });
  });

  await test.case(길드남음, async () => {
    await test.step('길드 만들기 저장 뒤 메인 메뉴로 나갔다가 다시 로그인', async () => {
      await 로비에서기();
      await GM골드(game, 500);
      const 길드이름 = `QA${String(Date.now()).slice(-6)}`;
      const 창 = await 길드창.열기(game);
      const 앞글 = await 창.위쪽글();
      await 창.만들기(길드이름);
      const 만든뒤 = (await 창.위쪽글기다리기(앞글)) ?? '';
      await 창.닫기();
      await 저장될때까지(game);
      await verify('[길드] 창 위쪽에 길드 만들기가 반영된다', 만든뒤.includes(길드이름), true, { blocker: true });
      await 다시들어가기();
      const 다시창 = await 길드창.열기(game);
      await verify('[길드] 창 위쪽에 만든 길드 이름이 표시된다', ((await 다시창.위쪽글()) ?? '').includes(길드이름), true);
      await 다시창.닫기();
    });
  });
});
