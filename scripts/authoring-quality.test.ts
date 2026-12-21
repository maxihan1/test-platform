// 케이스 품질 숫자 검사 — 판정 수 · 전제 확인 · 공용 부품 밖 CSS/XPath · 여러 파일에 따로 만든 도우미
import { describe, expect, it } from 'vitest';

import { 구간, 절차, 프로시저글 } from '../apps/admin/src/catalog/procedure-fixture.js';
import { 품질숫자, 품질줄 } from './authoring-quality.js';

const 케이스 = (몸: string) => `import { defineCase } from '@platform/kit';\n${몸}\n`;

describe('품질 숫자 (작성 §3.6 · 2026-10-03 — 나눠 쓴 뒤 품질을 숫자로 비교한다)', () => {
  it('케이스 수 · 판정 평균 · 전제 확인 비율을 센다', () => {
    const 숫자 = 품질숫자([
      { 경로: 'tests/mkt/MKT-FN-001.spec.ts', 글: 케이스("precondition: ['로그인해 있다'],\nawait verify('a', 1, 1, { blocker: true });\nawait verify('b', 1, 1);") },
      { 경로: 'tests/mkt/MKT-FN-002.spec.ts', 글: 케이스("precondition: ['장바구니에 상품이 있다'],\nawait verify('c', 1, 1);") },
      { 경로: 'tests/mkt/pages/home.page.ts', 글: "verify('페이지 안의 것은 세지 않는다')" },
    ]);
    expect(숫자).toMatchObject({ 케이스: 2, 판정평균: 1.5, 전제확인비율: 0.5 });
  });

  it('전제가 비회원 · 로그아웃 상태뿐인 케이스는 준비가 없어 전제 확인 비율에서 뺀다 (2026-10-04 · MKT 11211 은 55% 중 95건이 「비회원이다」뿐이었다)', () => {
    const 숫자 = 품질숫자([
      { 경로: 'tests/mkt/MKT-FN-001.spec.ts', 글: 케이스("precondition: ['비회원이다'],\nawait verify('a', 1, 1);") },
      { 경로: 'tests/mkt/MKT-FN-002.spec.ts', 글: 케이스("precondition: ['로그아웃 상태다'],\nawait verify('a', 1, 1, { blocker: true });") },
      { 경로: 'tests/mkt/MKT-FN-003.spec.ts', 글: 케이스("precondition: [\n    '홈 화면이 열려 있다',\n    '비회원이다',\n  ],\nawait verify('a', 1, 1, { blocker: true });") },
      { 경로: 'tests/mkt/MKT-UI-001.spec.ts', 글: 케이스("await verify('a', 1, 1);") },
    ]);
    expect(숫자).toMatchObject({ 케이스: 4, 준비없음: 3, 전제확인비율: 1 });
  });

  it('전제 글 안의 `]` · 다른 따옴표에 잘리지 않고, 목록이 아닌 전제(상수)는 준비가 있는 것으로 본다', () => {
    const 숫자 = 품질숫자([
      { 경로: 'tests/mkt/MKT-FN-001.spec.ts', 글: 케이스("precondition: ['[500] 응답을 돌려주게 해 두었다'],\nawait verify('a', 1, 1, { blocker: true });") },
      { 경로: 'tests/mkt/MKT-FN-002.spec.ts', 글: 케이스("precondition: [\"관리자 'admin' 으로 로그인해 있다\"],\nawait verify('a', 1, 1);") },
      { 경로: 'tests/mkt/MKT-FN-003.spec.ts', 글: 케이스("precondition: 공통전제,\nawait verify('a', 1, 1, { blocker: true });") },
    ]);
    expect(숫자).toMatchObject({ 준비없음: 0, 전제확인비율: 2 / 3 });
  });

  it('공용 부품(components · helpers) 밖의 CSS · XPath locator 만 센다', () => {
    const 숫자 = 품질숫자([
      { 경로: 'tests/mkt/pages/home.page.ts', 글: "page.locator('.toast'); page.locator(\"#modal\"); page.locator('//div'); page.getByRole('button')" },
      { 경로: 'tests/mkt/components/toast.component.ts', 글: "page.locator('.toast')" },
      { 경로: 'tests/mkt/helpers/login.helper.ts', 글: "page.locator('#login')" },
      { 경로: 'tests/mkt/MKT-FN-001.spec.ts', 글: 케이스("page.locator('[data-x]'); page.locator('css=a'); page.locator('xpath=//a')") },
    ]);
    expect(숫자.밖CSS).toBe(6);
  });

  it('testid 로 찾는 것은 CSS 로 세지 않는다 — locator 1순위다', () => {
    expect(품질숫자([{ 경로: 'tests/mkt/pages/a.page.ts', 글: "page.locator('[data-testid=\"x\"]')" }]).밖CSS).toBe(0);
  });

  it('둘 이상의 케이스 파일에 같은 이름으로 만든 도우미를 센다 — 묶음마다 따로 만든 흔적', () => {
    const 숫자 = 품질숫자([
      { 경로: 'tests/mkt/MKT-FN-001.spec.ts', 글: 케이스('async function 가입한다(request) {}\nconst 탈퇴로치운다 = async () => {};') },
      { 경로: 'tests/mkt/MKT-FN-002.spec.ts', 글: 케이스('async function 가입한다(request, 아이디) {}') },
      { 경로: 'tests/mkt/MKT-FN-003.spec.ts', 글: 케이스('const 탈퇴로치운다 = async () => {};\nfunction 혼자쓴다() {}') },
    ]);
    expect(숫자.겹친도우미).toEqual(['가입한다', '탈퇴로치운다']);
  });

  it('도우미 파일끼리 · 도우미와 케이스 사이에 같은 이름 함수도 센다 — 보조 넷의 임시 도우미를 파일 넷으로 옮겨 상점사기가 두 파일에 있어도 0개였다 (GAME-F2-16 · PR #442)', () => {
    const 숫자 = 품질숫자([
      { 경로: 'tests/ash/helpers/world.helper.ts', 글: 'async function 읽기<T>(res: R): Promise<T> {}\nexport async function 상점사기(admin) {}' },
      { 경로: 'tests/ash/helpers/shop.helper.ts', 글: 'async function 읽기<T>(res: R): Promise<T> {}\nexport async function 상점사기(admin, 수량) {}\nexport const 개수 = (가방) => 0;' },
      { 경로: 'tests/ash/ASH-FN-001.spec.ts', 글: 케이스('const 개수 = (가방) => 1;') },
      { 경로: 'tests/ash/pages/shop.page.ts', 글: 'export class 상점 {\n  async 상점사기() {}\n}' },
      { 경로: 'tests/ash/helpers/draft-shop.helper.ts', 글: 'export async function 개수(admin) {}' },
      { 경로: 'tests/ash/helpers/a.helper.ts', 글: 'export async function 본문<T extends Record<string, unknown>>(res) {}\nexport const 모양 = <T>(값: T) => 값;' },
      { 경로: 'tests/ash/helpers/b.helper.ts', 글: 'async function 본문<T extends Record<string, unknown>>(res) {}\nconst 모양 = async <T>(값: T) => 값;' },
    ]);
    expect(숫자.겹친도우미).toEqual(['개수', '모양', '본문', '상점사기', '읽기']);
  });

  it('한 줄로 — PR 본문 작성 요약 머리에 싣는다', () => {
    const 줄 = 품질줄({ 케이스: 141, 프로시저: 0, 판정평균: 3.81, 전제확인비율: 0.496, 준비없음: 40, 밖CSS: 105, 겹친도우미: ['가입한다', '치운다'] });
    expect(줄).toBe('품질 숫자: 케이스 141 · 판정 평균 3.8 · 전제 확인 50%(준비 없는 케이스 40 제외) · 공용 부품 밖 CSS·XPath 105 · 여러 파일에 따로 만든 도우미 2개(가입한다 · 치운다)');
    expect(품질줄({ 케이스: 12, 프로시저: 3, 판정평균: 1, 전제확인비율: 1, 준비없음: 0, 밖CSS: 0, 겹친도우미: [] })).toMatch(/^품질 숫자: 케이스 12\(프로시저 3개\) · /);
  });

  it('프로시저 파일은 케이스마다 센다 — 판정은 그 케이스 구간의 verify, 전제 확인은 그 케이스의 준비 구간까지, 전제는 프로시저 것도 본다 (작성 §3.6 「★ 테스트 프로시저 작성」)', () => {
    const 본문 =
      절차('글쓰기 화면을 연다', ` await verify('글쓰기 화면이 보인다', true, true, { blocker: true }); `) +
      구간('본문없음', '본문을 비운다', ` await verify('게시 버튼이 꺼진다', true, true); await verify('안내가 보인다', true, true); `) +
      구간('글자수초과', '본문에 501자를 넣는다', ` await verify('글자 수 초과 안내가 보인다', true, true); `) +
      구간('게시확인', '게시를 누른다', ` await verify('타임라인에 글이 보인다', true, true); `);
    const 숫자 = 품질숫자([
      { 경로: 'tests/xq/XQ-TP-001.spec.ts', 글: 프로시저글(본문) },
      { 경로: 'tests/xq/XQ-FN-201.spec.ts', 글: 케이스("precondition: ['비회원이다'],\nawait verify('a', 1, 1);") },
    ]);
    // 첫 케이스만 준비 구간에 blocker 확인이 있다 — 프로시저 전제(로그인)가 있어 셋 다 준비가 있는 케이스다
    expect(숫자).toMatchObject({ 케이스: 4, 프로시저: 1, 판정평균: 5 / 4, 준비없음: 1, 전제확인비율: 1 / 3 });
  });

  it('케이스가 없으면 평균 · 비율은 0', () => {
    expect(품질숫자([])).toMatchObject({ 케이스: 0, 판정평균: 0, 전제확인비율: 0 });
  });
});
