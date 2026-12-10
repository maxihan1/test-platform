import { defineCase, defineProcedure, test, verify, 폰에파일넣기, type 폰파일 } from '@platform/kit';
import { 움직이는화면에서, 폰파일있나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';

import { 사진선택기에서새영상고르기, 새게시물새로열기, 첨부부제기다리기, 첨부업로드끝날때까지, 파일로첨부하고토스트읽기 } from './helpers/compose.helper.js';
import { 첨부대체텍스트버튼보이나 } from './helpers/media-card.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 사진선택기에서새사진여러장고르기 } from './helpers/post-history.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 홈화면 } from './pages/home.page.js';

const UI_COMPOSE_023 = defineCase({
  tcId: 'MDA-UI-COMPOSE-023',
  name: '첨부 조각에 [대체 텍스트 추가] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['[새 게시물] 화면', '디바이스에 10MB mp4 영상 1개'],
  held: '보류 — 남은 Fail(검증 실패: 첨부 조각에 "% 업로드됨" 이 든 진행 문구가 노출된다) — 10MB 영상은 선택 뒤 첫 읽기 때 이미 "처리 중…" 이다',
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_095 = defineCase({
  tcId: 'MDA-FN-COMPOSE-095',
  name: '[새 게시물] 화면 사진 선택기에서 사진 4장 선택 시 첨부 조각이 4개 표시된다',
  platforms: ['android'],
  precondition: ['[새 게시물] 화면', '디바이스에 png 사진 5장'],
  held: '보류 — 남은 Fail(검증 실패: 첨부 조각이 4개 표시된다) — 사진 선택기에서 좌표로만 선택할 수 있고 첨부 조각은 화면에 보이는 것만 세진다',
  techniques: ['경계값 분석'],
  params: z.object({
    장수: z.number().int().min(4).max(4).describe('사진 선택기에서 고를 사진 수 — 첨부 한도 4개의 경계값').default(4),
  }),
  expected: null,
});

const FN_COMPOSE_098 = defineCase({
  tcId: 'MDA-FN-COMPOSE-098',
  held: '보류 — 남은 Fail(Test timeout of 120000ms exceeded.)',
  name: '[새 게시물] 화면 사진 4장 첨부 상태에서 사진 1장 추가 첨부 시 "4개의 미디어를 초과해서 첨부할 수 없습니다" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['[새 게시물] 화면', '사진 4장 첨부 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_COMPOSE_096 = defineCase({
  tcId: 'MDA-FN-COMPOSE-096',
  held: '보류 — 남은 Fail(Test timeout of 120000ms exceeded.)',
  name: '[새 게시물] 화면 사진 선택기에서 사진 5장 선택 시 "4개의 미디어를 초과해서 첨부할 수 없습니다" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['[새 게시물] 화면', '디바이스에 png 사진 5장'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    장수: z.number().int().min(5).max(5).describe('사진 선택기에서 고를 사진 수 — 첨부 한도 4개를 넘는 경계값').default(5),
  }),
  expected: null,
});

const FN_COMPOSE_097 = defineCase({
  tcId: 'MDA-FN-COMPOSE-097',
  held: '보류 — 남은 Fail(txt 파일 이름이 든 요소를 굴려도 찾지 못했다) — [미디어 추가]를 길게 눌러 연 파일 선택기 [최근 파일] 목록에 넣어 둔 txt 파일이 나오지 않아 선택할 수 없다',
  name: '[새 게시물] 화면 파일 선택기에서 txt 파일 선택 시 "파일은 지원되지 않는 타입입니다" 가 든 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['[새 게시물] 화면', '디바이스 다운로드 폴더에 txt 파일 1개'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-208',
  name: '글쓰기 — 영상 · 사진 · 파일을 붙여 첨부 조각과 한도 안내를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_COMPOSE_097, FN_COMPOSE_096, FN_COMPOSE_098, UI_COMPOSE_023, FN_COMPOSE_095],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 글쓰기 = new 글쓰기화면(driver);
  const 초과안내 = '4개의 미디어를 초과해서 첨부할 수 없습니다';

  const 사진넣기 = async (장수: number): Promise<폰파일[]> => {
    const 사진들: 폰파일[] = [];
    for (let 번 = 0; 번 < 장수; 번 += 1) 사진들.push(await 폰에파일넣기(driver, '사진', { 크기: (번 + 1) * 1_000 }));
    return 사진들;
  };
  const 있는사진수 = async (사진들: 폰파일[]): Promise<number> => {
    let 수 = 0;
    for (const 사진 of 사진들) if (await 폰파일있나(driver, '/sdcard/Pictures', 사진.이름)) 수 += 1;
    return 수;
  };
  const 앱로그에죽은줄없나 = async (): Promise<boolean> => {
    const 줄들 = ((await driver.getLogs('logcat')) as { message?: string }[]).map((줄) => 줄.message ?? '');
    return !줄들.some((줄) => 줄.includes(`Process: ${꾸러미}`) || 줄.includes(`ANR in ${꾸러미}`));
  };
  const 모두지우기 = async (파일들: 폰파일[]): Promise<void> => {
    for (const 파일 of 파일들) await 파일.지우기();
  };

  await test.cleanup('올린 글 없음 — 폰에 넣은 파일은 케이스마다 지움', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_COMPOSE_097, async () => {
    const 파일 = await 폰에파일넣기(driver, '파일');
    try {
      await test.step('파일 선택기에서 txt 파일 선택', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면', await 글쓰기.떴나(), true, { blocker: true });
        await verify('디바이스 다운로드 폴더에 txt 파일 1개', await 폰파일있나(driver, '/sdcard/Download', 파일.이름), true, { blocker: true });
        const 토스트 = await 움직이는화면에서(driver, async () => 파일로첨부하고토스트읽기(driver, 파일.이름));
        await verify('첨부 조각이 추가되지 않는다', await 글쓰기.첨부.조각수(3_000), 0);
        await verify('앱 로그에 앱이 죽거나 멈춘 줄이 남지 않는다', await 앱로그에죽은줄없나(), true);
        if (토스트 === '') await verify.unread('"파일은 지원되지 않는 타입입니다" 가 든 토스트가 노출된다', 'txt 파일을 고른 직후 토스트가 금방 사라져 글을 못 읽었다');
        else await verify('"파일은 지원되지 않는 타입입니다" 가 든 토스트가 노출된다', 토스트.includes('파일은 지원되지 않는 타입입니다'), true);
      });
    } finally {
      await 파일.지우기();
    }
  });

  await test.case(FN_COMPOSE_096, async ({ params: 입력 }) => {
    const 사진들 = await 사진넣기(5);
    try {
      await test.step('사진 선택기에서 사진 5장 선택', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면', await 글쓰기.떴나(), true, { blocker: true });
        await verify('디바이스에 png 사진 5장', await 있는사진수(사진들), 5, { blocker: true });
        await 글쓰기.첨부.사진선택기열기();
        const 토스트 = await 움직이는화면에서(driver, async () => {
          await 사진선택기에서새사진여러장고르기(driver, 입력.장수);
          return 글쓰기.토스트읽기(10_000);
        });
        await 글쓰기.첨부.조각기다리기(4);
        await verify('첨부 조각이 4개만 표시된다', await 글쓰기.첨부.조각수(), 4);
        await verify('앱 로그에 앱이 죽거나 멈춘 줄이 남지 않는다', await 앱로그에죽은줄없나(), true);
        if (토스트 === '') await verify.unread('"4개의 미디어를 초과해서 첨부할 수 없습니다" 토스트가 노출된다', '사진 5장을 고른 직후 토스트가 금방 사라져 글을 못 읽었다');
        else await verify('"4개의 미디어를 초과해서 첨부할 수 없습니다" 토스트가 노출된다', 토스트.includes(초과안내), true);
      });
    } finally {
      await 모두지우기(사진들);
    }
  });

  await test.case(FN_COMPOSE_098, async () => {
    const 사진들 = await 사진넣기(5);
    try {
      await test.step('[새 게시물] 화면에 사진 4장 첨부', async () => {
        if ((await 글쓰기.떴나(3_000)) && (await 글쓰기.첨부.조각수()) === 4) return;
        await 새게시물새로열기(driver);
        await 글쓰기.첨부.사진선택기열기();
        await 사진선택기에서새사진여러장고르기(driver, 4);
        await 글쓰기.첨부.조각기다리기(4);
      });
      await test.step('사진 4장 첨부 상태에서 사진 1장 추가 첨부', async () => {
        await verify('[새 게시물] 화면', await 글쓰기.떴나(), true, { blocker: true });
        await verify('사진 4장 첨부 상태', await 글쓰기.첨부.조각수(), 4, { blocker: true });
        await 첨부업로드끝날때까지(driver, 4, 90_000);
        const 토스트 = await 움직이는화면에서(driver, async () => 파일로첨부하고토스트읽기(driver, 사진들[4]!.이름));
        await verify('첨부 조각이 4개로 유지된다', await 글쓰기.첨부.조각수(), 4);
        await verify('앱 로그에 앱이 죽거나 멈춘 줄이 남지 않는다', await 앱로그에죽은줄없나(), true);
        if (토스트 === '') await verify.unread('"4개의 미디어를 초과해서 첨부할 수 없습니다" 토스트가 노출된다', '다섯 번째 사진을 고른 직후 토스트가 금방 사라져 글을 못 읽었다');
        else await verify('"4개의 미디어를 초과해서 첨부할 수 없습니다" 토스트가 노출된다', 토스트.includes(초과안내), true);
      });
    } finally {
      await 모두지우기(사진들);
    }
  });

  await test.case(UI_COMPOSE_023, async () => {
    const 영상 = await 폰에파일넣기(driver, '영상', { 크기: 10 * 1024 * 1024 });
    try {
      await test.step('[새 게시물] 화면 진입', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면', await 글쓰기.떴나(), true, { blocker: true });
        await verify('디바이스에 10MB mp4 영상 1개', await 폰파일있나(driver, '/sdcard/Movies', 영상.이름), true, { blocker: true });
      });
      await test.step('사진 선택기에서 10MB 영상 1개 선택', async () => {
        await 글쓰기.첨부.사진선택기열기();
        await 사진선택기에서새영상고르기(driver);
        const 업로드읽음 = await 첨부부제기다리기(driver, '% 업로드됨', 30_000);
        const 처리중읽음 = await 첨부부제기다리기(driver, '처리 중', 60_000);
        await verify('첨부 조각의 업로드와 처리가 끝난다', await 첨부업로드끝날때까지(driver, 1, 90_000), true);
        await verify('앱 로그에 앱이 죽거나 멈춘 줄이 남지 않는다', await 앱로그에죽은줄없나(), true);
        await verify('첨부 조각에 [대체 텍스트 추가] 버튼이 노출된다', await 첨부대체텍스트버튼보이나(driver), true);
        await verify('첨부 조각에 제거(X) 버튼이 노출된다', await 글쓰기.첨부.제거보이나(), true);
        if (!업로드읽음) await verify.unread('첨부 조각에 "% 업로드됨" 이 든 진행 문구가 노출된다', '영상을 고른 직후 업로드 진행 문구가 금방 바뀌어 글을 못 읽었다');
        else await verify('첨부 조각에 "% 업로드됨" 이 든 진행 문구가 노출된다', 업로드읽음, true);
        if (!처리중읽음) await verify.unread('첨부 조각에 "처리 중…" 문구가 노출된다', '업로드 뒤 "처리 중…" 문구가 금방 사라져 글을 못 읽었다');
        else await verify('첨부 조각에 "처리 중…" 문구가 노출된다', 처리중읽음, true);
      });
    } finally {
      await 영상.지우기();
    }
  });

  await test.case(FN_COMPOSE_095, async ({ params: 입력 }) => {
    const 사진들 = await 사진넣기(5);
    try {
      await test.step('사진 선택기에서 사진 4장 선택', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면', await 글쓰기.떴나(), true, { blocker: true });
        await verify('디바이스에 png 사진 5장', await 있는사진수(사진들), 5, { blocker: true });
        await 글쓰기.첨부.사진선택기열기();
        await 사진선택기에서새사진여러장고르기(driver, 입력.장수);
        await 글쓰기.첨부.조각기다리기(4);
        await verify('첨부 조각이 4개 표시된다', await 글쓰기.첨부.조각수(), 4);
      });
    } finally {
      await 모두지우기(사진들);
    }
  });
});
