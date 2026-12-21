// 전제 확인 짝 — 전제 칸마다 같은 글자의 blocker 확인이 준비 구간에 있나 (작성-프로시저 "프로시저 짜기" · 공통/2-명세선언 "시작 상태 확인")
import { describe, expect, it } from 'vitest';

import { 문장그대로, 케이스문장들읽기 } from './authoring-check-match.js';
import { 전제짝검사, 준비사유결과, 준비사유지적 } from './authoring-check-precondition.js';

const 선언 = (이름: string, tcId: string, 전제: string[], 덧 = '') =>
  `const ${이름} = defineCase({ tcId: '${tcId}',${덧} name: '${이름}', platforms: ['android'], precondition: ${JSON.stringify(전제).replace(/"/g, "'")}, params: null, expected: null });`;

const 프로시저 = (선언들: string, 프전제: string[], 본문: string) => `import { defineCase, defineProcedure, test, verify } from '@platform/kit';
${선언들}
export const procedure = defineProcedure({ procId: 'X-TP-001', name: '흐름', platforms: ['android'], precondition: ${JSON.stringify(프전제).replace(/"/g, "'")}, cases: [가, 나] });
test(procedure, async ({ driver }) => {
  await test.cleanup('치울 것 없음', async () => undefined);
${본문}
});
`;

const 경로 = 'tests/x/X-TP-001.spec.ts';
const 검사 = (글: string) => 전제짝검사([{ 경로, 글 }]);

describe('전제 확인 짝', () => {
  it('MDA-TP-211 — 섞인 칸과 짝 없는 칸을 케이스마다 짚는다', () => {
    const 칸 = '일반 회원 로그인 상태; 프로필 고쳐도 되는 계정이 일반 회원에게 보낸 팔로우 요청 알림';
    const 글 = 프로시저(
      [선언('가', 'MDA-UI-NOTI-026', [칸]), 선언('나', 'MDA-UI-NOTI-025', [칸])].join('\n'),
      ['일반 회원 로그인 상태'],
      `  await test.step('홈 화면 진입', async () => { await 팔로우하기(); });
  await test.case(가, async () => {
    await test.step('팔로우 요청 알림 선택', async () => {
      await verify('[알림] 화면에 프로필 고쳐도 되는 계정의 팔로우 요청 알림이 표시된다', await 찾기(), true, { blocker: true });
      await verify('[프로필] 화면으로 이동한다', await 프로필(), true);
    });
  });
  await test.case(나, async () => {
    await test.step('알림까지 스크롤', async () => {
      await verify('[알림] 화면에 프로필 고쳐도 되는 계정의 팔로우 요청 알림이 표시된다', await 찾기(), true, { blocker: true });
      await verify('문구가 노출된다', await 글(), true);
    });
  });`,
    );
    const r = 검사(글);
    expect(r.map((x) => x.tcIds)).toEqual([['MDA-UI-NOTI-026', 'MDA-UI-NOTI-025'], ['MDA-UI-NOTI-026'], ['MDA-UI-NOTI-026'], ['MDA-UI-NOTI-025'], ['MDA-UI-NOTI-025']]);
    expect(r[0]!.줄).toMatch(/^tests\/x\/X-TP-001\.spec\.ts 프로시저 전제 "일반 회원 로그인 상태" — 공통 준비 구간에 같은 글자의 blocker 확인이 없다/);
    expect(r[1]!.줄).toMatch(/MDA-UI-NOTI-026 전제 "일반 회원 로그인 상태; .*" — 한 칸에 상태가 여럿이다/);
    expect(r[2]!.줄).toMatch(/MDA-UI-NOTI-026 전제 "일반 회원 로그인 상태; .*" — 같은 글자의 blocker 확인이 그 케이스 구간\(test\.case\) 안에 없다/);
  });

  it('칸 글자 그대로의 blocker 확인이 있으면 안 짚는다 — 프로시저 칸은 공통 준비 구간, 케이스 칸은 그 케이스 구간', () => {
    const 글 = 프로시저(
      [선언('가', 'X-FN-001', ['일반 회원이 잠긴 계정']), 선언('나', 'X-FN-002', ['팔로우 요청 알림 1건'])].join('\n'),
      ['일반 회원 로그인 상태'],
      `  await test.step('홈 화면 진입', async () => {
    await verify('일반 회원 로그인 상태', await 로그인계정(), '회원', { blocker: true });
  });
  await test.case(가, async () => {
    await test.step('잠근다', async () => {
      await verify('일반 회원이 잠긴 계정', await 잠김(), true, { blocker: true });
      await verify('값이 맞다', await 값(), 3);
    });
  });
  await test.case(나, async () => {
    await test.step('본다', async () => {
      await verify('팔로우 요청 알림 1건', await 요청수(), 1, { blocker: true });
      await verify('값이 맞다', await 값(), 3);
    });
  });`,
    );
    expect(검사(글)).toEqual([]);
  });

  it('프로시저 칸은 케이스마다 자기 구간에서 봐도 되고, 안 본 케이스만 짚는다 · 빈 칸은 안 본다', () => {
    const 구간 = (이름: string, 확인: string) => `  await test.case(${이름}, async () => {
    await test.step('본다', async () => {
      ${확인}
      await verify('값이 맞다', await 값(), 3);
    });
  });`;
    const 글 = 프로시저(
      [선언('가', 'X-FN-001', ['']), 선언('나', 'X-FN-002', [])].join('\n'),
      ['메인 메뉴 화면'],
      [구간('가', "await verify('메인 메뉴 화면', await 메뉴(), true, { blocker: true });"), 구간('나', "await verify('메인 메뉴 화면이 노출된다', await 메뉴(), true, { blocker: true });")].join('\n'),
    );
    const r = 검사(글);
    expect(r.map((x) => x.tcIds)).toEqual([['X-FN-002']]);
    expect(r[0]!.줄).toContain('없다(X-FN-002)');
  });

  it('blocker 가 아니거나 다른 케이스 구간에 있는 확인은 짝이 아니다', () => {
    const 글 = 프로시저(
      [선언('가', 'X-FN-001', ['일반 회원이 잠긴 계정']), 선언('나', 'X-FN-002', ['일반 회원이 잠긴 계정'])].join('\n'),
      [],
      `  await test.case(가, async () => {
    await test.step('잠근다', async () => {
      await verify('일반 회원이 잠긴 계정', await 잠김(), true, { blocker: true });
    });
  });
  await test.case(나, async () => {
    await test.step('본다', async () => {
      await verify('일반 회원이 잠긴 계정', await 잠김(), true);
    });
  });`,
    );
    expect(검사(글).map((x) => x.tcIds)).toEqual([['X-FN-002']]);
  });

  it('전제 칸 글자 그대로의 확인은 판정 문장 형태("~된다")를 안 본다 — 프로시저 칸도 같다', () => {
    const 글 = 프로시저(
      [선언('가', 'X-FN-001', ['일반 회원이 잠긴 계정']), 선언('나', 'X-FN-002', [])].join('\n'),
      ['일반 회원 로그인 상태'],
      `  await test.step('홈 화면 진입', async () => {
    await verify('일반 회원 로그인 상태', await 로그인계정(), '회원', { blocker: true });
  });
  await test.case(가, async () => {
    await test.step('잠근다', async () => {
      await verify('일반 회원이 잠긴 계정', await 잠김(), true, { blocker: true });
      await verify('값 3', await 값(), 3);
    });
  });
  await test.case(나, async () => {
    await test.step('본다', async () => {
      await verify('[알림] 화면이 노출된다', await 떴나(), true, { blocker: true });
    });
  });`,
    );
    const 문구 = 케이스문장들읽기(글).flatMap((c) => c.모양.filter((x) => x.갈래 === '문구').map((x) => x.글));
    expect(문구.some((x) => x.includes('값 3'))).toBe(true);
    expect(문구.filter((x) => x.includes('일반 회원'))).toEqual([]);
  });

  it('옛 형태 파일은 파일 어디든 · 보류 — 준비 불가 케이스는 안 본다', () => {
    const 옛 = (전제: string, 확인: string, 덧 = '') =>
      `import { defineCase, test, verify } from '@platform/kit';\n${선언('가', 'X-FN-009', [전제], 덧)}\ntest(가, async ({ page }) => {\n  await test.step('본다', async () => { ${확인} });\n});\n`;
    expect(검사(옛('로그인 상태', "await verify('로그인 상태', await 나(), 'a', { blocker: true });"))).toEqual([]);
    expect(검사(옛('로그인 상태', "await verify('값', await 나(), 'a');")).map((x) => x.tcIds)).toEqual([['X-FN-009']]);
    expect(검사(옛('잠긴 계정', '', " held: '보류 — 준비 불가: 잠긴 계정',"))).toEqual([]);
    expect(검사(옛('로그인 상태', "await verify('값', await 나(), 'a'); await verify('로그인 상태', await 나(), 'a', { blocker: true });")).map((x) => x.tcIds)).toEqual([['X-FN-009']]);
  });

  it('API 케이스(apiDoc)의 인증 조건 칸은 짝을 안 본다. 계정 · 자원 상태가 섞인 칸, 케이스가 만드는 토큰 칸, apiDoc 없는 케이스는 그대로 본다 (AHI-F2-06)', () => {
    const 케이스 = (전제: string[], 덧: string) =>
      `import { defineCase, test, verify } from '@platform/kit';\n${선언('가', 'X-FN-010', 전제, 덧)}\ntest(가, async ({ request }) => {\n  await test.step('부른다', async () => { await verify('값', 1, 1); });\n});\n`;
    const 짚은칸 = (글: string) => 검사(글).map((x) => /전제 "([^"]+)"/.exec(x.줄)?.[1]);
    const 인증 = ['토큰 없음', '일반 회원 토큰 보유', '어드민 키 보유', '고정 운영 키 설정 상태', '요청에 토큰이 없다', '대상 서버 줄에 고정 운영 키가 있다', '두 번째 사용자 토큰이 있다', '잘못된 토큰 보유', '비로그인 상태'];
    expect(짚은칸(케이스(인증, ' apiDoc: 1,'))).toEqual([]);
    const 상태 = ['홈이 빈 계정 토큰 보유', '컬렉션 주인에게 차단당한 계정 토큰 보유', '남의 컬렉션에 든 계정 토큰 보유', '인스턴스 정보에 푸시 공개키가 있다', '공개 글 1건 이상', '일반 회원 웹 로그인 상태', '정지된 회원 토큰 보유', '탈퇴한 사용자 토큰 보유', '만료된 토큰 보유', '쓰기 범위 시험 앱 토큰이 있다', '로그인해 받은 리프레시 토큰이 있다'];
    expect(짚은칸(케이스(상태, ' apiDoc: 1,'))).toEqual(상태);
    expect(짚은칸(케이스(['토큰 없음', '비로그인 상태'], ''))).toEqual(['토큰 없음', '비로그인 상태']);
  });

  it('옛 케이스에 전제 확인 짝만 더하면 문장이 기준과 같은 케이스로 친다', () => {
    const 옛 = (확인: string) =>
      `import { defineCase, test, verify } from '@platform/kit';\n${선언('가', 'X-FN-009', ['로그인 상태'])}\ntest(가, async ({ page }) => {\n  await test.step('본다', async () => { ${확인}await verify('값', await 나(), 'a'); });\n});\n`;
    const 기준 = new Map([['a.spec.ts', 옛('')]]);
    expect([...문장그대로(케이스문장들읽기(옛("await verify('로그인 상태', await 나(), 'a', { blocker: true }); ")), 기준)]).toEqual(['X-FN-009']);
  });
});

describe('준비 불가 사유', () => {
  const 줄 = (tcId: string, held: string) => ({ tcId, held });
  const 안내 = '`준비 경로 없음`';

  it('가이드 · 맵 탓 보류는 종류와 상관없이 막고 제외로 적으라고 한다', () => {
    const 지적 = 준비사유지적([줄('X-FN-001', '보류 — 서버 규칙을 만드는 관리 API 경로가 가이드 · 맵에 없다'), 줄('X-FN-002', '보류 — 준비 불가(앱에 없음): 컬렉션을 만드는 API 경로가 앱 조작 맵에 없다 (해 본 것: a.json)')], false);
    expect(지적.map((x) => x.tcIds)).toEqual([['X-FN-001'], ['X-FN-002']]);
    expect(지적.every((x) => x.줄.includes(안내))).toBe(true);
  });

  it('"가이드" 단어만 든 보류 · 남은 Fail 보류는 가이드 탓으로 안 본다', () => {
    const 목록 = [
      줄('X-FN-007', '보류 — 남은 Fail(가이드 화면 버튼이 안 보임)'),
      줄('X-FN-008', '보류 — 준비 불가(환경 한계): 가이드 투어가 뜬 상태'),
      줄('X-FN-009', '보류 — 두 번째 맵에 보스가 없다'),
    ];
    expect(준비사유지적(목록, false)).toEqual([]);
  });

  it('종류 없는 준비 불가를 막는다 · 종류가 있으면 웹은 Pass · 앱은 해 본 기록이 있어야 한다', () => {
    const 목록 = [
      줄('X-FN-003', '보류 — 준비 불가: 일반 회원이 잠긴 계정'),
      줄('X-FN-004', '보류 — 준비 불가(환경 한계): 모바일 데이터가 끊긴 상태'),
      줄('X-FN-005', '보류 — 준비 불가(앱에 없음): 별도 창 문구 (해 본 것: 20261208-저장.json)'),
      줄('X-FN-006', '보류 — 3번 Fail(검증 실패: 문구가 노출된다)'),
    ];
    expect(준비사유지적(목록, false).map((x) => x.tcIds[0])).toEqual(['X-FN-003']);
    expect(준비사유지적(목록, true).map((x) => x.tcIds[0])).toEqual(['X-FN-003', 'X-FN-004']);
  });

  it('이번 케이스만 막고 앞 작성 케이스는 경고로 둔다', () => {
    const 결과 = 준비사유결과([줄('X-FN-001', '보류 — 준비 불가: a'), 줄('X-FN-002', '보류 — 준비 불가: b')], (t) => t === 'X-FN-001', false);
    expect(결과.map((r) => [r.이름, r.ok, r.줄들.length])).toEqual([
      ['준비 불가 사유', false, 1],
      ['준비 불가 사유(앞 작성 케이스)', true, 1],
    ]);
  });
});
