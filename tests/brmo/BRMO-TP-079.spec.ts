import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 상점에서사기 } from './helpers/items.helper.js';
import { 바뀔때까지 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM골드, GM퀘스트채우기, GM퀘스트처음, 열린창모두닫기 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 일일퀘스트창 } from './pages/quest.page.js';

const 세줄 = defineCase({
  tcId: 'BRMO-FN-QUEST-001',
  name: '로비 일일 퀘스트 창 진입 시 퀘스트 줄이 3종으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['quest:임프 30마리 처치', 'quest:던전 보스 처치', 'quest:상점에서 물건 구매'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 받기없이진행 = defineCase({
  tcId: 'BRMO-FN-QUEST-002',
  name: '일일 퀘스트 창 버튼 읽기 시 퀘스트 받기 버튼 없이 진행 막대가 표시된다',
  platforms: ['android'],
  precondition: ['일일 퀘스트 처음 상태'],
  elements: ['quest:임프 30마리 처치'],
  params: null,
  expected: null,
});

const 목표안넘음 = defineCase({
  tcId: 'BRMO-FN-QUEST-003',
  name: '상점에서 한 번 더 구매 후 퀘스트 창 진입 시 "상점에서 물건 구매" 진행이 "1/1" 로 표시된다',
  platforms: ['android'],
  precondition: ['"상점에서 물건 구매" 퀘스트 완료 상태'],
  elements: ['quest:상점에서 물건 구매'],
  params: null,
  expected: null,
});

const 채우면켜짐 = defineCase({
  tcId: 'BRMO-FN-QUEST-004',
  name: '목표 채운 뒤 일일 퀘스트 창 진입 시 목표를 채운 줄의 [보상 받기] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['일일 퀘스트 목표 모두 채움 상태'],
  elements: ['quest:임프 30마리 처치', 'quest:던전 보스 처치', 'quest:상점에서 물건 구매'],
  params: null,
  expected: null,
});

const 채우기전꺼짐 = defineCase({
  tcId: 'BRMO-FN-QUEST-010',
  name: '목표를 채우기 전 [보상 받기] 버튼 읽기 시 [보상 받기] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일일 퀘스트 처음 상태'],
  elements: ['quest:임프 30마리 처치'],
  params: null,
  expected: null,
});

const 채운줄바탕 = defineCase({
  tcId: 'BRMO-FN-QUEST-011',
  name: '채운 줄 바탕 색 읽기 시 목표를 채운 줄 바탕이 안 채운 줄과 다른 색으로 표시된다',
  platforms: ['android'],
  precondition: ['"상점에서 물건 구매" 만 목표 채움 상태'],
  elements: ['quest:상점에서 물건 구매'],
  params: null,
  expected: null,
});

const 초록받음 = defineCase({
  tcId: 'BRMO-FN-QUEST-005',
  name: '"상점에서 물건 구매" 줄 [보상 받기] 버튼 선택 시 버튼 자리에 초록 "받음" 이 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: "받음" 글 색이 #80F280 으로 표시된다 · 화면 null)',
  precondition: ['일일 퀘스트 목표 모두 채움 상태'],
  elements: ['quest:상점에서 물건 구매'],
  params: null,
  expected: null,
});

const 받은줄단추없음 = defineCase({
  tcId: 'BRMO-FN-QUEST-006',
  name: '일일 퀘스트 창을 다시 열기 시 받은 줄에 [보상 받기] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['"상점에서 물건 구매" 보상 받은 상태'],
  elements: ['quest:상점에서 물건 구매'],
  params: null,
  expected: null,
});

const 퀘스트제목 = defineCase({
  tcId: 'BRMO-FN-QUEST-007',
  name: '로비 [퀘스트] 메뉴 선택 시 일일 퀘스트 창 제목이 "일일 퀘스트" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 보상글 = defineCase({
  tcId: 'BRMO-FN-QUEST-008',
  name: '퀘스트 첫 줄 보상 글 읽기 시 첫 줄에 이름과 "보상 골드 · 경험치" 글이 표시된다',
  platforms: ['android'],
  precondition: ['일일 퀘스트 처음 상태'],
  elements: ['quest:임프 30마리 처치'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-079',
  name: '일일 퀘스트 — 로비에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [세줄, 받기없이진행, 목표안넘음, 채우면켜짐, 채우기전꺼짐, 채운줄바탕, 받은줄단추없음, 퀘스트제목, 보상글, 초록받음],
});

test(procedure, async ({ game, admin, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  const 새로연퀘스트 = async (): Promise<일일퀘스트창> => {
    await 열린창모두닫기(game);
    return 일일퀘스트창.열기(game);
  };

  const 처음진행 = async (): Promise<string> => {
    await GM퀘스트처음(game);
    return (await (await 새로연퀘스트()).줄글('임프 30마리 처치')).진행;
  };

  const 모두채움 = async (): Promise<string> => {
    await GM퀘스트처음(game);
    await GM퀘스트채우기(game);
    const 퀘스트 = await 새로연퀘스트();
    const 진행들: string[] = [];
    for (const 이름 of ['임프 30마리 처치', '던전 보스 처치', '상점에서 물건 구매']) 진행들.push((await 퀘스트.줄글(이름)).진행);
    return 진행들.join(' · ');
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [회원]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 회원.아이디, 회원.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(세줄, async () => {
    await test.step('일일 퀘스트 창 진입', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 퀘스트 = await 새로연퀘스트();
      await verify('퀘스트 줄이 3종으로 표시된다', await 퀘스트.퀘스트이름들(), ['임프 30마리 처치', '던전 보스 처치', '상점에서 물건 구매']);
    });
  });

  await test.case(받기없이진행, async () => {
    await test.step('일일 퀘스트 창 버튼 읽기', async () => {
      await verify('일일 퀘스트 처음 상태', await 처음진행(), '0/30', { blocker: true });
      const 퀘스트 = await 새로연퀘스트();
      const 받기없음 = await verify('퀘스트 받기 버튼이 노출되지 않는다', (await 퀘스트.창단추들()).filter((이름) => 이름.includes('퀘스트 받기')), []);
      const 막대 = await verify('"임프 30마리 처치" 줄에 진행 막대가 노출된다', await 퀘스트.진행막대보이나('임프 30마리 처치'), true);
      await verify('퀘스트 받기 버튼 없이 진행 막대가 표시된다', 받기없음 && 막대, true);
    });
  });

  await test.case(목표안넘음, async () => {
    await test.step('상점에서 한 번 더 구매 후 퀘스트 창 진입', async () => {
      await GM퀘스트처음(game);
      await GM퀘스트채우기(game);
      await GM골드(game, 1000);
      await verify('"상점에서 물건 구매" 퀘스트 완료 상태', (await (await 새로연퀘스트()).줄글('상점에서 물건 구매')).진행, '1/1', { blocker: true });
      await 상점에서사기(game, '조약돌');
      const 퀘스트 = await 새로연퀘스트();
      await verify('"상점에서 물건 구매" 진행이 "1/1" 로 표시된다', (await 퀘스트.줄글('상점에서 물건 구매')).진행, '1/1');
    });
  });

  await test.case(채우면켜짐, async () => {
    await test.step('목표 채운 뒤 일일 퀘스트 창 진입', async () => {
      await verify('일일 퀘스트 목표 모두 채움 상태', await 모두채움(), '30/30 · 1/1 · 1/1', { blocker: true });
      const 퀘스트 = await 새로연퀘스트();
      const 임프 = await verify('"임프 30마리 처치" 줄 [보상 받기] 버튼이 활성화된다', (await 퀘스트.보상받기단추('임프 30마리 처치')).켜졌나, true);
      const 보스 = await verify('"던전 보스 처치" 줄 [보상 받기] 버튼이 활성화된다', (await 퀘스트.보상받기단추('던전 보스 처치')).켜졌나, true);
      const 구매 = await verify('"상점에서 물건 구매" 줄 [보상 받기] 버튼이 활성화된다', (await 퀘스트.보상받기단추('상점에서 물건 구매')).켜졌나, true);
      await verify('목표를 채운 줄의 [보상 받기] 버튼이 활성화된다', 임프 && 보스 && 구매, true);
    });
  });

  await test.case(채우기전꺼짐, async () => {
    await test.step('목표를 채우기 전 [보상 받기] 버튼 읽기', async () => {
      await verify('일일 퀘스트 처음 상태', await 처음진행(), '0/30', { blocker: true });
      const 퀘스트 = await 새로연퀘스트();
      await verify('[보상 받기] 버튼이 비활성화된다', (await 퀘스트.보상받기단추('임프 30마리 처치')).켜졌나, false);
    });
  });

  await test.case(채운줄바탕, async () => {
    await test.step('채운 줄 바탕 색 읽기', async () => {
      await GM퀘스트처음(game);
      await GM골드(game, 1000);
      await 상점에서사기(game, '조약돌');
      const 앞퀘스트 = await 새로연퀘스트();
      const 구매 = await verify('채운 줄 "상점에서 물건 구매" 진행 글이 1/1 로 표시된다', (await 앞퀘스트.줄글('상점에서 물건 구매')).진행, '1/1', { blocker: true });
      const 임프 = await verify('안 채운 줄 "임프 30마리 처치" 진행 글이 0/30 으로 표시된다', (await 앞퀘스트.줄글('임프 30마리 처치')).진행, '0/30', { blocker: true });
      await verify('"상점에서 물건 구매" 만 목표 채움 상태', 구매 && 임프, true, { blocker: true });
      const 퀘스트 = await 새로연퀘스트();
      const 채운색 = await 퀘스트.바탕색('상점에서 물건 구매');
      const 안채운색 = await 퀘스트.바탕색('임프 30마리 처치');
      await verify('목표를 채운 줄 바탕이 안 채운 줄과 다른 색으로 표시된다', JSON.stringify(채운색) === JSON.stringify(안채운색), false);
    });
  });

  await test.case(받은줄단추없음, async () => {
    await test.step('일일 퀘스트 창을 다시 열기', async () => {
      await GM퀘스트처음(game);
      await GM퀘스트채우기(game);
      const 받기전 = await 새로연퀘스트();
      const 앞 = (await 받기전.줄글('상점에서 물건 구매')).받음;
      await 받기전.보상받기('상점에서 물건 구매');
      await verify('"상점에서 물건 구매" 보상 받은 상태', await 바뀔때까지(async () => (await 받기전.줄글('상점에서 물건 구매')).받음, 앞), '받음', { blocker: true });
      const 퀘스트 = await 새로연퀘스트();
      await verify('받은 줄에 [보상 받기] 버튼이 노출되지 않는다', (await 퀘스트.보상받기단추('상점에서 물건 구매')).있나, false);
    });
  });

  await test.case(퀘스트제목, async () => {
    await test.step('[퀘스트] 메뉴 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 퀘스트 = await 새로연퀘스트();
      const 배치 = await game.layout('/Showcase HUD/Window 일일 퀘스트');
      await verify('[일일 퀘스트] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 배치.problems, []);
      await verify('일일 퀘스트 창 제목이 "일일 퀘스트" 로 표시된다', await 퀘스트.제목(), '일일 퀘스트');
    });
  });

  await test.case(보상글, async () => {
    await test.step('퀘스트 첫 줄 보상 글 읽기', async () => {
      await verify('일일 퀘스트 처음 상태', await 처음진행(), '0/30', { blocker: true });
      const 퀘스트 = await 새로연퀘스트();
      await verify('첫 줄에 이름과 "보상 골드 · 경험치" 글이 표시된다', (await 퀘스트.줄글('임프 30마리 처치')).보상, '보상 골드 150 · 경험치 200');
    });
  });

  await test.case(초록받음, async () => {
    await test.step('"상점에서 물건 구매" 줄 [보상 받기] 버튼 선택', async () => {
      await verify('일일 퀘스트 목표 모두 채움 상태', await 모두채움(), '30/30 · 1/1 · 1/1', { blocker: true });
      const 퀘스트 = await 새로연퀘스트();
      const 앞 = (await 퀘스트.줄글('상점에서 물건 구매')).받음;
      await 퀘스트.보상받기('상점에서 물건 구매');
      const 글 = await verify('버튼 자리에 "받음" 이 노출된다', await 바뀔때까지(async () => (await 퀘스트.줄글('상점에서 물건 구매')).받음, 앞), '받음');
      const 색 = await verify('"받음" 글 색이 #80F280 으로 표시된다', await 퀘스트.받음글색('상점에서 물건 구매'), '#80F280');
      await verify('버튼 자리에 초록 "받음" 이 노출된다', 글 && 색, true);
    });
  });
});
