// 케이스 모양 검사 — 기다림 · 케이스 안 화면 요소 · 문구 꼴 (PR #697)
import { describe, expect, it } from 'vitest';

import { 모양확인들, 문구모양, 코드모양 } from './authoring-case-shape.js';
import { 읽기 } from './authoring-held-apply.js';

const 절차 = (몸: string): string => `test(spec, async ({ page }) => {\n  await test.step('누른다', async () => {\n${몸}\n  });\n});\n`;
const 갈래들 = (글: string) => 코드모양(읽기(글)).map((x) => x.갈래);

describe('코드모양 — 기다림', () => {
  it('누른 뒤 기다림 없이 isVisible 을 읽으면 짚는다', () => {
    expect(갈래들(절차(`    await 상세.질문('배송').click();\n    await verify('누르면 답이 보인다', await 상세.답변('2~3일').isVisible(), true);`))).toEqual(['기다림']);
  });

  it('누른 뒤 waitFor · 「때까지」 메서드로 기다리면 넘긴다', () => {
    expect(갈래들(절차(`    await 상세.삭제.click();\n    await 상세.댓글수가될때까지(1);\n    await verify('지우면 안내가 보인다', await 상세.안내.isVisible(), true);`))).toEqual([]);
  });

  it('기다린 그 요소를 verify 에서 isVisible 로 다시 판정하면 짚는다', () => {
    expect(갈래들(절차(`    await 장바구니.담기.click();\n    await 알림.토스트.waitFor();\n    await verify('담으면 토스트가 뜬다', await 알림.토스트.isVisible(), true);`))).toEqual(['기다림']);
  });

  it('waitForURL · waitForTimeout 은 앵커로 치지 않는다', () => {
    expect(갈래들(절차(`    await 버튼.click();\n    await page.waitForURL('/cart');\n    await verify('누르면 세 줄이다', await 목록.count(), 3);`))).toEqual(['기다림']);
  });

  it('앞 절차에서 누르고 다음 절차 첫 줄에서 바로 읽으면 짚는다', () => {
    const 글 = `test(spec, async () => {\n  await test.step('삭제를 누른다', async () => {\n    await 상세.삭제.click();\n  });\n  await test.step('댓글 수를 확인한다', async () => {\n    await verify('댓글이 0 건이다', await 상세.댓글들.count(), 0);\n  });\n});\n`;
    expect(갈래들(글)).toEqual(['기다림']);
  });

  it('기다린 뒤 다시 누르고 읽으면 한 줄만 짚는다 — 「기다린 그 요소」가 아니다', () => {
    expect(갈래들(절차(`    await 알림.토스트.waitFor();\n    await 닫기.click();\n    await verify('닫으면 토스트가 사라진다', await 알림.토스트.isVisible(), false);`))).toEqual(['기다림']);
  });

  it('앱의 waitForDisplayed 뒤 같은 요소의 isDisplayed 를 판정하면 짚는다', () => {
    expect(갈래들(절차(`    await 안내.waitForDisplayed({ timeout: 10_000 });\n    await verify('안내가 뜬다', await 안내.isDisplayed(), true);`))).toEqual(['기다림']);
  });

  it('기다린 결과를 값으로 바꿔 판정하면 넘긴다', () => {
    expect(
      갈래들(절차(`    await 장바구니.담기.click();\n    const 떴다 = await 알림.토스트.waitFor({ timeout: 10_000 }).then(() => true, () => false);\n    await verify('담으면 토스트가 뜬다', 떴다, true);`)),
    ).toEqual([]);
  });
});

describe('코드모양 — 화면 요소', () => {
  it('케이스 파일 안 getBy · page.goto 를 짚고 Page Object 메서드는 넘긴다', () => {
    const 글 = 절차(`    await page.goto('/board');\n    await 줄.getByRole('button', { name: '수정' }).click();\n    await 게시판.글쓰기();`);
    expect(코드모양(읽기(글)).map((x) => [x.갈래, x.줄])).toEqual([
      ['화면 요소', 3],
      ['화면 요소', 4],
    ]);
  });
});

describe('문구모양', () => {
  const 판정 = (name: string, 판정: string[], tcId = 'ASA-FN-002', 전제: string[] = [], 절차: string[] = []) => 문구모양({ tcId, name, 전제, 절차, 판정 }).map((x) => x.글.split(' — ')[0]);

  it('사전 조건 · 절차는 개조식, Summary · 기대 결과는 「~된다」인 케이스는 넘긴다', () => {
    expect(판정('메인 메뉴 [빠른시작] 버튼 선택 시 [인원수 선택] 팝업이 노출된다', ['[인원수 선택] 팝업이 노출된다'], 'CGP-FN-708', ['메인 메뉴 화면'], ['[빠른시작] 버튼 선택'])).toEqual([]);
    expect(판정('로그인 화면에 "아이디를 입력해 주세요" 문구가 노출된다', ['"아이디를 입력해 주세요" 문구가 노출된다'], 'MKT-UI-003', ['비회원 상태'], ['로그인 화면 진입'])).toEqual([]);
    expect(판정('메인 메뉴 버튼 반응', ['[인원수 선택] 팝업이 노출된다'], 'CGP-FN-709', ['메인 메뉴 화면'], ['[빠른시작] 버튼 선택'])).toEqual([]);
  });

  it('기능 케이스 Summary 에 「 시 」가 없으면 짚는다', () => {
    expect(판정('[인기글] 화면 목록에 글 5건이 표시된다', [])).toEqual(['name 「[인기글] 화면 목록에 글 5건이 표시된다」']);
    expect(판정('[인기글] 메뉴 선택 시 글 5건이 표시된다', [])).toEqual([]);
  });

  it('사전 조건 · 절차의 서술형 끝과 어디서든 「~하면」을 짚는다 — 화면 글자로 끝나면 넘긴다', () => {
    expect(판정('[인기글] 메뉴 선택 시 글 5건이 표시된다', [], 'ASA-FN-002', ['로그인해 있다'], ['[인기글] 메뉴를 누른다', '검색 입력칸에 "가나다"'])).toEqual([
      '「로그인해 있다」',
      '「[인기글] 메뉴를 누른다」',
    ]);
    expect(판정('[인기글]에 들어가면 글 5건이 표시된다', [], 'ASA-UI-002')).toEqual(['「[인기글]에 들어가면 글 5건이 표시된다」']);
  });

  it('Summary · 기대 결과가 개조식 · 과거형 · 「~해야 한다」로 끝나면 짚는다', () => {
    expect(판정('[저장] 버튼 선택 시 저장 완료 팝업 노출', ['저장 완료 팝업 노출', '목록이 2건 표시됐다', '팝업이 노출되어야 한다'])).toEqual([
      '「[저장] 버튼 선택 시 저장 완료 팝업 노출」',
      '「저장 완료 팝업 노출」',
      '「목록이 2건 표시됐다」',
      '「팝업이 노출되어야 한다」',
    ]);
  });

  it('케이스 문장의 「」 를 짚는다', () => {
    expect(판정('메인 메뉴 「빠른시작」 버튼 선택 시 팝업이 노출된다', [], 'CGP-FN-708')).toEqual(['「메인 메뉴 「빠른시작」 버튼 선택 시 팝업이 노출된다」']);
  });

  it('흐린 결과와 확인뿐인 절차를 짚는다', () => {
    expect(판정('[저장] 버튼 선택 시 정상 동작한다', ['정상 노출된다', '저장 완료 팝업이 노출된다'], 'ASA-FN-002', [], ['장바구니 개수 확인', '[저장] 버튼 선택'])).toEqual([
      '절차 「장바구니 개수 확인」',
      '「[저장] 버튼 선택 시 정상 동작한다」',
      '「정상 노출된다」',
    ]);
  });

  it('갈래 글자가 없는 옛 번호는 Summary 의 「 시 」를 보지 않는다', () => {
    expect(판정('장바구니 화면에 [삭제] 버튼이 노출된다', [], 'MKT-004')).toEqual([]);
  });

  it('판정 문장이 조작을 다시 적으면 짚는다 — 결과만 쓴 문장은 넘긴다', () => {
    const name = '아이디 3자로 가입 요청 시 400 으로 거절된다';
    expect(판정(name, [name, '응답 코드가 400 으로 표시된다'])).toEqual([`「${name}」`]);
  });

  it('전제가 상태가 아니면 짚는다', () => {
    expect(판정('장바구니 화면에 [삭제] 버튼이 노출된다', [], 'MKU-UI-010', ['앞에서 든 무기 그림 기억', '레벨 1 과 레벨 2 비교 가능', '대상 서버 접근 가능 상태'])).toEqual([
      '전제 「앞에서 든 무기 그림 기억」',
      '전제 「레벨 1 과 레벨 2 비교 가능」',
    ]);
  });

  it('결과가 표 · 기획서를 가리키기만 하면 짚는다 — 실행 입력값의 기대값과 비교하는 문장은 넘긴다', () => {
    expect(판정('둘째 맵 출현 정보 진입 시 길이 2개 표시된다', ['둘째 맵 길 수가 웨이브 표와 일치한다', '응답 코드가 기대값과 일치한다', '피해 수치가 기획서대로다', '점수가 목표와 일치한다'])).toEqual([
      '「둘째 맵 길 수가 웨이브 표와 일치한다」',
      '「피해 수치가 기획서대로다」',
    ]);
  });

  it('WORDS.md §3 단어를 Summary · 전제 · 절차 · 판정에서 짚는다', () => {
    const 글 = 문구모양({ tcId: 'CGP-UI-001', name: '메인 메뉴 왼쪽 아래에 게임 판 번호 "v2.1.3" 이 노출된다', 전제: [], 절차: ['고양이 둘레 이동'], 판정: [] }).map((x) => x.글);
    expect(글).toEqual([
      '「메인 메뉴 왼쪽 아래에 게임 판 번호 "v2.1.3" 이 노출된다」 — 「버전」으로 쓴다(docs/WORDS.md §3)',
      '「고양이 둘레 이동」 — 「주변」으로 쓴다(docs/WORDS.md §3)',
    ]);
  });
});

describe('모양확인들', () => {
  it('볼 tcId 만 줄로 만든다 — 줄 번호가 없는 문구 지적은 줄을 빼고 적는다', () => {
    const 케이스들 = [
      { tcId: 'A-FN-001', 모양: [{ 갈래: '문구' as const, 줄: 0, 글: 'name 「x」 — y' }] },
      { tcId: 'A-FN-002', 모양: [{ 갈래: '기다림' as const, 줄: 7, 글: '「z」 — w' }] },
    ];
    expect(모양확인들(케이스들, new Set(['A-FN-002']))).toEqual(['A-FN-002 7줄 [기다림] 「z」 — w']);
    expect(모양확인들(케이스들)).toHaveLength(2);
  });
});
