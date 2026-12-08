import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 폰상태에서 } from '@platform/kit/parts';

import { 안내창부품 } from './components/popup.component.js';
import { 로비로, 안내창닫기, 역할로그인, 장면 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';

const 본문주소 = `${안내창부품.루트}/MainText`;

const 둘째까지 = defineCase({
  tcId: 'BRMO-FN-LOGIN-035',
  name: '로비 화면 통신 끊김 상태에서 다시 연결 시도 대기 시 다시 연결을 2번째까지 시도한다',
  platforms: ['android'],
  precondition: ['로비 화면 · 통신 끊김 상태'],
  techniques: ['경계값 분석'],
  held: '보류 — 이유 없는 통신 끊김을 만들 길 없음(디바이스 와이파이 · 네트워크를 끊을 길이 없다)',
  params: null,
  expected: null,
});

const 셋째없음 = defineCase({
  tcId: 'BRMO-FN-LOGIN-036',
  name: '로비 화면 통신 끊김 상태에서 다시 연결 3번째 시도 대기 시 3번째 다시 연결은 시도하지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 통신 끊김 상태'],
  techniques: ['경계값 분석'],
  held: '보류 — 이유 없는 통신 끊김을 만들 길 없음(디바이스 와이파이 · 네트워크를 끊을 길이 없다)',
  params: null,
  expected: null,
});

const 시도간격 = defineCase({
  tcId: 'BRMO-FN-LOGIN-037',
  name: '로비 화면 통신 끊김 상태에서 다시 연결 시도 간격 측정 시 첫 시도가 1초 뒤, 다음 시도가 5초 뒤에 시작된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 통신 끊김 상태'],
  held: '보류 — 이유 없는 통신 끊김을 만들 길 없음(디바이스 와이파이 · 네트워크를 끊을 길이 없다)',
  params: null,
  expected: null,
});

const 연결중문구 = defineCase({
  tcId: 'BRMO-FN-LOGIN-038',
  name: '로비 화면 다시 연결 시도 중 [연결 끊김] 창 진입 시 [연결 끊김] 창에 "다시 연결하는 중…" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 통신 끊김 상태'],
  held: '보류 — 이유 없는 통신 끊김을 만들 길 없음(디바이스 와이파이 · 네트워크를 끊을 길이 없다)',
  params: null,
  expected: null,
});

const 안닫힘 = defineCase({
  tcId: 'BRMO-FN-LOGIN-039',
  name: '로비 화면 다시 연결 시도 중 [연결 끊김] 창 [확인] 버튼 선택 시 [연결 끊김] 창이 닫히지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 다시 연결 시도 중'],
  held: '보류 — 이유 없는 통신 끊김을 만들 길 없음(디바이스 와이파이 · 네트워크를 끊을 길이 없다)',
  params: null,
  expected: null,
});

const 일초노출 = defineCase({
  tcId: 'BRMO-FN-LOGIN-040',
  name: '로비 화면 다시 연결 둘째 시도 중 다시 연결 안내 노출 시간 측정 시 1초 시점에 다시 연결 안내가 노출되어 있다',
  platforms: ['android'],
  precondition: ['로비 화면 · 다시 연결 둘째 시도 중'],
  techniques: ['경계값 분석'],
  held: '보류 — 이유 없는 통신 끊김을 만들 길 없음(디바이스 와이파이 · 네트워크를 끊을 길이 없다)',
  params: null,
  expected: null,
});

const 이초노출 = defineCase({
  tcId: 'BRMO-FN-LOGIN-041',
  name: '로비 화면 다시 연결 둘째 시도 중 둘째 시도 다시 연결 안내 2초 노출 측정 시 다시 연결 안내가 2초 이상 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 다시 연결 둘째 시도 중'],
  techniques: ['경계값 분석'],
  held: '보류 — 이유 없는 통신 끊김을 만들 길 없음(디바이스 와이파이 · 네트워크를 끊을 길이 없다)',
  params: null,
  expected: null,
});

const 끝문구 = defineCase({
  tcId: 'BRMO-FN-LOGIN-042',
  name: '로비 화면 다시 연결 시도 2번 실패 상태에서 다시 연결 끝 대기 시 [연결 끊김] 창에 "서버와 연결이 끊어졌습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 다시 연결 시도 2번 실패 상태'],
  held: '보류 — 이유 없는 통신 끊김을 만들 길 없음(디바이스 와이파이 · 네트워크를 끊을 길이 없다)',
  params: null,
  expected: null,
});

const 로그인으로 = defineCase({
  tcId: 'BRMO-FN-LOGIN-043',
  name: '로비 화면 다시 연결 실패 뒤 [연결 끊김] 창 [확인] 선택 시 로그인 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['로비 화면 · 다시 연결 시도 2번 실패 상태'],
  held: '보류 — 이유 없는 통신 끊김을 만들 길 없음(디바이스 와이파이 · 네트워크를 끊을 길이 없다)',
  params: null,
  expected: null,
});

const 끊김문구 = defineCase({
  tcId: 'BRMO-FN-LOGIN-033',
  name: '로비 화면 통신 끊김 상태에서 연결 끊김 안내 대기 시 [연결 끊김] 창에 "서버와 연결이 끊어졌습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 통신 끊김 상태'],
  held: '보류 — 이유 없는 통신 끊김을 만들 길 없음(디바이스 와이파이 · 네트워크를 끊을 길이 없다)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-010',
  name: '통신이 끊긴 뒤 다시 연결을 시도하는 안내를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [둘째까지, 셋째없음, 시도간격, 연결중문구, 안닫힘, 일초노출, 이초노출, 끝문구, 로그인으로, 끊김문구],
});

test(procedure, async ({ game, driver, admin }) => {
  const 안내창 = new 안내창부품(game);
  const 글뜰때까지 = (글: string, 한도ms: number): Promise<boolean> =>
    game.waitFor(본문주소, { text: 글, timeoutMs: 한도ms }).then(
      () => true,
      () => false,
    );
  const 로비에서기 = async (): Promise<void> => {
    await 안내창닫기(game);
    await 역할로그인(game, '일반 회원');
    await 로비로(game, admin);
  };

  await test.cleanup('떠 있는 접속 안내 창 닫기 — 끊은 통신은 구간이 끝나면 다시 켜진다', async () => {
    await 안내창닫기(game);
  });

  await test.step('일반 회원 로그인 후 로비 진입', async () => {
    await 로비에서기();
  });

  await test.case(둘째까지, async () => {
    await test.step('다시 연결 시도 대기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 걸린ms = await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        const 시작 = Date.now();
        await 글뜰때까지('서버와 연결이 끊어졌습니다', 30_000);
        return Date.now() - 시작;
      });
      await verify('다시 연결을 2번째까지 시도한다', 걸린ms >= 6_000, true);
    });
  });

  await test.case(셋째없음, async () => {
    await test.step('다시 연결 3번째 시도 대기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 셋째 = await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 글뜰때까지('서버와 연결이 끊어졌습니다', 30_000);
        return 글뜰때까지('다시 연결하는 중', 10_000);
      });
      await verify('3번째 다시 연결은 시도하지 않는다', 셋째, false);
    });
  });

  await test.case(시도간격, async () => {
    await test.step('다시 연결 시도 간격 측정', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const [첫ms, 끝ms] = await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        const 시작 = Date.now();
        await 글뜰때까지('다시 연결하는 중', 10_000);
        const 첫 = Date.now() - 시작;
        await 글뜰때까지('서버와 연결이 끊어졌습니다', 30_000);
        return [첫, Date.now() - 시작] as const;
      });
      const 첫시도 = await verify('첫 시도가 1초 뒤에 시작된다', Math.abs(첫ms - 1_000) <= 200, true);
      const 다음시도 = await verify('다음 시도가 첫 시도 5초 뒤에 시작된다', 끝ms - 첫ms >= 4_000, true);
      await verify('첫 시도가 1초 뒤, 다음 시도가 5초 뒤에 시작된다', 첫시도 && 다음시도, true);
    });
  });

  await test.case(연결중문구, async () => {
    await test.step('다시 연결 시도 중 [연결 끊김] 창 진입', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 떴다 = await 폰상태에서(driver, { 네트워크: '끊김' }, () => 글뜰때까지('다시 연결하는 중…', 10_000));
      await verify('[연결 끊김] 창에 "다시 연결하는 중…" 문구가 노출된다', 떴다, true);
    });
  });

  await test.case(안닫힘, async () => {
    await test.step('[연결 끊김] 창 [확인] 버튼 선택', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 남음 = await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 글뜰때까지('다시 연결하는 중', 10_000);
        await 안내창.확인누르기();
        return 안내창.떴나();
      });
      await verify('[연결 끊김] 창이 닫히지 않는다', 남음, true);
    });
  });

  await test.case(일초노출, async () => {
    await test.step('다시 연결 안내 노출 시간 측정', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 노출ms = await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 글뜰때까지('다시 연결하는 중', 10_000);
        const 시작 = Date.now();
        await game.waitFor(본문주소, {
          text: '서버와 연결이 끊어졌습니다',
          timeoutMs: 30_000,
        });
        return Date.now() - 시작;
      });
      await verify('1초 시점에 다시 연결 안내가 노출되어 있다', 노출ms >= 1_000, true);
    });
  });

  await test.case(이초노출, async () => {
    await test.step('둘째 시도 다시 연결 안내 2초 노출 측정', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 노출ms = await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 글뜰때까지('다시 연결하는 중', 10_000);
        const 시작 = Date.now();
        await game.waitFor(본문주소, {
          text: '서버와 연결이 끊어졌습니다',
          timeoutMs: 30_000,
        });
        return Date.now() - 시작;
      });
      await verify('다시 연결 안내가 2초 이상 노출된다', 노출ms >= 2_000, true);
    });
  });

  await test.case(끝문구, async () => {
    await test.step('다시 연결 끝 대기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 떴다 = await 폰상태에서(driver, { 네트워크: '끊김' }, () => 글뜰때까지('서버와 연결이 끊어졌습니다', 30_000));
      await verify('[연결 끊김] 창에 "서버와 연결이 끊어졌습니다" 문구가 노출된다', 떴다, true);
    });
  });

  await test.case(로그인으로, async () => {
    await test.step('다시 연결 실패 뒤 [연결 끊김] 창 [확인] 선택', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await 폰상태에서(driver, { 네트워크: '끊김' }, () => 글뜰때까지('서버와 연결이 끊어졌습니다', 30_000));
      await 안내창.확인();
      const 간곳 = await 로그인화면.기다리기(game, 40_000).then(
        () => true,
        () => false,
      );
      await verify('로그인 화면으로 이동한다', 간곳, true);
    });
  });

  await test.case(끊김문구, async () => {
    await test.step('연결 끊김 안내 대기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 떴다 = await 폰상태에서(driver, { 네트워크: '끊김' }, () => 글뜰때까지('서버와 연결이 끊어졌습니다', 30_000));
      await verify('[연결 끊김] 창에 "서버와 연결이 끊어졌습니다" 문구가 노출된다', 떴다, true);
    });
  });
});
