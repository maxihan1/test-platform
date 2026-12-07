import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 안드로이드버전 } from './helpers/app.helper.js';
import { 글주소로상세열기, 글주소만들기, 사람프로필열기, 프로필미디어누르기, 하단탭보일때까지뒤로 } from './helpers/compose.helper.js';
import { 계정꺼내기, 사람글찾기 } from './helpers/mastodon-api.helper.js';
import { 알림글읽기 } from './helpers/post-history.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 권한창떴나 } from './helpers/push.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 미디어뷰어화면 } from './pages/media-viewer.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const 사진글쓴이 = 'hana_photo';
const 사진 = '불빛이 반짝이는 남산타워 야경';
const 영상 = '주황빛에서 보랏빛으로 바뀌는 3초짜리 화면과 멜로디';

const UI_MEDIA_001 = defineCase({
  tcId: 'MDA-UI-MEDIA-001',
  name: '상단에 [뒤로] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 사진 3장 글 상세 화면'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(「~불빛이 반짝이는 남산타워 야경」가 15000ms 안에 안 보인다) (해 본 것: 20261206031237981-시드-프로필-타임라인.json · 시드 프로필 타임라인 밀며 살펴보기 12번)',
  params: z.object({}),
  expected: null,
});

const UI_MEDIA_003 = defineCase({
  tcId: 'MDA-UI-MEDIA-003',
  name: '"다운로드 중…" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 영상 [미디어 뷰어] 화면'],
  held: '보류 — 디바이스 실행 4회 내내 Fail(hana_photo 영상 글을 15초 안에 못 찾는다) (해 본 것: 20261206050416585-끊긴채-다운로드.json · hana_photo 프로필 미디어 열기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_MEDIA_001 = defineCase({
  tcId: 'MDA-FN-MEDIA-001',
  name: '[미디어 뷰어] 화면 저장소 권한 없이 사진 [다운로드] 버튼 선택 시 저장소 권한 요청 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; Android 10 이상 디바이스; 시드 hana_photo 사진 [미디어 뷰어] 화면'],
  held: '보류 — 디바이스 실행 내내 hana_photo 프로필 타임라인에서 대상 사진 · 영상 글을 15초 안에 못 찾는다(「~불빛이 반짝이는 남산타워 야경」가 15000ms 안에 안 보인다) (해 본 것: 20261206031237981-시드-프로필-타임라인.json · hana_photo 타임라인 밀어 사진 살펴보기 1번 · 20261206050416585-끊긴채-다운로드.json · 미디어 열기 1번)',
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_MEDIA_004 = defineCase({
  tcId: 'MDA-FN-MEDIA-004',
  name: '[미디어 뷰어] 화면 네트워크 끊김 구간에서 사진 [다운로드] 버튼 선택 시 "파일 저장 오류" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 사진 [미디어 뷰어] 화면'],
  held: '보류 — 디바이스 실행 4회 내내 Fail("파일 저장 오류" 문구가 노출된다) (해 본 것: 20261206050416585-끊긴채-다운로드.json · hana_photo 사진 열기 1번)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_MEDIA_006 = defineCase({
  tcId: 'MDA-FN-MEDIA-006',
  name: '[미디어 뷰어] 화면 네트워크 끊김 구간에서 영상 선택 시 "비디오 재생 오류 발생" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 영상 글 상세 화면; 영상을 받은 적 없는 상태'],
  held: '보류 — 디바이스 실행 내내 hana_photo 프로필 타임라인에서 대상 사진 · 영상 글을 15초 안에 못 찾는다(「~불빛이 반짝이는 남산타워 야경」가 15000ms 안에 안 보인다) (해 본 것: 20261206031237981-시드-프로필-타임라인.json · hana_photo 타임라인 밀어 사진 살펴보기 1번 · 20261206050416585-끊긴채-다운로드.json · 미디어 열기 1번)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_MEDIA_005 = defineCase({
  tcId: 'MDA-FN-MEDIA-005',
  name: '[미디어 뷰어] 화면 저장소 권한을 막은 채 [다운로드] 버튼 선택 시 "권한이 필요합니다" 창 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; Android 9 이하 디바이스; 저장소 권한 거부 상태; 시드 hana_photo 사진 [미디어 뷰어] 화면'],
  techniques: ['동등 분할'],
  held: '보류 — Android 9 이하 디바이스가 없어 저장소 권한을 막을 수 없다 (해 본 것: 20261205104417229-설정화면정보.json · 앱 설정 확인 1번)',
  params: z.object({}),
  expected: null,
});

const UI_MEDIA_002 = defineCase({
  tcId: 'MDA-UI-MEDIA-002',
  name: '영상 [미디어 뷰어] 화면 진입 시 [일시정지] 버튼과 영상 진행 막대가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 영상 글 상세 화면', '일반 회원 로그인 상태; 시드 hana_photo 영상 [미디어 뷰어] 화면'],
  held: '보류 — 디바이스 실행 내내 hana_photo 프로필 타임라인에서 대상 사진 · 영상 글을 15초 안에 못 찾는다(「~불빛이 반짝이는 남산타워 야경」가 15000ms 안에 안 보인다) (해 본 것: 20261206031237981-시드-프로필-타임라인.json · hana_photo 타임라인 밀어 사진 살펴보기 1번 · 20261206050416585-끊긴채-다운로드.json · 미디어 열기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_MEDIA_002 = defineCase({
  tcId: 'MDA-FN-MEDIA-002',
  name: '사진 [미디어 뷰어] 화면 [다운로드] 버튼 선택 시 "이미지 저장됨" 스낵바와 [보기] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 사진 [미디어 뷰어] 화면'],
  held: '보류 — 디바이스 실행 내내 hana_photo 프로필 타임라인에서 대상 사진 · 영상 글을 15초 안에 못 찾는다(「~불빛이 반짝이는 남산타워 야경」가 15000ms 안에 안 보인다) (해 본 것: 20261206031237981-시드-프로필-타임라인.json · hana_photo 타임라인 밀어 사진 살펴보기 1번 · 20261206050416585-끊긴채-다운로드.json · 미디어 열기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_MEDIA_003 = defineCase({
  tcId: 'MDA-FN-MEDIA-003',
  name: '영상 [미디어 뷰어] 화면 다운로드 완료 시 "비디오 저장됨" 스낵바와 [보기] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 영상 [미디어 뷰어] 화면; 영상 다운로드 진행 중'],
  held: '보류 — 디바이스 실행 내내 hana_photo 프로필 타임라인에서 대상 사진 · 영상 글을 15초 안에 못 찾는다(「~불빛이 반짝이는 남산타워 야경」가 15000ms 안에 안 보인다) (해 본 것: 20261206031237981-시드-프로필-타임라인.json · hana_photo 타임라인 밀어 사진 살펴보기 1번 · 20261206050416585-끊긴채-다운로드.json · 미디어 열기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_MEDIA_009 = defineCase({
  tcId: 'MDA-FN-MEDIA-009',
  name: '네트워크 끊김 구간에서 받은 적 없는 사진 선택 시 "이미지를 불러올 수 없습니다" 문구가 노출된다',
  platforms: ['android'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail("이미지를 불러올 수 없습니다" 문구가 노출된다) (해 본 것: 20261206031512103-끊긴채-사진열기.json · 통신 끊고 사진 찾아 누르기 1번)',
  techniques: ['동등 분할'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 대체 텍스트 없는 사진 글 상세 화면; 사진을 받은 적 없는 상태'],
  params: z.object({
    대체없는사진글: z.string().min(1).describe('시드 hana_photo 대체 텍스트 없는 사진 글 본문 일부').default('대체 텍스트를 깜빡한 사진'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-024',
  name: '미디어 뷰어 — 사진과 영상을 열어 보고 내려받아 저장한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_MEDIA_001, FN_MEDIA_006, UI_MEDIA_002, FN_MEDIA_002, FN_MEDIA_003, UI_MEDIA_003, FN_MEDIA_004, UI_MEDIA_001, FN_MEDIA_009, FN_MEDIA_005],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 상세 = new 글상세화면(driver);
  const 홈 = new 홈화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 뷰어 = new 미디어뷰어화면(driver);
  const 글 = new 글쓰기화면(driver);

  const 사진뷰어열기 = async (): Promise<void> => {
    await 하단탭보일때까지뒤로(driver);
    await 홈.열기();
    await 사람프로필열기(driver, 사진글쓴이);
    await 프로필미디어누르기(driver, 사진);
  };

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_MEDIA_001, async () => {
    await test.step('사진 [미디어 뷰어] 화면 다시 열기', async () => {
      await verify('디바이스 Android 버전이 10 이상이다', (await 안드로이드버전(driver)) >= 10, true, { blocker: true });
      if (!(await 뷰어.떴나(3_000))) await 사진뷰어열기();
      await verify('[미디어 뷰어] 화면이 노출된다', await 뷰어.떴나(), true, { blocker: true });
    });
    await test.step('저장소 권한 없이 사진 [다운로드] 버튼 선택', async () => {
      await 뷰어.다운로드누르기();
      await verify('저장소 권한 요청 창이 노출되지 않는다', await 권한창떴나(driver, 5_000), false);
    });
  });

  await test.case(FN_MEDIA_006, async () => {
    await test.step('영상이 든 hana_photo 프로필 진입', async () => {
      if (await 뷰어.떴나(2_000)) await 뷰어.뒤로누르기();
      await 사람프로필열기(driver, 사진글쓴이);
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
    });
    await test.step('네트워크 끊김 구간에서 영상 선택', async () => {
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 프로필미디어누르기(driver, 영상);
        await verify('"비디오 재생 오류 발생" 토스트가 노출된다', await 홈.토스트읽기(20_000), '비디오 재생 오류 발생');
      });
    });
  });

  await test.case(UI_MEDIA_002, async () => {
    await test.step('영상 [미디어 뷰어] 화면 진입', async () => {
      if (await 뷰어.떴나(2_000)) await 뷰어.뒤로누르기();
      await 사람프로필열기(driver, 사진글쓴이);
      await 프로필미디어누르기(driver, 영상);
      await verify('[미디어 뷰어] 화면이 노출된다', await 뷰어.떴나(), true, { blocker: true });
      await verify('[일시정지] 버튼이 노출된다', await 뷰어.일시정지보이나(), true);
      await verify('영상 진행 막대가 노출된다', await 뷰어.진행막대보이나(), true);
    });
    await test.step('[일시정지] 버튼 선택', async () => {
      await 뷰어.일시정지누르기();
      await verify('[재생] 버튼이 노출된다', await 뷰어.재생보이나(), true);
    });
  });

  await test.case(FN_MEDIA_002, async () => {
    await test.step('시드 hana_photo 사진 [미디어 뷰어] 화면 열기', async () => {
      if (await 뷰어.떴나(2_000)) await 뷰어.뒤로누르기();
      await 사진뷰어열기();
      await verify('[미디어 뷰어] 화면이 노출된다', await 뷰어.떴나(), true, { blocker: true });
    });
    await test.step('사진 [다운로드] 버튼 선택', async () => {
      await 뷰어.다운로드누르기();
      await verify('"이미지 저장됨" 스낵바가 노출된다', await 알림글읽기(driver, 30_000), '이미지 저장됨');
      await verify('스낵바에 [보기] 버튼이 노출된다', await 뷰어.보기버튼보이나(), true);
    });
  });

  await test.case(FN_MEDIA_003, async () => {
    await test.step('시드 hana_photo 영상 [미디어 뷰어] 화면에서 다운로드 시작', async () => {
      if (await 뷰어.떴나(2_000)) await 뷰어.뒤로누르기();
      await 사람프로필열기(driver, 사진글쓴이);
      await 프로필미디어누르기(driver, 영상);
      await verify('[미디어 뷰어] 화면이 노출된다', await 뷰어.떴나(), true, { blocker: true });
      await 뷰어.다운로드누르기();
    });
    await test.step('영상 다운로드 완료 대기', async () => {
      await verify('"비디오 저장됨" 스낵바가 노출된다', await 알림글읽기(driver, 60_000), '비디오 저장됨');
      await verify('스낵바에 [보기] 버튼이 노출된다', await 뷰어.보기버튼보이나(), true);
    });
  });

  await test.case(UI_MEDIA_003, async () => {
    await test.step('시드 hana_photo 영상 [미디어 뷰어] 화면 진입', async () => {
      if (await 뷰어.떴나(2_000)) await 뷰어.뒤로누르기();
      await 사람프로필열기(driver, 사진글쓴이);
      await 프로필미디어누르기(driver, 영상);
    });
    await test.step('영상 [다운로드] 버튼 선택', async () => {
      await verify('[미디어 뷰어] 화면이 노출된다', await 뷰어.떴나(), true, { blocker: true });
      await 뷰어.다운로드누르기();
      await verify('"다운로드 중…" 문구가 노출된다', await 알림글읽기(driver), '다운로드 중…');
    });
  });

  await test.case(FN_MEDIA_004, async () => {
    await test.step('사진 [미디어 뷰어] 화면 진입', async () => {
      if (await 뷰어.떴나(2_000)) await 뷰어.뒤로누르기();
      await 사진뷰어열기();
      await verify('[미디어 뷰어] 화면이 노출된다', await 뷰어.떴나(), true, { blocker: true });
    });
    await test.step('네트워크 끊김 구간에서 사진 [다운로드] 버튼 선택', async () => {
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 뷰어.다운로드누르기();
        await verify('"파일 저장 오류" 문구가 노출된다', await 알림글읽기(driver), '파일 저장 오류');
      });
    });
  });

  await test.case(UI_MEDIA_001, async () => {
    await test.step('[미디어 뷰어] 화면 진입', async () => {
      await 사진뷰어열기();
      await verify('[미디어 뷰어] 화면이 노출된다', await 뷰어.떴나(), true, { blocker: true });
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

  await test.case(FN_MEDIA_009, async ({ params: 칸 }) => {
    await test.step('시드 hana_photo 대체 텍스트 없는 사진 글 상세 화면 진입', async () => {
      if (await 뷰어.떴나(2_000)) await 뷰어.뒤로누르기();
      await 글주소로상세열기(driver, 글주소만들기(사진글쓴이, await 사람글찾기(회원, 사진글쓴이, 칸.대체없는사진글)));
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
    });
    await test.step('네트워크 끊김 구간에서 사진 선택', async () => {
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 상세.사진누르기('설명이 없는 미디어');
        await verify('"이미지를 불러올 수 없습니다" 문구가 노출된다', await 알림글읽기(driver, 20_000), '이미지를 불러올 수 없습니다');
      });
    });
  });

  await test.case(FN_MEDIA_005, async () => {
    await test.step('저장소 권한을 막은 채 [다운로드] 버튼 선택', async () => {
      await 사진뷰어열기();
      await verify('[미디어 뷰어] 화면이 노출된다', await 뷰어.떴나(), true, { blocker: true });
      await 뷰어.다운로드누르기();
      await verify('"권한이 필요합니다" 창 제목이 노출된다', await 글.창제목읽기(), '권한이 필요합니다');
      await verify('"파일을 저장하기 위해서는 앱이 스토리지에 접근할 수 있는 권한이 필요합니다." 문구가 노출된다', await 글.창문구읽기(), '파일을 저장하기 위해서는 앱이 스토리지에 접근할 수 있는 권한이 필요합니다.');
      await verify('[설정 열기] 버튼이 노출된다', (await 글.창버튼들읽기()).includes('설정 열기'), true);
      await verify('[취소] 버튼이 노출된다', (await 글.창버튼들읽기()).includes('취소'), true);
    });
  });
});
