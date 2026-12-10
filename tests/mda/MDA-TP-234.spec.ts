import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지, 움직이는화면에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미, 안드로이드버전 } from './helpers/app.helper.js';
import { 글주소로상세열기 } from './helpers/compose.helper.js';
import { 글첫미디어파일이름, 다운로드파일수, 상세첫미디어로뷰어열기 } from './helpers/media-card.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 미디어글주소, 사진글주소 } from './helpers/profile.helper.js';
import { 권한창떴나 } from './helpers/push.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 미디어뷰어화면 } from './pages/media-viewer.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const UI_MEDIA_011 = defineCase({
  tcId: 'MDA-UI-MEDIA-011',
  name: '상단에 [뒤로] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['시드 hana_photo 사진 3장 글 상세 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_MEDIA_012 = defineCase({
  tcId: 'MDA-UI-MEDIA-012',
  name: '[일시정지] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['시드 hana_photo 영상 글 상세 화면', '시드 hana_photo 영상 [미디어 뷰어] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_MEDIA_010 = defineCase({
  tcId: 'MDA-FN-MEDIA-010',
  name: '[미디어 뷰어] 화면 저장소 권한 없이 사진 [다운로드] 버튼 선택 시 저장소 권한 요청 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['Android 10 이상 디바이스', '시드 hana_photo 사진 [미디어 뷰어] 화면'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_MEDIA_011 = defineCase({
  tcId: 'MDA-FN-MEDIA-011',
  name: '[미디어 뷰어] 화면 사진 [다운로드] 버튼 선택 시 "이미지 저장됨" 스낵바가 노출된다',
  platforms: ['android'],
  precondition: ['시드 hana_photo 사진 [미디어 뷰어] 화면'],
  held: '보류 — 저장 스낵바가 별도 창에 그려져 화면 구조 · 토스트 읽기로 못 읽고, 저장 결과를 볼 서버 값이 없다',
  params: z.object({}),
  expected: null,
});

const UI_MEDIA_013 = defineCase({
  tcId: 'MDA-UI-MEDIA-013',
  name: '"다운로드 중…" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['시드 hana_photo 영상 [미디어 뷰어] 화면'],
  held: '보류 — "다운로드 중…" 문구가 별도 창에 그려져 화면 구조 · 토스트 읽기로 못 읽는다',
  params: z.object({}),
  expected: null,
});

const FN_MEDIA_012 = defineCase({
  tcId: 'MDA-FN-MEDIA-012',
  name: '[미디어 뷰어] 화면 영상 다운로드 완료 대기 시 "비디오 저장됨" 스낵바가 노출된다',
  platforms: ['android'],
  precondition: ['시드 hana_photo 영상 [미디어 뷰어] 화면', '영상 다운로드 진행 중'],
  held: '보류 — 저장 스낵바가 별도 창에 그려져 화면 구조 · 토스트 읽기로 못 읽고, 저장 결과를 볼 서버 값이 없다',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-234',
  name: '미디어 뷰어 — 사진 · 영상 뷰어 버튼을 보고 내려받는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_MEDIA_011, UI_MEDIA_012, FN_MEDIA_010, FN_MEDIA_011, UI_MEDIA_013, FN_MEDIA_012],
});

test(procedure, async ({ driver, params }) => {
  const 앱로그에죽은줄없나 = async (): Promise<boolean> => {
    const 줄들 = ((await driver.getLogs('logcat')) as { message?: string }[]).map((줄) => 줄.message ?? '');
    return !줄들.some((줄) => 줄.includes(`Process: ${꾸러미}`) || 줄.includes(`ANR in ${꾸러미}`));
  };
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 상세 = new 글상세화면(driver);
  const 뷰어 = new 미디어뷰어화면(driver);

  const 사진상세열기 = async (): Promise<boolean> => {
    await 글주소로상세열기(driver, await 사진글주소(회원, 'hana_photo', 3));
    return 상세.떴나();
  };
  const 영상상세열기 = async (): Promise<boolean> => {
    await 글주소로상세열기(driver, await 미디어글주소(회원, 'hana_photo', '영상'));
    return 상세.떴나();
  };
  const 사진뷰어열기 = async (): Promise<boolean> => {
    if (!(await 사진상세열기())) return false;
    await 상세첫미디어로뷰어열기(driver);
    return 뷰어.떴나();
  };
  const 영상뷰어열기 = async (): Promise<boolean> => {
    if (!(await 영상상세열기())) return false;
    await 상세첫미디어로뷰어열기(driver);
    return 뷰어.떴나();
  };

  await test.cleanup('치울 것 없음 — 시드 글을 보기만 한다(내려받은 파일은 폰 사진첩에 남는다)', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_MEDIA_011, async () => {
    await test.step('시드 hana_photo 사진 3장 글 상세 진입', async () => {
      await verify('시드 hana_photo 사진 3장 글 상세 화면', await 사진상세열기(), true, { blocker: true });
    });
    await test.step('[미디어 뷰어] 화면 진입', async () => {
      await 상세첫미디어로뷰어열기(driver);
      await verify('[미디어 뷰어] 화면이 표시된다', await 뷰어.떴나(), true, { blocker: true });
      await verify('상단에 [뒤로] 버튼이 노출된다', await 뷰어.뒤로보이나(), true);
      await verify('상단에 [다운로드] 버튼이 노출된다', await 뷰어.다운로드보이나(), true);
      await verify('하단에 대체 텍스트 버튼이 노출된다', await 뷰어.대체텍스트보이나(), true);
      await verify('하단에 [답장] 버튼이 노출된다', await 뷰어.하단버튼보이나('답장'), true);
      await verify('하단에 [부스트] 버튼이 노출된다', await 뷰어.하단버튼보이나('부스트'), true);
      await verify('하단에 [좋아요] 버튼이 노출된다', await 뷰어.하단버튼보이나('좋아요'), true);
      await verify('하단에 [북마크] 버튼이 노출된다', await 뷰어.하단버튼보이나('북마크'), true);
      await verify('하단에 [공유] 버튼이 노출된다', await 뷰어.하단버튼보이나('공유'), true);
    });
  });

  await test.case(UI_MEDIA_012, async () => {
    await test.step('시드 hana_photo 영상 글 상세 진입', async () => {
      await verify('시드 hana_photo 영상 글 상세 화면', await 영상상세열기(), true, { blocker: true });
    });
    await test.step('영상 [미디어 뷰어] 화면 진입', async () => {
      const 일시정지 = await 움직이는화면에서(
        driver,
        async () => {
          await 상세첫미디어로뷰어열기(driver);
          return 뷰어.재생중일시정지보이나();
        },
        0,
      );
      await verify('시드 hana_photo 영상 [미디어 뷰어] 화면', await 뷰어.떴나(), true, { blocker: true });
      await verify('[일시정지] 버튼이 노출된다', 일시정지, true);
      const 막대 = await 뷰어.진행막대보이나();
      const 조작줄 = 막대 || (await 뷰어.재생보이나(15_000));
      const 끝난뒤막대 = !막대 && 조작줄 && (await 뷰어.진행막대보이나());
      await verify('앱 로그에 앱이 죽거나 멈춘 줄이 남지 않는다', await 앱로그에죽은줄없나(), true);
      if (!조작줄) await verify.unread('영상 진행 막대가 노출된다', '재생 중 조작 줄이 금방 숨고 재생이 끝난 뒤에도 조작 줄이 안 떠 진행 막대를 못 읽었다');
      await verify('영상 진행 막대가 노출된다', 막대 || 끝난뒤막대, true);
    });
    await test.step('[일시정지] 버튼 선택', async () => {
      await 뷰어.재생중일시정지누르기();
      await verify('[재생] 버튼이 노출된다', await 뷰어.재생보이나(10_000), true);
    });
  });

  await test.case(FN_MEDIA_010, async () => {
    await test.step('Android 10 이상 디바이스에서 hana_photo 사진 [미디어 뷰어] 화면 진입', async () => {
      await verify('Android 10 이상 디바이스', (await 안드로이드버전(driver)) >= 10, true, { blocker: true });
      await verify('시드 hana_photo 사진 [미디어 뷰어] 화면', await 사진뷰어열기(), true, { blocker: true });
    });
    await test.step('저장소 권한 없이 사진 [다운로드] 버튼 선택', async () => {
      await 뷰어.다운로드누르기();
      await verify('저장소 권한 요청 창이 노출되지 않는다', await 권한창떴나(driver, 5_000), false);
    });
  });

  await test.case(FN_MEDIA_011, async () => {
    await test.step('시드 hana_photo 사진 [미디어 뷰어] 화면 진입', async () => {
      await verify('시드 hana_photo 사진 [미디어 뷰어] 화면', await 사진뷰어열기(), true, { blocker: true });
    });
    await test.step('사진 [다운로드] 버튼 선택', async () => {
      const 파일 = await 글첫미디어파일이름(회원, await 사진글주소(회원, 'hana_photo', 3));
      const 앞 = await 다운로드파일수(driver, 파일);
      const 스낵바 = await 뷰어.다운로드누르고안내떴나('이미지 저장됨', 15_000);
      const 보기 = 스낵바 ? await 뷰어.보기버튼보이나() : false;
      const 저장됨 = await 될때까지(driver, async () => (await 다운로드파일수(driver, 파일)) > 앞, 15_000);
      await verify('/sdcard/Download 에 서버가 준 hana_photo 사진 파일이 1개 늘어난다', 저장됨, true);
      if (!스낵바) await verify.unread('"이미지 저장됨" 스낵바가 노출된다', '"이미지 저장됨" 스낵바가 금방 사라져 못 읽었다');
      await verify('"이미지 저장됨" 스낵바가 노출된다', 스낵바, true);
      await verify('스낵바에 [보기] 버튼이 노출된다', 보기, true);
    });
  });

  await test.case(UI_MEDIA_013, async () => {
    await test.step('시드 hana_photo 영상 [미디어 뷰어] 화면 진입', async () => {
      await verify('시드 hana_photo 영상 [미디어 뷰어] 화면', await 영상뷰어열기(), true, { blocker: true });
    });
    await test.step('영상 [다운로드] 버튼 선택', async () => {
      const 파일 = await 글첫미디어파일이름(회원, await 미디어글주소(회원, 'hana_photo', '영상'));
      const 앞 = await 다운로드파일수(driver, 파일);
      const 문구 = await 뷰어.다운로드누르고안내떴나('다운로드 중', 10_000);
      const 받음 = await 될때까지(driver, async () => (await 다운로드파일수(driver, 파일)) > 앞, 60_000);
      await verify('/sdcard/Download 에 서버가 준 hana_photo 영상 파일이 1개 늘어난다', 받음, true);
      if (!문구) await verify.unread('"다운로드 중…" 문구가 노출된다', '"다운로드 중…" 진행 문구가 금방 사라져 못 읽었다');
      await verify('"다운로드 중…" 문구가 노출된다', 문구, true);
    });
  });

  await test.case(FN_MEDIA_012, async () => {
    let 영상파일 = '';
    let 영상앞 = 0;
    await test.step('시드 hana_photo 영상 다운로드 시작', async () => {
      영상파일 = await 글첫미디어파일이름(회원, await 미디어글주소(회원, 'hana_photo', '영상'));
      if (!(await 뷰어.떴나(3_000))) await 영상뷰어열기();
      await verify('시드 hana_photo 영상 [미디어 뷰어] 화면', await 뷰어.떴나(), true, { blocker: true });
      영상앞 = await 다운로드파일수(driver, 영상파일);
      await 뷰어.다운로드누르기();
      await verify('영상 다운로드 진행 중', (await 다운로드파일수(driver, 영상파일)) === 영상앞, true, { blocker: true });
    });
    await test.step('영상 다운로드 완료 대기', async () => {
      const 스낵바 = await 뷰어.안내떴나('비디오 저장됨', 60_000);
      const 보기 = 스낵바 ? await 뷰어.보기버튼보이나() : false;
      const 서버파일 = await 글첫미디어파일이름(회원, await 미디어글주소(회원, 'hana_photo', '영상'));
      const 저장됨 = await 될때까지(driver, async () => (await 다운로드파일수(driver, 서버파일)) > 영상앞, 30_000);
      await verify('/sdcard/Download 에 서버가 준 hana_photo 영상 파일이 1개 늘어난다', 저장됨, true);
      if (!스낵바) await verify.unread('"비디오 저장됨" 스낵바가 노출된다', '"비디오 저장됨" 스낵바가 금방 사라져 못 읽었다');
      await verify('"비디오 저장됨" 스낵바가 노출된다', 스낵바, true);
      await verify('스낵바에 [보기] 버튼이 노출된다', 보기, true);
    });
  });
});
