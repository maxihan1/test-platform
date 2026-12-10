import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 움직이는화면에서, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 글주소로상세열기 } from './helpers/compose.helper.js';
import { 미디어캐시비우기, 상세첫미디어누르기, 상세첫미디어로뷰어열기, 안내글자떴나 } from './helpers/media-card.helper.js';
import { 꾸러미 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 미디어글주소, 사진글주소, 토스트있나 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈으로 } from './helpers/timeline.helper.js';
import { 마스토돈소개화면 } from './pages/about-mastodon.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 미디어뷰어화면 } from './pages/media-viewer.page.js';
import { 설정화면 } from './pages/settings.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const FN_MEDIA_013 = defineCase({
  tcId: 'MDA-FN-MEDIA-013',
  name: '[미디어 뷰어] 화면 네트워크 끊김 구간에서 사진 [다운로드] 버튼 선택 시 "파일 저장 오류" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['시드 hana_photo 사진 [미디어 뷰어] 화면'],
  held: '보류 — 네트워크를 끊고 [다운로드]를 눌러도 "파일 저장 오류" 가 화면 구조 · 토스트 읽기에 안 잡힌다(시스템 다운로드 관리자가 망을 기다린다)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_MEDIA_014 = defineCase({
  tcId: 'MDA-FN-MEDIA-014',
  held: '보류 — 디바이스 네트워크 끊기가 모바일 데이터를 못 끊어 미디어를 못 불러오는 상태를 만들 수 없다(해 본 것: 20261208164618951-망끊고-영상글상세-재생오류.json)',
  name: '[글 상세] 화면 네트워크 끊김 구간에서 영상 선택 시 "비디오 재생 오류 발생" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['시드 hana_photo 영상 글 상세 화면', '영상을 받은 적 없는 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_MEDIA_015 = defineCase({
  tcId: 'MDA-FN-MEDIA-015',
  held: '보류 — 디바이스 네트워크 끊기가 모바일 데이터를 못 끊어 미디어를 못 불러오는 상태를 만들 수 없다(해 본 것: 20261208164618951-망끊고-영상글상세-재생오류.json)',
  name: '[글 상세] 화면 네트워크 끊김 구간에서 사진 선택 시 "이미지를 불러올 수 없습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['시드 hana_photo 대체 텍스트 없는 사진 글 상세 화면', '사진을 받은 적 없는 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-235',
  name: '미디어 — 통신을 끊고 내려받기 · 영상 · 사진을 연다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_MEDIA_014, FN_MEDIA_015, FN_MEDIA_013],
});

test(procedure, async ({ driver, params }) => {
  const 앱로그에죽은줄없나 = async (): Promise<boolean> => {
    const 줄들 = ((await driver.getLogs('logcat')) as { message?: string }[]).map((줄) => 줄.message ?? '');
    return !줄들.some((줄) => 줄.includes(`Process: ${꾸러미}`) || 줄.includes(`ANR in ${꾸러미}`));
  };
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 상세 = new 글상세화면(driver);
  const 뷰어 = new 미디어뷰어화면(driver);

  const 상세열기 = async (주소: string): Promise<boolean> => {
    await 글주소로상세열기(driver, 주소);
    return 상세.떴나();
  };
  const 캐시비웠나 = async (): Promise<boolean> => {
    await 미디어캐시비우기(driver);
    const 설정 = new 설정화면(driver);
    await 설정.홈에서열기();
    await 설정.마스토돈소개열기();
    const 남음 = await new 마스토돈소개화면(driver).캐시지우기켜졌나();
    await 홈으로(driver);
    return !남음;
  };

  await test.cleanup('치울 것 없음 — 시드 글을 보기만 한다(미디어 캐시는 앱이 다시 채운다)', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_MEDIA_014, async () => {
    await test.step('미디어 캐시를 지우고 시드 hana_photo 영상 글 상세 진입', async () => {
      await verify('영상을 받은 적 없는 상태', await 캐시비웠나(), true, { blocker: true });
      await verify('시드 hana_photo 영상 글 상세 화면', await 상세열기(await 미디어글주소(회원, 'hana_photo', '영상')), true, { blocker: true });
    });
    await test.step('네트워크 끊김 구간에서 영상 선택', async () => {
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        const 떴나 = await 움직이는화면에서(driver, async () => {
          await 상세첫미디어누르기(driver);
          return 토스트있나(driver, '비디오 재생 오류 발생', 20_000);
        }, 0);
        const 재생안됨 = !(await 뷰어.일시정지보이나());
        await verify('통신이 끊긴 채 연 영상이 재생되지 않는다', 재생안됨, true);
        await verify('앱 로그에 앱이 죽거나 멈춘 줄이 남지 않는다', await 앱로그에죽은줄없나(), true);
        if (!떴나) await verify.unread('"비디오 재생 오류 발생" 토스트가 노출된다', '"비디오 재생 오류 발생" 토스트가 금방 사라져 못 읽었다');
        await verify('"비디오 재생 오류 발생" 토스트가 노출된다', 떴나, true);
      });
      await driver.back();
    });
  });

  await test.case(FN_MEDIA_015, async () => {
    await test.step('미디어 캐시를 지우고 시드 hana_photo 대체 텍스트 없는 사진 글 상세 진입', async () => {
      await verify('사진을 받은 적 없는 상태', await 캐시비웠나(), true, { blocker: true });
      await verify('시드 hana_photo 대체 텍스트 없는 사진 글 상세 화면', await 상세열기(await 미디어글주소(회원, 'hana_photo', '설명 없는 사진')), true, { blocker: true });
    });
    await test.step('네트워크 끊김 구간에서 사진 선택', async () => {
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        const 떴나 = await 움직이는화면에서(driver, async () => {
          await 상세첫미디어누르기(driver);
          return 안내글자떴나(driver, '이미지를 불러올 수 없습니다', 20_000);
        }, 0);
        await verify('"이미지를 불러올 수 없습니다" 문구가 노출된다', 떴나, true);
      });
      await driver.back();
    });
  });

  await test.case(FN_MEDIA_013, async () => {
    await test.step('시드 hana_photo 사진 [미디어 뷰어] 화면 진입', async () => {
      await verify('[글 상세] 화면에 hana_photo 사진 3장 글이 표시된다', await 상세열기(await 사진글주소(회원, 'hana_photo', 3)), true, { blocker: true });
      await 상세첫미디어로뷰어열기(driver);
      await verify('시드 hana_photo 사진 [미디어 뷰어] 화면', await 뷰어.떴나(), true, { blocker: true });
    });
    await test.step('네트워크 끊김 구간에서 사진 [다운로드] 버튼 선택', async () => {
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        const 떴나 = await 움직이는화면에서(driver, async () => {
          await 뷰어.다운로드누르기();
          return 안내글자떴나(driver, '파일 저장 오류', 20_000);
        }, 0);
        await verify('"파일 저장 오류" 문구가 노출된다', 떴나, true);
      });
    });
  });
});
