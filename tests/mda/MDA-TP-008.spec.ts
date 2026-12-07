import { defineCase, defineProcedure, test, verify, 폰에파일넣기 } from '@platform/kit';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 새게시물새로열기, 사진선택기에서새사진고르기, 업로드오류안내떴나 } from './helpers/compose.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';

const FN_COMPOSE_092 = defineCase({
  tcId: 'MDA-FN-COMPOSE-092',
  name: '[새 게시물] 화면 사진 선택기에서 16777217바이트 사진 선택 시 업로드 오류 안내가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 16777217바이트 png 사진 1장'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_COMPOSE_093 = defineCase({
  tcId: 'MDA-FN-COMPOSE-093',
  name: '[새 게시물] 화면 사진 선택기에서 20MB 사진 선택 시 업로드 오류 안내가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 20MB png 사진 1장'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_028 = defineCase({
  tcId: 'MDA-FN-COMPOSE-028',
  name: '[새 게시물] 화면 파일 선택기에서 jpeg 사진 선택 시 첨부 조각이 1개 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 jpeg 사진 1장', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 gif 사진 1장', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 heic 사진 1장', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 heif 사진 1장', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 webp 사진 1장', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 avif 사진 1장'],
  held: '보류 — kit 이 디바이스에 넣는 사진은 png 하나라 jpeg · gif · heic · heif · webp · avif 파일이 없다 (해 본 것: 20261205104235660-첨부파일형식.json · 파일 선택기 열기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_030 = defineCase({
  tcId: 'MDA-FN-COMPOSE-030',
  name: '[새 게시물] 화면 파일 선택기에서 webm 영상 선택 시 webm 영상 quicktime(mov) 영상 ogg 영상 asf 영상 첨부 조각이 1개 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 webm 영상 1개', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 quicktime(mov) 영상 1개', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 ogg 영상 1개', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 asf 영상 1개'],
  held: '보류 — kit 이 디바이스에 넣는 영상은 mp4 하나라 webm · quicktime · ogg · asf 파일이 없다 (해 본 것: 20261205104235660-첨부파일형식.json · 파일 선택기 열기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_031 = defineCase({
  tcId: 'MDA-FN-COMPOSE-031',
  name: '[새 게시물] 화면 파일 선택기에서 wav 오디오 선택 시 wav 오디오 ogg 오디오 mpeg 오디오 mp3 오디오 webm 오디오 flac 오디오 aac 오디오 m4a 오디오 mp4 오디오 3gpp 오디오 첨부 조각이 1개 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 wav 오디오 1개', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 ogg 오디오 1개', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 mpeg 오디오 1개', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 mp3 오디오 1개', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 webm 오디오 1개', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 flac 오디오 1개', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 aac 오디오 1개', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 m4a 오디오 1개', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 mp4 오디오 1개', '일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 3gpp 오디오 1개'],
  held: '보류 — kit 이 디바이스에 넣는 파일에 오디오 형식이 없다 (해 본 것: 20261205104235660-첨부파일형식.json · 파일 선택기 열기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_034 = defineCase({
  tcId: 'MDA-FN-COMPOSE-034',
  name: '[새 게시물] 화면 사진 선택기에서 8000x6000 화소 사진 선택 시 크기 오류 없이 첨부 조각이 1개 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 8000x6000 화소 사진 1장'],
  held: '보류 — kit 이 디바이스에 넣는 사진은 64x64 화소라 33177600 화소를 넘는 사진이 없다 (해 본 것: 20261205104235660-첨부파일형식.json · 파일 선택기 열기 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-008',
  name: '글쓰기 — 형식과 크기가 다른 파일을 붙여 첨부 규칙을 본다 후반',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_COMPOSE_092, FN_COMPOSE_093, FN_COMPOSE_028, FN_COMPOSE_030, FN_COMPOSE_031, FN_COMPOSE_034],
});

test(procedure, async ({ driver }) => {
  const 글쓰기 = new 글쓰기화면(driver);

  await test.cleanup('올린 글 없음 — 치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_COMPOSE_092, async () => {
    await test.step('사진 선택기에서 16777217바이트 사진 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      const 사진 = await 폰에파일넣기(driver, '사진', { 크기: 16_777_217 });
      try {
        await 글쓰기.첨부.사진선택기열기();
        await 사진선택기에서새사진고르기(driver);
        await verify('업로드 오류 안내가 표시된다', await 업로드오류안내떴나(driver), true);
      } finally {
        await 사진.지우기();
      }
    });
  });

  await test.case(FN_COMPOSE_093, async () => {
    await test.step('사진 선택기에서 20MB 사진 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      const 사진 = await 폰에파일넣기(driver, '사진', { 크기: 20 * 1024 * 1024 });
      try {
        await 글쓰기.첨부.사진선택기열기();
        await 사진선택기에서새사진고르기(driver);
        await verify('업로드 오류 안내가 표시된다', await 업로드오류안내떴나(driver), true);
      } finally {
        await 사진.지우기();
      }
    });
  });

  await test.case(FN_COMPOSE_028, async () => {
    await test.step('파일 선택기에서 jpeg 사진 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await verify('jpeg 사진 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 gif 사진 선택', async () => {
      await verify('gif 사진 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 heic 사진 선택', async () => {
      await verify('heic 사진 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 heif 사진 선택', async () => {
      await verify('heif 사진 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 webp 사진 선택', async () => {
      await verify('webp 사진 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 avif 사진 선택', async () => {
      await verify('avif 사진 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
  });

  await test.case(FN_COMPOSE_030, async () => {
    await test.step('파일 선택기에서 webm 영상 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await verify('webm 영상 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 quicktime(mov) 영상 선택', async () => {
      await verify('quicktime(mov) 영상 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 ogg 영상 선택', async () => {
      await verify('ogg 영상 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 asf 영상 선택', async () => {
      await verify('asf 영상 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
  });

  await test.case(FN_COMPOSE_031, async () => {
    await test.step('파일 선택기에서 wav 오디오 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await verify('wav 오디오 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 ogg 오디오 선택', async () => {
      await verify('ogg 오디오 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 mpeg 오디오 선택', async () => {
      await verify('mpeg 오디오 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 mp3 오디오 선택', async () => {
      await verify('mp3 오디오 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 webm 오디오 선택', async () => {
      await verify('webm 오디오 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 flac 오디오 선택', async () => {
      await verify('flac 오디오 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 aac 오디오 선택', async () => {
      await verify('aac 오디오 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 m4a 오디오 선택', async () => {
      await verify('m4a 오디오 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 mp4 오디오 선택', async () => {
      await verify('mp4 오디오 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
    await test.step('파일 선택기에서 3gpp 오디오 선택', async () => {
      await verify('3gpp 오디오 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
  });

  await test.case(FN_COMPOSE_034, async () => {
    await test.step('사진 선택기에서 8000x6000 화소 사진 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await verify('크기 오류 없이 첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
    });
  });
});
