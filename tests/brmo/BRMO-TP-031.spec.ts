import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 계정되돌리기, 기준으로되돌리기, 실패걸기, 우편지급, 제목으로지급찾기, 캐릭터읽기 } from './helpers/game-state.helper.js';
import { GM골드, GM레벨, GM상태, GM퀘스트처음 } from './helpers/gm.helper.js';
import { 로그인화면으로, 로비로, 메인메뉴로, 지금장면 } from './helpers/play.helper.js';
import { HUD상단바 } from './components/hud-window.component.js';
import { 가방창 } from './pages/bag.page.js';
import { 길드창 } from './pages/guild.page.js';
import { 우편함창 } from './pages/mail.page.js';
import { 일일퀘스트창 } from './pages/quest.page.js';
import { 상점창 } from './pages/shop.page.js';

const 골드우편제목 = '[QA] TP031 골드 우편';
const 단검우편제목 = '[QA] TP031 단검 우편';

const 우편받기저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-003',
  name: '골드 첨부 우편 1통 상태에서 우편 [받기] 버튼 선택 직후 운영툴 읽기 시 운영툴 캐릭터 골드가 첨부만큼 늘어 표시된다',
  platforms: ['android'],
  precondition: ['골드 첨부 우편 1통 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    첨부골드: z.number().int().min(1).describe('우편에 첨부할 골드 — 1 이상').default(100),
  }),
  expected: null,
});

const 주기저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-001',
  name: '로비 화면 골드를 바꾼 뒤 10초 기다리기 시 운영툴 캐릭터 골드가 바꾼 값으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({ 바꿀골드: z.number().int().min(0).describe('채팅 칸 /gm gold 로 바꿀 골드 — 0 이상').default(777) }),
  expected: null,
});

const 끊을때저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-002',
  name: '로비 화면 골드를 바꾼 직후 [X] 버튼으로 접속 끊기 시 운영툴 캐릭터 골드가 바꾼 값으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({ 바꿀골드: z.number().int().min(0).describe('채팅 칸 /gm gold 로 바꿀 골드 — 0 이상').default(888) }),
  expected: null,
});

const 저장실패뒤 = defineCase({
  tcId: 'BRMO-FN-SAVE-005',
  name: '캐릭터 저장 요청 실패 걸린 상태에서 골드를 바꾼 뒤 20초 기다리기 시 저장 실패 뒤 다음 주기에 운영툴 캐릭터 골드가 바꾼 값으로 표시된다',
  platforms: ['android'],
  precondition: ['캐릭터 저장 요청 실패 걸린 상태'],
  techniques: ['동등 분할'],
  params: z.object({ 바꿀골드: z.number().int().min(0).describe('채팅 칸 /gm gold 로 바꿀 골드 — 0 이상').default(999) }),
  expected: null,
});

const 레벨저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-006',
  name: '로비 화면 채팅 칸에 "/gm level 5" 입력 후 저장 기다리기 시 운영툴 캐릭터 레벨이 5 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 구매골드저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-008',
  name: '로비 화면 상점에서 "조약돌" 구매 후 저장 기다리기 시 운영툴 캐릭터 골드가 구매 뒤 값으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 구매가방저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-009',
  name: '로비 화면 상점에서 "조약돌" 구매 후 저장 기다려 가방 읽기 시 운영툴 캐릭터 가방에 "조약돌" 1개가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 장착저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-010',
  name: '가방에 "녹슨 단검" 보유 상태에서 "녹슨 단검" 장착 후 다시 접속 시 가방 창 무기 칸에 "녹슨 단검"이 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "녹슨 단검" 보유 상태'],
  params: null,
  expected: null,
});

const 퀘스트저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-011',
  name: '일일 퀘스트 처음 상태에서 상점에서 1개 구매 후 다시 접속 시 "상점에서 물건 구매" 진행이 "1/1" 로 표시된다',
  platforms: ['android'],
  precondition: ['일일 퀘스트 처음 상태'],
  params: null,
  expected: null,
});

const 길드저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-013',
  name: '길드 없음 · 골드 600 상태에서 길드를 만든 뒤 다시 접속 시 길드 창에 만든 길드 이름이 표시된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 골드 600 상태'],
  params: z.object({ 길드이름: z.string().optional().describe('만들 길드 이름 — 비우면 "QA" 뒤에 시각 숫자를 붙여 짓는다') }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-031',
  name: '저장 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [우편받기저장, 주기저장, 끊을때저장, 저장실패뒤, 레벨저장, 구매골드저장, 구매가방저장, 장착저장, 퀘스트저장, 길드저장],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 서버 = async (): Promise<Awaited<ReturnType<typeof 캐릭터읽기>>> => 캐릭터읽기(admin, 일반.아이디);
  const 서버골드기다리기 = async (바라는: number, 한도초: number): Promise<number> => 바뀔때까지읽기(async () => (await 서버()).골드, (골드) => 골드 === 바라는, 한도초);
  const 로비다시 = async (): Promise<void> => {
    await 로그인화면으로(game);
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태(레벨 1 · 골드 200 · 길드 · 우편 없음)로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(우편받기저장, async ({ params: 칸 }) => {
    await test.step('운영툴로 골드 첨부 우편 보내기', async () => {
      await 우편지급(admin, 일반.아이디, 골드우편제목, [], 칸.첨부골드);
      const 지급 = await 제목으로지급찾기(admin, 골드우편제목);
      await verify('골드 첨부 우편 1통 상태', 지급.mails.filter((m) => m.status === 'SENT').length, 1, { blocker: true });
    });
    await test.step('우편 [받기] 버튼 선택 직후 운영툴 읽기', async () => {
      const 앞골드 = (await 서버()).골드;
      const 우편함 = await 우편함창.열기(game);
      await 바뀔때까지읽기(async () => 우편함.우편제목들(), (들) => 들.includes(골드우편제목), 15);
      await 우편함.받기(골드우편제목);
      const 뒤골드 = await 바뀔때까지읽기(async () => (await 서버()).골드, (골드) => 골드 !== 앞골드, 2);
      await 우편함.닫기();
      await verify('운영툴 캐릭터 골드가 첨부만큼 늘어 표시된다', 뒤골드 - 앞골드, 칸.첨부골드);
    });
  });

  await test.case(주기저장, async ({ params: 칸 }) => {
    await test.step('골드를 바꾼 뒤 10초 기다리기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await GM골드(game, 칸.바꿀골드);
      await verify('운영툴 캐릭터 골드가 바꾼 값으로 표시된다', await 서버골드기다리기(칸.바꿀골드, 20), 칸.바꿀골드);
    });
  });

  await test.case(끊을때저장, async ({ params: 칸 }) => {
    await test.step('골드를 바꾼 직후 [X] 버튼으로 접속 끊기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await GM골드(game, 칸.바꿀골드);
      await verify('"/gm stat" 저장대기가 "예" 로 표시된다', (await GM상태(game))['저장대기'] ?? null, '예', { blocker: true });
      await 메인메뉴로(game);
      await verify('운영툴 캐릭터 골드가 바꾼 값으로 표시된다', await 서버골드기다리기(칸.바꿀골드, 2), 칸.바꿀골드);
    });
  });

  await test.case(저장실패뒤, async ({ params: 칸 }) => {
    await test.step('로비 진입 후 캐릭터 저장 요청 실패 걸기', async () => {
      await 로비다시();
      const 걸림 = await 실패걸기(admin, '/api/saveplayercharacter').then(() => true);
      await verify('캐릭터 저장 요청 실패 걸린 상태', 걸림, true, { blocker: true });
    });
    await test.step('골드를 바꾼 뒤 20초 기다리기', async () => {
      await GM골드(game, 칸.바꿀골드);
      await verify('저장 실패 뒤 다음 주기에 운영툴 캐릭터 골드가 바꾼 값으로 표시된다', await 서버골드기다리기(칸.바꿀골드, 30), 칸.바꿀골드);
    });
  });

  await test.case(레벨저장, async () => {
    await test.step('채팅 칸에 "/gm level 5" 입력 후 저장 기다리기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await GM레벨(game, 5);
      await verify('운영툴 캐릭터 레벨이 5 로 표시된다', await 바뀔때까지읽기(async () => (await 서버()).level, (레벨) => 레벨 === 5, 20), 5);
    });
  });

  await test.case(구매골드저장, async () => {
    await test.step('상점에서 "조약돌" 구매 후 저장 기다리기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상단바 = new HUD상단바(game);
      const 앞화면골드 = await 상단바.골드();
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      const 뒤화면골드 = await 바뀔때까지읽기(async () => 상단바.골드(), (골드) => 골드 !== 앞화면골드, 10);
      await 상점.닫기();
      await verify('운영툴 캐릭터 골드가 구매 뒤 값으로 표시된다', await 서버골드기다리기(뒤화면골드, 20), 뒤화면골드);
    });
  });

  await test.case(구매가방저장, async () => {
    await test.step('일반 회원을 기준 상태로 되돌린 뒤 로비 진입', async () => {
      await 로그인화면으로(game);
      await 계정되돌리기(admin, 일반.아이디, 일반.비밀번호, 'base');
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await verify('운영툴 캐릭터 가방에 "조약돌" 이 노출되지 않는다', (await 서버()).가방['조약돌'] ?? 0, 0, { blocker: true });
    });
    await test.step('상점에서 "조약돌" 구매 후 저장 기다려 가방 읽기', async () => {
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      await 상점.닫기();
      await verify('운영툴 캐릭터 가방에 "조약돌" 1개가 표시된다', await 바뀔때까지읽기(async () => (await 서버()).가방['조약돌'] ?? 0, (수) => 수 > 0, 20), 1);
    });
  });

  await test.case(장착저장, async () => {
    await test.step('운영툴로 "녹슨 단검" 우편을 보내 받기', async () => {
      await 우편지급(admin, 일반.아이디, 단검우편제목, [{ itemName: '녹슨 단검', quantity: 1 }]);
      const 우편함 = await 우편함창.열기(game);
      await 바뀔때까지읽기(async () => 우편함.우편제목들(), (들) => 들.includes(단검우편제목), 15);
      await 우편함.받기(단검우편제목);
      await 우편함.닫기();
      const 단검 = await 바뀔때까지읽기(async () => (await 서버()).가방['녹슨 단검'] ?? 0, (수) => 수 > 0, 10);
      await verify('가방에 "녹슨 단검" 보유 상태', 단검 > 0, true, { blocker: true });
    });
    await test.step('"녹슨 단검" 장착 후 다시 접속', async () => {
      const 가방 = await 가방창.열기(game);
      await 가방.장착('녹슨 단검');
      await 가방.닫기();
      await 로비다시();
      const 다시가방 = await 가방창.열기(game);
      await verify('가방 창 무기 칸에 "녹슨 단검"이 표시된다', (await 다시가방.장착칸('무기')).이름, '녹슨 단검');
      await 다시가방.닫기();
    });
  });

  await test.case(퀘스트저장, async () => {
    await test.step('채팅 칸 "/gm quest reset" 으로 일일 퀘스트 처음으로 되돌리기', async () => {
      await GM퀘스트처음(game);
      const 퀘스트 = await 일일퀘스트창.열기(game);
      const 진행 = (await 퀘스트.줄글('상점에서 물건 구매')).진행;
      await 퀘스트.닫기();
      await verify('일일 퀘스트 처음 상태', 진행, '0/1', { blocker: true });
    });
    await test.step('상점에서 1개 구매 후 다시 접속', async () => {
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      await 상점.닫기();
      await 로비다시();
      const 퀘스트 = await 일일퀘스트창.열기(game);
      await verify('"상점에서 물건 구매" 진행이 "1/1" 로 표시된다', (await 퀘스트.줄글('상점에서 물건 구매')).진행, '1/1');
      await 퀘스트.닫기();
    });
  });

  await test.case(길드저장, async ({ params: 칸 }) => {
    const 이름 = 칸.길드이름 ?? `QA${String(Date.now() % 1_000_000)}`;
    await test.step('채팅 칸 "/gm gold 600" 으로 골드 맞추기', async () => {
      await GM골드(game, 600);
      const 길드 = await 길드창.열기(game);
      const 없음 = !(await 길드.길드있음());
      await 길드.닫기();
      await verify('길드 없음 · 골드 600 상태', 없음 && (await new HUD상단바(game).골드()) === 600, true, { blocker: true });
    });
    await test.step('길드를 만든 뒤 다시 접속', async () => {
      const 길드 = await 길드창.열기(game);
      await 길드.만들기(이름);
      await 바뀔때까지읽기(async () => 길드.길드있음(), (있음) => 있음, 10);
      await 길드.닫기();
      await 로비다시();
      const 다시길드 = await 길드창.열기(game);
      await verify('길드 창에 만든 길드 이름이 표시된다', await 다시길드.머리글(), 이름);
      await 다시길드.닫기();
    });
  });
});
