import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';

const FN_STORE_004 = defineCase({
  tcId: 'MDA-FN-STORE-004',
  name: '앱 데이터 지우기 후 로그인된 채 앱 시작 시 [알림] 화면에 [모든 것] 탭이 선택되고 [모두 일시 중지]가 꺼지며 새로운 연결 시트가 다시 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [알림] 탭 [멘션] 선택; 알림 일시 중지 30분 켜짐; 새로운 연결 시트에서 [다시 알리지 않습니다] 선택', '일반 회원 로그인 상태; [알림] 탭 [멘션] 선택; 알림 일시 중지 30분 켜짐; 새로운 연결 시트에서 [다시 알리지 않습니다] 선택; 앱 데이터를 지운 뒤 다시 로그인한 상태'],
  held: '보류 — 앱 데이터를 삭제한 뒤 로그인된 채 다시 켜는 길이 프로시저 시작의 로그인된 채 켜기 하나뿐이라, 한 흐름 안에서 값을 변경해 두고 데이터를 삭제한 뒤 로그인된 채 다시 켤 수 없다 (해 본 것: 20261205122345068-알림멘션탭저장.json · [알림] 탭 열기 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-075',
  name: '기기에 두는 값을 바꿔 두고 앱 데이터를 지운 뒤 다시 로그인해 사라졌는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [FN_STORE_004],
});

test(procedure, async ({ driver }) => {
  await test.cleanup('치울 것 없음 — 기기에 두는 값은 앱 데이터와 같이 지워진다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_STORE_004, async () => {
    await test.step('앱 데이터 지우기 후 로그인된 채 앱 시작', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('[알림] 화면에 [모든 것] 탭이 선택 상태로 표시된다', false, true);
      await verify('[알림] 설정의 [모두 일시 중지]가 꺼짐으로 표시된다', false, true);
    });
    await test.step('시드 hana_photo 공개 글의 [답장] 버튼 선택', async () => {
      await verify('"안녕하세요, 새로운 연결!" 시트가 노출된다', false, true);
    });
  });
});
