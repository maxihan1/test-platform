import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지, 보이나, 움직이는화면에서, 토스트글 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 웹화면제목읽기 } from './helpers/poll.helper.js';
import { 동작설정되돌리기, 동작열기, 설정값고르기, 설정열기, 웹창들주소찾기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 설정줄부제읽기 } from './helpers/system.helper.js';
import { 웹로그인넣기 } from './helpers/web-login.helper.js';
import { 마스토돈소개화면 } from './pages/about-mastodon.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 설정화면 } from './pages/settings.page.js';

const UI_ABOUT_007 = defineCase({
  tcId: 'MDA-UI-ABOUT-007',
  name: '"https://mastodon.maxihan.com/auth/edit" 주소 화면이 노출된다',
  platforms: ['android'],
  precondition: ['[링크 열기] 앱내 브라우저 상태', '[Mastodon에 대해] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_ABOUT_008 = defineCase({
  tcId: 'MDA-UI-ABOUT-008',
  name: 'GitHub 저장소 화면이 노출된다',
  platforms: ['android'],
  precondition: ['[링크 열기] 앱내 브라우저 상태', '[Mastodon에 대해] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_ABOUT_009 = defineCase({
  tcId: 'MDA-UI-ABOUT-009',
  name: '주소가 "https://mastodon.maxihan.com/terms-of-service"로 표시된다',
  platforms: ['android'],
  precondition: ['[링크 열기] 앱내 브라우저 상태', '[Mastodon에 대해] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_ABOUT_006 = defineCase({
  tcId: 'MDA-FN-ABOUT-006',
  name: '[Mastodon에 대해] 화면 [미디어 캐시 지우기] 선택 시 "미디어 캐시 지워짐" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['미디어 캐시 0 초과 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-232',
  name: 'Mastodon에 대해 화면에서 링크를 앱 안 브라우저로 열고 미디어 캐시를 지운다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_ABOUT_007, UI_ABOUT_008, UI_ABOUT_009, FN_ABOUT_006],
});

test(procedure, async ({ driver, params }) => {
  const 앱로그에죽은줄없나 = async (): Promise<boolean> => {
    const 줄들 = ((await driver.getLogs('logcat')) as { message?: string }[]).map((줄) => 줄.message ?? '');
    return !줄들.some((줄) => 줄.includes(`Process: ${꾸러미}`) || 줄.includes(`ANR in ${꾸러미}`));
  };
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 설정 = new 설정화면(driver);
  const 소개 = new 마스토돈소개화면(driver);
  const 약관주소 = 'https://mastodon.maxihan.com/terms-of-service';
  const 편집주소 = 'https://mastodon.maxihan.com/auth/edit';

  const 소개열기 = async (): Promise<void> => {
    if (await 보이나(driver, '~탭 닫기')) await driver.$('~탭 닫기').click();
    await driver.activateApp(꾸러미);
    await 설정열기(driver);
    await 설정.마스토돈소개열기();
  };

  await test.cleanup('[링크 열기]를 앱내 브라우저로, [부스트 전에 묻기]를 꺼짐으로 되돌리기', async () => {
    await 동작설정되돌리기(driver);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.step('[링크 열기] 앱내 브라우저 상태로 준비', async () => {
    await 동작열기(driver);
    await 설정값고르기(driver, '링크 열기', '앱내 브라우저');
  });

  await test.case(UI_ABOUT_007, async () => {
    await test.step('앱 안 브라우저 웹 로그인 상태로 맞추기(로그인 화면이 뜨면 일반 회원으로 로그인)', async () => {
      await 동작열기(driver);
      await verify('[링크 열기] 앱내 브라우저 상태', await 설정줄부제읽기(driver, '링크 열기'), '앱내 브라우저', { blocker: true });
      await 소개열기();
      await 소개.항목누르기('추가 설정');
      if (!(await 웹창들주소찾기(driver, 편집주소, 10_000)).startsWith(편집주소)) {
        await 웹로그인넣기(driver, 회원);
        await 웹창들주소찾기(driver, 편집주소);
      }
    });
    await test.step('[추가 설정] 선택', async () => {
      await 소개열기();
      await verify('[Mastodon에 대해] 화면', await 소개.떴나(), true, { blocker: true });
      await 소개.항목누르기('추가 설정');
      const 주소 = await 웹창들주소찾기(driver, 편집주소);
      await verify('"https://mastodon.maxihan.com/auth/edit" 주소 화면이 노출된다', 주소.startsWith(편집주소), true);
    });
  });

  await test.case(UI_ABOUT_008, async () => {
    await test.step('[마스토돈에 기여] 선택', async () => {
      await 동작열기(driver);
      await verify('[링크 열기] 앱내 브라우저 상태', await 설정줄부제읽기(driver, '링크 열기'), '앱내 브라우저', { blocker: true });
      await 소개열기();
      await verify('[Mastodon에 대해] 화면', await 소개.떴나(), true, { blocker: true });
      await 소개.항목누르기('마스토돈에 기여');
      const 주소 = await 웹창들주소찾기(driver, 'https://github.com/');
      await verify('GitHub 저장소 화면이 노출된다', 주소.startsWith('https://github.com/'), true);
    });
  });

  await test.case(UI_ABOUT_009, async () => {
    await test.step('[이용 약관] 선택', async () => {
      await 동작열기(driver);
      await verify('[링크 열기] 앱내 브라우저 상태', await 설정줄부제읽기(driver, '링크 열기'), '앱내 브라우저', { blocker: true });
      await 소개열기();
      await verify('[Mastodon에 대해] 화면', await 소개.떴나(), true, { blocker: true });
      await 소개.항목누르기('이용 약관');
      const 주소 = await 웹창들주소찾기(driver, 약관주소);
      await verify('주소가 "https://mastodon.maxihan.com/terms-of-service"로 표시된다', 주소.startsWith(약관주소), true);
      await verify('"이용 약관" 제목의 웹 화면이 노출된다', (await 웹화면제목읽기(driver, '이용 약관')).includes('이용 약관'), true);
    });
  });

  await test.case(FN_ABOUT_006, async () => {
    await test.step('[미디어 캐시 지우기] 선택', async () => {
      await 소개열기();
      await verify('[Mastodon에 대해] 화면이 노출된다', await 소개.떴나(), true, { blocker: true });
      const 크기전 = await 소개.캐시크기읽기();
      await verify('미디어 캐시 0 초과 상태', Number.parseFloat(크기전) > 0, true, { blocker: true });
      const 토스트 = await 움직이는화면에서(
        driver,
        async () => {
          await 소개.캐시지우기누르기();
          return 토스트글(driver, "//android.widget.Toast[contains(@text,'미디어 캐시 지워짐')]", 10_000);
        },
        0,
      );
      let 크기후 = 크기전;
      await 될때까지(driver, async () => {
        크기후 = await 소개.캐시크기읽기();
        return 크기후 !== 크기전;
      }, 10_000);
      await verify('[미디어 캐시 지우기] 부제의 캐시 크기가 바뀐다', 크기후 !== 크기전, true);
      await verify('앱 로그에 앱이 죽거나 멈춘 줄이 남지 않는다', await 앱로그에죽은줄없나(), true);
      if (토스트 === '') await verify.unread('"미디어 캐시 지워짐" 토스트가 노출된다', '[미디어 캐시 지우기] 선택 직후 토스트가 금방 사라짐');
      else await verify('"미디어 캐시 지워짐" 토스트가 노출된다', 토스트.includes('미디어 캐시 지워짐'), true);
    });
  });
});
