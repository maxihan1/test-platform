import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 글읽기, 기록등록엔터, 메뉴정리, 설정되돌리기, 언어눌러보기, 열려있어야한다 } from './helpers/case-menu.helper.js';
import { 메인메뉴로 } from './helpers/flow.helper.js';
import { 메인메뉴화면 } from './pages/main-menu.page.js';
import { 환경설정창 } from './pages/menu-setting.page.js';

const 소리칸 = defineCase({
  tcId: 'CGP-FN-728',
  name: '「환경설정」 창을 열면 「소 리」에 「마스터 볼륨」 · 「배경 음악」 · 「효과음」 조절 막대와 값이 보인다',
  platforms: ['windows'],
  precondition: ['메인 메뉴에서 「환경설정」 창을 열었다'],
  params: null,
  expected: null,
});

const 랭킹칸 = defineCase({
  tcId: 'CGP-FN-730',
  name: '「환경설정」 창을 열면 「온라인 랭킹」에 「온라인 랭킹에 기록 등록」 켜고 끄기가 보인다',
  platforms: ['windows'],
  precondition: ['「환경설정」 창이 떠 있다'],
  params: null,
  expected: null,
});

const 처음상태 = defineCase({
  tcId: 'CGP-FN-751',
  name: '새로 깐 게임에서 「환경설정」 창을 열면 「온라인 랭킹에 기록 등록」이 켜져 있다',
  platforms: ['windows'],
  precondition: ['새로 깐 게임이다'],
  params: null,
  expected: null,
});

const 켜고끄기 = defineCase({
  tcId: 'CGP-FN-752',
  name: '「온라인 랭킹에 기록 등록」에서 Enter 를 치면 칠 때마다 켜짐과 꺼짐이 바뀐다',
  platforms: ['windows'],
  precondition: ['「환경설정」 창이 떠 있다'],
  params: null,
  expected: null,
});

const 언어 = defineCase({
  tcId: 'CGP-FN-729',
  name: '「환경설정」 창의 「언 어」 좌우 버튼을 누르면 화면 글의 언어가 바뀐다',
  platforms: ['windows'],
  precondition: ['「환경설정」 창이 떠 있다'],
  params: null,
  expected: null,
});

const 닫기 = defineCase({
  tcId: 'CGP-FN-731',
  name: '「환경설정」 창의 닫기 버튼을 누르면 창이 닫힌다',
  platforms: ['windows'],
  precondition: ['「환경설정」 창이 떠 있다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-002',
  name: '환경설정 창 — 소리 · 온라인 랭킹 · 언어 · 닫기',
  platforms: ['windows'],
  precondition: ['게임을 켜 메인 메뉴에 있다'],
  cases: [소리칸, 랭킹칸, 처음상태, 켜고끄기, 언어, 닫기],
});

test(procedure, async ({ game }) => {
  const 메뉴 = new 메인메뉴화면(game);
  const 창 = new 환경설정창(game);
  const 처음: { 언어?: string; 기록등록?: boolean } = {};

  await test.cleanup('바꾼 언어와 기록 등록 스위치를 처음대로 돌리고 메인 메뉴로 돌아간다', async () => {
    await 메뉴정리(game);
    await 설정되돌리기(game, 처음);
  });

  await test.case(소리칸, async () => {
    await test.step('「환경설정」 창을 준비한다', async () => {
      await (await 메인메뉴로(game)).환경설정누르기().catch(() => undefined);
      await verify('「환경설정」 창이 열려 있다', await 창.열렸나(), true, { blocker: true });
      처음.언어 = await 창.지금언어읽기();
      처음.기록등록 = await 창.기록등록켜짐읽기();
    });
    await test.step('「환경설정」 창의 「소 리」 칸을 확인한다', async () => {
      const 제목 = await verify('「소 리」 칸이 보인다', await 글읽기(() => 창.소리묶음제목읽기()), '소 리');
      const 마스터 = await verify('「마스터 볼륨」 조절 막대가 보인다', await 글읽기(() => 창.소리막대글읽기('마스터볼륨')), '마스터 볼륨');
      const 배경 = await verify('「배경 음악」 조절 막대가 보인다', await 글읽기(() => 창.소리막대글읽기('배경음악')), '배경 음악');
      const 효과 = await verify('「효과음」 조절 막대가 보인다', await 글읽기(() => 창.소리막대글읽기('효과음')), '효과음');
      const 마스터값 = await verify('「마스터 볼륨」 값이 보인다', Number.isFinite(await 창.소리값읽기('마스터볼륨').catch(() => NaN)), true);
      const 배경값 = await verify('「배경 음악」 값이 보인다', Number.isFinite(await 창.소리값읽기('배경음악').catch(() => NaN)), true);
      const 효과값 = await verify('「효과음」 값이 보인다', Number.isFinite(await 창.소리값읽기('효과음').catch(() => NaN)), true);
      await verify(
        '「환경설정」 창을 열면 「소 리」에 「마스터 볼륨」 · 「배경 음악」 · 「효과음」 조절 막대와 값이 보인다',
        제목 && 마스터 && 배경 && 효과 && 마스터값 && 배경값 && 효과값,
        true,
      );
    });
  });

  await test.case(랭킹칸, async () => {
    await test.step('「환경설정」 창의 「온라인 랭킹」 칸을 확인한다', async () => {
      await 열려있어야한다(창, '「환경설정」 창');
      const 제목 = await verify('「온라인 랭킹」 칸이 보인다', await 글읽기(() => 창.온라인랭킹묶음제목읽기()), '온라인 랭킹');
      const 글 = await verify('「온라인 랭킹에 기록 등록」 글이 보인다', await 글읽기(() => 창.기록등록글읽기()), '온라인 랭킹에 기록 등록');
      const 스위치 = await verify('「온라인 랭킹에 기록 등록」 켜고 끄기가 보인다', await 창.기록등록켜짐읽기().then(() => true, () => false), true);
      await verify('「환경설정」 창을 열면 「온라인 랭킹」에 「온라인 랭킹에 기록 등록」 켜고 끄기가 보인다', 제목 && 글 && 스위치, true);
    });
  });

  await test.case(처음상태, async () => {
    await test.step('「온라인 랭킹에 기록 등록」의 처음 상태를 확인한다', async () => {
      await 열려있어야한다(창, '「환경설정」 창');
      await verify('새로 깐 게임에서 「환경설정」 창을 열면 「온라인 랭킹에 기록 등록」이 켜져 있다', await 창.기록등록켜짐읽기().catch(() => null), true);
    });
  });

  await test.case(켜고끄기, async () => {
    await test.step('「온라인 랭킹에 기록 등록」에서 Enter 를 두 번 친다', async () => {
      await 열려있어야한다(창, '「환경설정」 창');
      await 창.기록등록칸으로가기();
      const 처음값 = await 창.기록등록켜짐읽기();
      const 첫째 = await 기록등록엔터(창);
      const 둘째 = await 기록등록엔터(창);
      const 첫째바뀜 = await verify('첫 Enter 에서 켜짐과 꺼짐이 바뀐다', 첫째, !처음값);
      const 둘째바뀜 = await verify('둘째 Enter 에서 켜짐과 꺼짐이 다시 바뀐다', 둘째, 처음값);
      await verify('「온라인 랭킹에 기록 등록」에서 Enter 를 치면 칠 때마다 켜짐과 꺼짐이 바뀐다', 첫째바뀜 && 둘째바뀜, true);
    });
  });

  await test.case(언어, async () => {
    await test.step('「환경설정」 창의 「언 어」 좌우 버튼을 누른다', async () => {
      await 열려있어야한다(창, '「환경설정」 창');
      const 메뉴글앞 = await 글읽기(() => 메뉴.버튼글읽기('빠른시작'));
      const 오른쪽 = await 언어눌러보기(창, '오른쪽');
      const 메뉴글뒤 = await 글읽기(() => 메뉴.버튼글읽기('빠른시작'));
      const 왼쪽 = await 언어눌러보기(창, '왼쪽');
      const 오른쪽바뀜 = await verify('오른쪽 버튼으로 지금 언어가 바뀐다', 오른쪽.뒤 !== 오른쪽.앞, true);
      const 왼쪽바뀜 = await verify('왼쪽 버튼으로 지금 언어가 바뀐다', 왼쪽.뒤 !== 왼쪽.앞, true);
      const 메뉴바뀜 = await verify('메인 메뉴 버튼 글이 바뀐다', 메뉴글뒤 !== 메뉴글앞, true);
      await verify('「환경설정」 창의 「언 어」 좌우 버튼을 누르면 화면 글의 언어가 바뀐다', 오른쪽바뀜 && 왼쪽바뀜 && 메뉴바뀜, true);
    });
  });

  await test.case(닫기, async () => {
    await test.step('「환경설정」 창의 닫기 버튼을 누른다', async () => {
      await 열려있어야한다(창, '「환경설정」 창');
      const 닫힘 = await 창.닫기().then(() => true, () => false);
      await verify('「환경설정」 창의 닫기 버튼을 누르면 창이 닫힌다', 닫힘, true);
    });
  });
});
