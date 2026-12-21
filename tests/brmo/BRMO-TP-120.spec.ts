import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뒤로보냈다오기, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 가방에든개수, 바뀐뒤더보기 } from './helpers/entry.helper.js';
import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 우편지급, 제목으로지급찾기 } from './helpers/game-state.helper.js';
import { GM골드 } from './helpers/gm.helper.js';
import { 다시켜고로그인화면, 로그인, 로그인화면으로, 로비로, 지금장면 } from './helpers/play.helper.js';
import { HUD상단바, HUD알림 } from './components/hud-window.component.js';
import { 가방창 } from './pages/bag.page.js';
import { 친구파티창 } from './pages/friend-party.page.js';
import { 길드창 } from './pages/guild.page.js';
import { 우편함창 } from './pages/mail.page.js';
import { 상점창 } from './pages/shop.page.js';

const 단검우편제목 = '[QA] TP120 단검 우편';
const 골드우편제목 = '[QA] TP120 골드 우편';

const 두번구매골드 = defineCase({
  tcId: 'BRMO-FN-DUP-002',
  name: '골드 600 상태에서 "조약돌" [구매] 버튼 빠르게 두 번 선택 후 골드 읽기 시 골드가 구매 전보다 "조약돌" 2개 값만큼 줄어 표시된다',
  platforms: ['android'],
  precondition: ['골드 600 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 두번구매가방 = defineCase({
  tcId: 'BRMO-FN-DUP-001',
  name: '골드 600 상태에서 "조약돌" [구매] 버튼 빠르게 두 번 선택 시 가방에 "조약돌"이 2개 늘어 표시된다',
  platforms: ['android'],
  precondition: ['골드 600 상태'],
  params: null,
  expected: null,
});

const 두번판매 = defineCase({
  tcId: 'BRMO-FN-DUP-003',
  name: '가방에 "녹슨 단검" 1개 · 골드 200 상태에서 "녹슨 단검" [판매] 버튼 빠르게 두 번 선택 시 골드가 판매 전보다 "녹슨 단검" 1개 판매값만큼 늘어 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "녹슨 단검" 1개 · 골드 200 상태'],
  params: null,
  expected: null,
});

const 두번받기 = defineCase({
  tcId: 'BRMO-FN-DUP-004',
  name: '골드 100 첨부 우편 1통 · 골드 200 상태에서 우편 [받기] 버튼 빠르게 두 번 선택 시 골드가 받기 전보다 첨부 골드 100 만큼만 늘어 표시된다',
  platforms: ['android'],
  precondition: ['골드 100 첨부 우편 1통 · 골드 200 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 두번만들기 = defineCase({
  tcId: 'BRMO-FN-DUP-005',
  name: '길드 없음 · 골드 1200 상태에서 [만들기 · 500G] 버튼 빠르게 두 번 선택 시 골드가 만들기 전보다 500 만 줄어 표시된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 골드 1200 상태'],
  params: z.object({ 길드이름: z.string().optional().describe('만들 길드 이름 — 비우면 "QA" 뒤에 시각 숫자를 붙여 짓는다') }),
  expected: null,
});

const 끊김구매 = defineCase({
  tcId: 'BRMO-FN-DUP-006',
  name: '골드 600 상태에서 "조약돌" 구매 직후 와이파이를 끊었다 다시 켜기 시 가방에 "조약돌"이 1개만 늘어 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(켜진 오브젝트 중에 /Showcase HUD/Menu/Button 가방 이 없습니다)',
  precondition: ['골드 600 상태'],
  params: null,
  expected: null,
});

const 다시켜구매 = defineCase({
  tcId: 'BRMO-FN-DUP-007',
  name: '골드 600 상태에서 "조약돌" 구매 후 게임을 다시 켜 로그인 시 가방에 산 "조약돌"이 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-DUP-006 가 통과하지 못해 실행되지 않음)',
  precondition: ['골드 600 상태'],
  params: null,
  expected: null,
});

const 내렸다올리기 = defineCase({
  tcId: 'BRMO-FN-DUP-008',
  name: '로비 화면 게임을 30초 내렸다 다시 올리기 시 로비 화면이 이어서 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 공백친구신청 = defineCase({
  tcId: 'BRMO-FN-DUP-010',
  name: '로비 화면 이름 칸에 공백만 넣고 [친구 신청] 버튼 선택 시 친구 신청 알림이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  techniques: ['동등 분할'],
  params: z.object({ 공백이름: z.string().min(1).regex(/^\s+$/).describe('공백만 든 이름 — 띄어쓰기만').default('   ') }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-120',
  name: '중복 입력 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [두번구매골드, 두번구매가방, 두번판매, 두번받기, 두번만들기, 내렸다올리기, 공백친구신청, 다시켜구매, 끊김구매],
});

test(procedure, async ({ game, admin, driver, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 상단바 = new HUD상단바(game);
  const 로비다시 = async (): Promise<void> => {
    await 로그인화면으로(game);
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다(골드 · 가방)', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(두번구매골드, async () => {
    await test.step('채팅 칸 "/gm gold 600" 으로 골드 600 만들기', async () => {
      await GM골드(game, 600);
      await verify('골드 600 상태', await 상단바.골드(), 600, { blocker: true });
    });
    await test.step('"조약돌" [구매] 버튼 빠르게 두 번 선택 후 골드 읽기', async () => {
      const 상점 = await 상점창.열기(game);
      const 값 = Number(/\d+/.exec(await 상점.가격('조약돌'))?.[0] ?? NaN);
      const 앞 = await 상단바.골드();
      await 상점.두번구매('조약돌');
      const 뒤 = await 바뀐뒤더보기(async () => 상단바.골드(), 앞, 10, 3);
      await 상점.닫기();
      await verify('골드가 구매 전보다 "조약돌" 2개 값만큼 줄어 표시된다', 앞 - 뒤, 2 * 값);
    });
  });

  await test.case(두번구매가방, async () => {
    await test.step('채팅 칸 "/gm gold 600" 으로 골드 600 채우기', async () => {
      await GM골드(game, 600);
      await verify('골드 600 상태', await 상단바.골드(), 600, { blocker: true });
    });
    await test.step('"조약돌" [구매] 버튼 빠르게 두 번 선택', async () => {
      const 앞 = await 가방에든개수(game, '조약돌');
      const 상점 = await 상점창.열기(game);
      const 앞골드 = await 상단바.골드();
      await 상점.두번구매('조약돌');
      await 바뀔때까지읽기(async () => 상단바.골드(), (골드) => 골드 < 앞골드, 10);
      await 상점.닫기();
      await verify('가방에 "조약돌"이 2개 늘어 표시된다', (await 가방에든개수(game, '조약돌')) - 앞, 2);
    });
  });

  await test.case(두번판매, async () => {
    await test.step('운영툴로 "녹슨 단검" 우편을 보내 받고 골드 200 맞추기', async () => {
      await 우편지급(admin, 일반.아이디, 단검우편제목, [{ itemName: '녹슨 단검', quantity: 1 }]);
      const 우편함 = await 우편함창.열기(game);
      await 바뀔때까지읽기(async () => 우편함.우편제목들(), (들) => 들.includes(단검우편제목), 15);
      await 우편함.받기(단검우편제목);
      await 우편함.닫기();
      await GM골드(game, 200);
      const 단검 = await 가방에든개수(game, '녹슨 단검');
      await verify('가방에 "녹슨 단검" 1개 · 골드 200 상태', 단검 === 1 && (await 상단바.골드()) === 200, true, { blocker: true });
    });
    await test.step('"녹슨 단검" [판매] 버튼 빠르게 두 번 선택', async () => {
      const 가방 = await 가방창.열기(game);
      const 판매값 = Number(/\d+/.exec(await 가방.판매단추글('녹슨 단검'))?.[0] ?? NaN);
      const 앞 = await 상단바.골드();
      await 가방.두번판매('녹슨 단검');
      const 뒤 = await 바뀐뒤더보기(async () => 상단바.골드(), 앞, 10, 3);
      await 가방.닫기();
      await verify('골드가 판매 전보다 "녹슨 단검" 1개 판매값만큼 늘어 표시된다', 뒤 - 앞, 판매값);
    });
  });

  await test.case(두번받기, async () => {
    await test.step('운영툴로 골드 100 첨부 우편 보내고 골드 200 맞추기', async () => {
      await GM골드(game, 200);
      await 우편지급(admin, 일반.아이디, 골드우편제목, [], 100);
      const 지급 = await 제목으로지급찾기(admin, 골드우편제목);
      await verify('골드 100 첨부 우편 1통 · 골드 200 상태', 지급.mails.filter((m) => m.status === 'SENT').length === 1 && (await 상단바.골드()) === 200, true, { blocker: true });
    });
    await test.step('우편 [받기] 버튼 빠르게 두 번 선택', async () => {
      const 우편함 = await 우편함창.열기(game);
      await 바뀔때까지읽기(async () => 우편함.우편제목들(), (들) => 들.includes(골드우편제목), 15);
      const 앞 = await 상단바.골드();
      await 우편함.두번받기(골드우편제목);
      const 뒤 = await 바뀐뒤더보기(async () => 상단바.골드(), 앞, 10, 3);
      await 우편함.닫기();
      await verify('골드가 받기 전보다 첨부 골드 100 만큼만 늘어 표시된다', 뒤 - 앞, 100);
    });
  });

  await test.case(두번만들기, async ({ params: 칸 }) => {
    await test.step('채팅 칸 "/gm gold 1200" 으로 골드 맞추기', async () => {
      await GM골드(game, 1200);
      const 길드 = await 길드창.열기(game);
      const 없음 = !(await 길드.길드있음());
      await 길드.닫기();
      await verify('길드 없음 · 골드 1200 상태', 없음 && (await 상단바.골드()) === 1200, true, { blocker: true });
    });
    await test.step('[만들기 · 500G] 버튼 빠르게 두 번 선택', async () => {
      const 길드 = await 길드창.열기(game);
      const 앞 = await 상단바.골드();
      await 길드.두번만들기(칸.길드이름 ?? `QA${String(Date.now() % 1_000_000)}`);
      const 뒤 = await 바뀐뒤더보기(async () => 상단바.골드(), 앞, 10, 3);
      await 길드.닫기();
      await verify('골드가 만들기 전보다 500 만 줄어 표시된다', 앞 - 뒤, 500);
    });
  });

  await test.case(내렸다올리기, async () => {
    await test.step('게임을 30초 내렸다 다시 올리기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 뒤로보냈다오기(driver, 30);
      await verify('로비 화면이 이어서 표시된다', await 바뀔때까지읽기(async (): Promise<string> => 지금장면(game), (값) => 값 === '로비', 30), '로비');
    });
  });

  await test.case(공백친구신청, async ({ params: 칸 }) => {
    await test.step('이름 칸에 공백만 넣고 [친구 신청] 버튼 선택', async () => {
      await 로비다시();
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 친구 = await 친구파티창.열기(game);
      await 친구.친구신청(칸.공백이름);
      const 알림들 = await 바뀔때까지읽기(async () => new HUD알림(game).알림글들(), (들) => 들.some((글) => 글.includes('친구 신청')), 5);
      await verify('친구 신청 알림이 노출되지 않는다', 알림들.some((글) => 글.includes('친구 신청')), false);
      await 친구.닫기();
    });
  });

  await test.case(다시켜구매, async () => {
    await test.step('채팅 칸 "/gm gold 600" 으로 골드 다시 맞추기', async () => {
      await GM골드(game, 600);
      await verify('골드 600 상태', await 상단바.골드(), 600, { blocker: true });
    });
    await test.step('"조약돌" 구매 후 게임을 다시 켜 로그인', async () => {
      const 앞 = await 가방에든개수(game, '조약돌');
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      await 상점.닫기();
      await 다시켜고로그인화면(game);
      await 로그인(game, 일반.아이디, 일반.비밀번호);
      await verify('가방에 산 "조약돌"이 표시된다', (await 가방에든개수(game, '조약돌')) - 앞, 1);
    });
  });

  await test.case(끊김구매, async () => {
    await test.step('채팅 칸 "/gm gold 600" 으로 골드 맞추기', async () => {
      await GM골드(game, 600);
      await verify('골드 600 상태', await 상단바.골드(), 600, { blocker: true });
    });
    await test.step('"조약돌" 구매 직후 와이파이를 끊었다 다시 켜기', async () => {
      const 앞 = await 가방에든개수(game, '조약돌');
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => undefined);
      const 장면 = await 바뀔때까지읽기(async (): Promise<string> => 지금장면(game), (값) => 값 === '로비' || 값 === '로그인', 60);
      if (장면 === '로그인') await 로비다시();
      await verify('가방에 "조약돌"이 1개만 늘어 표시된다', (await 가방에든개수(game, '조약돌')) - 앞, 1);
    });
  });
});
