// 작성 관문의 케이스 모양 검사 — 11-09 규칙 리뷰에서 자주 걸린 형태(기다림 · 케이스 안 화면 요소 · 문구)를 이번에 바뀐 케이스에서 잡는다
// 리뷰 지적 1,128건 가운데 783건이 관문 검사가 없는 규칙에서 나왔다(PR #697). 코드 모양으로 보이는 것만 본다 — 문장과 코드의 뜻이 같은지(R12)는 못 본다

import { readFileSync } from 'node:fs';

import ts from 'typescript';

import { 낱말표, 정본 } from '../apps/admin/src/wordTable.fixture.js';

export type 모양갈래 = '기다림' | '화면 요소' | '문구';
export interface 모양지적 {
  갈래: 모양갈래;
  줄: number;
  글: string;
}

const 찾기 = new Set(['getByRole', 'getByText', 'getByTestId', 'getByLabel', 'getByPlaceholder', 'getByAltText', 'getByTitle', 'locator']);
const 조작 = new Set(['click', 'dblclick', 'fill', 'press', 'pressSequentially', 'type', 'check', 'uncheck', 'selectOption', 'setInputFiles', 'tap', 'hover', 'clear', 'goto']);
// 값을 안 기다리는 읽기 — `5-writing.md` R13 표 「아무것도 안 기다린다」
const 바로읽기 = new Set(['count', 'isVisible', 'isHidden', 'isEnabled', 'isDisabled', 'isChecked', 'allInnerTexts', 'allTextContents', 'isDisplayed']);
// Page Object 메서드는 이름에 「기다」 · 「때까지」를 넣어 기다림을 알린다(`키저장하고목록기다리기` · `댓글수가될때까지`).
// 주소 · 정해 둔 시간은 앵커가 아니다(R13 · K15) — 주소는 먼저 바뀌고 화면은 나중에 그려진다
const 앵커아님 = new Set(['waitForURL', 'waitForTimeout']);
const 기다림인가 = (이름: string): boolean => (이름.startsWith('waitFor') && !앵커아님.has(이름)) || 이름.includes('기다') || 이름.includes('때까지');

const 부른이름 = (n: ts.CallExpression): string | null => (ts.isPropertyAccessExpression(n.expression) ? n.expression.name.text : ts.isIdentifier(n.expression) ? n.expression.text : null);
const 받는쪽 = (n: ts.CallExpression, sf: ts.SourceFile): string | null => (ts.isPropertyAccessExpression(n.expression) ? n.expression.expression.getText(sf) : null);
const 줄번호 = (n: ts.Node, sf: ts.SourceFile): number => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
const 짧게 = (n: ts.Node, sf: ts.SourceFile): string => {
  const 글 = n.getText(sf).replace(/\s+/g, ' ');
  return 글.length > 80 ? `${글.slice(0, 77)}…` : 글;
};

function 부름들(n: ts.Node): ts.CallExpression[] {
  const 모음: ts.CallExpression[] = [];
  const 훑기 = (x: ts.Node): void => {
    if (ts.isCallExpression(x)) 모음.push(x);
    ts.forEachChild(x, 훑기);
  };
  훑기(n);
  return 모음;
}

const verify안인가 = (n: ts.Node): boolean => {
  for (let p = n.parent; p !== undefined; p = p.parent) if (ts.isCallExpression(p) && ts.isIdentifier(p.expression) && p.expression.text === 'verify') return true;
  return false;
};

/** 절차 하나의 기다림 — 조작 뒤 기다림 없이 바로 읽기 · 기다린 locator 를 그대로 판정 (R13) */
/** 절차 하나의 기다림 — 상태는 다음 절차로 이어진다(누르는 절차 · 확인하는 절차를 나눠 쓰는 형태) */
function 절차기다림(몸: ts.Block, sf: ts.SourceFile, 상태: { 조작뒤: boolean; 기다린: Set<string> }): 모양지적[] {
  const 지적: 모양지적[] = [];
  for (const 문 of 몸.statements) {
    const 부름 = 부름들(문);
    const 기다림 = 부름.some((c) => 기다림인가(부른이름(c) ?? ''));
    const 읽기 = 부름.filter((c) => 바로읽기.has(부른이름(c) ?? ''));
    const 짚은 = new Set<ts.CallExpression>();
    if (상태.조작뒤 && !기다림 && 읽기[0] !== undefined) {
      지적.push({ 갈래: '기다림', 줄: 줄번호(읽기[0], sf), 글: `「${짧게(읽기[0], sf)}」 — 조작 뒤 기다림 없이 바로 읽는다. 바뀔 값으로 waitFor 를 먼저 둔다(R13)` });
      짚은.add(읽기[0]);
      상태.조작뒤 = false;
    }
    for (const c of 읽기) {
      const 쪽 = 받는쪽(c, sf);
      if (!짚은.has(c) && 쪽 !== null && 상태.기다린.has(쪽) && verify안인가(c))
        지적.push({ 갈래: '기다림', 줄: 줄번호(c, sf), 글: `「${짧게(c, sf)}」 — 기다린 그 요소를 그대로 판정한다. 뜨는 것 자체가 판정이면 waitFor({ timeout: 10_000 }).then(() => true, () => false) 값을 판정한다(R13)` });
    }
    const 조작함 = 부름.some((c) => 조작.has(부른이름(c) ?? '') && 받는쪽(c, sf) !== null);
    // 조작 뒤에는 앞서 기다린 것이 다시 바뀔 수 있어 「기다린 그 요소」가 아니다
    if (조작함) 상태.기다린.clear();
    for (const c of 부름) if (기다림인가(부른이름(c) ?? '') && 받는쪽(c, sf) !== null) 상태.기다린.add(받는쪽(c, sf) as string);
    if (기다림) 상태.조작뒤 = false;
    else if (조작함) 상태.조작뒤 = true;
  }
  return 지적;
}

/** 케이스 파일의 코드 모양 — 절차마다 기다림, 파일 전체의 화면 요소 찾기 */
export function 코드모양(sf: ts.SourceFile): 모양지적[] {
  const 지적: 모양지적[] = [];
  const 상태 = { 조작뒤: false, 기다린: new Set<string>() };
  const 훑기 = (n: ts.Node): void => {
    if (ts.isCallExpression(n)) {
      const 이름 = 부른이름(n);
      const 쪽 = 받는쪽(n, sf);
      const 함수 = n.arguments[1];
      if (이름 === 'step' && 쪽 === 'test' && 함수 !== undefined && (ts.isArrowFunction(함수) || ts.isFunctionExpression(함수)) && ts.isBlock(함수.body)) 지적.push(...절차기다림(함수.body, sf, 상태));
      if (쪽 !== null && ((이름 !== null && 찾기.has(이름)) || (이름 === 'goto' && 쪽 === 'page')))
        지적.push({ 갈래: '화면 요소', 줄: 줄번호(n, sf), 글: `「${짧게(n, sf)}」 — 화면 요소 찾기 · 화면 주소는 Page Object 에 둔다(4-selector.md)` });
    }
    ts.forEachChild(n, 훑기);
  };
  훑기(sf);
  return 지적.sort((a, b) => a.줄 - b.줄);
}

// 기능 케이스 Summary 는 「<조작> 시 <결과>」 (`wording.md` 「자리마다 형태」 · 2026-12-01 사용자 개조식)
// 숫자 뒤 「3 시」는 시각이라 조건이 아니다. 「~ 시,」도 조건이다
const 조건 = /(?<![0-9])\s시[\s,]/u;
// 「~하면 · ~되면 · ~으면 · ~르면 · ~리면 · ~이면」 — 서술형 조건이다. 「라면 · 후면 · 가면」처럼 「면」으로 끝나는 명사는 앞 글자로 거른다
// ponytail: 「열면 · 가면(가다)」처럼 위에 없는 동사 조건은 못 잡는다. 케이스에 잦으면 동사 끝을 더한다
const 서술조건 = /[하되으르리이]면[\s,]/u;
// 받침 번호 — 한글 음절의 종성(0 은 받침 없음 · 4 ㄴ · 18 ㅄ · 20 ㅆ)
const 받침 = (글자: string | undefined): number => (글자 !== undefined && 글자 >= '가' && 글자 <= '힣' ? (글자.charCodeAt(0) - 0xac00) % 28 : -1);
// 사전 조건 · 절차는 개조식이라 명사로 끝난다. 「~ㄴ다 · ~있다 · ~없다 · ~했다」나 해요체로 끝나면 서술형이다.
// 「바다 · 필요 · 중요」처럼 받침 없는 앞 글자의 「다 · 요」는 명사라 넘긴다. 화면 글자로 끝나면 끝이 ] · " 라 걸리지 않는다
const 서술끝 = (문장: string): boolean => {
  const 글 = 문장.trim().replace(/\.$/u, '');
  if (/(?:[어아여해돼워와줘봐세에]|[가-힣]이에)요$/u.test(글)) return true;
  return 글.endsWith('다') && [4, 18, 20].includes(받침(글.at(-2)));
};
// Summary · 기대 결과는 현재형 서술(「~이 노출된다」)로 끝난다 — 과거형 · 「~해야 한다」는 아니다 (2026-12-01 사용자)
const 서술로끝남 = /다\.?$/u;
// 과거형은 「다」 앞 글자의 받침이 ㅆ(「졌다 · 닫혔다 · 떴다」 모두)
const 과거나당위 = (문장: string): boolean => {
  const 글 = 문장.trim().replace(/\.$/u, '');
  return (글.endsWith('다') && 받침(글.at(-2)) === 20 && !글.endsWith('있다')) || /야 한다$/u.test(글);
};
// 대상과 값이 없는 결과 — 무엇이 어떻게 보이는지 적는다 (`wording.md` 「자리마다 형태」 결과)
const 흐린결과 = /(?<![가-힣])정상(?:적으로)?\s?(?:동작|작동|노출|표시|처리|진행|출력)/u;
// 확인할 것은 기대 결과에 쓴다 — 절차는 동작이다
const 확인뿐절차 = /확인(?:한다|함)?\.?$/u;
// 사람이 기억하는 일 · 할 수 있는 일은 다음 실행이 다시 만들 수 없는 전제다 (`wording.md` 「자리마다 형태」 precondition)
const 상태아닌전제 = /(?:알고 있다|알 수 있다|기억한다|기억하고 있다|기억해 둔다|기억|비교할 수 있다|견줄 수 있다|비교 가능)\.?$/u;
// 표 · 기획서를 가리키기만 하면 무엇을 기대하는지 문장에 없다 — 비교한 값을 적는다 (`wording.md` 「결과에 실제 값」)
const 값없는결과 = /(?<![가-힣])(?:표|기획서|문서|설정)(?: 값|의 값)?(?:[와과] (?:같다|같음|맞다|맞음|일치(?:한다|함)?)|대로(?:다|임)?)(?![가-힣])/u;

let 단어줄: ReturnType<typeof 낱말표> | undefined;
/** docs/WORDS.md §3 · §4 — 처음 쓸 때 한 번 읽는다 */
// §4 는 케이스 문장 형태(개조식 · "~된다")에만 거는 동작 · 결과 단어다 — 기획서 문장 검사(authoring-words.ts)는 §3 만 쓴다
const 케이스단어 = () => {
  if (단어줄 === undefined) {
    const 글 = readFileSync(정본, 'utf8');
    단어줄 = [...낱말표(글, '3. 케이스 문장 단어'), ...낱말표(글, '4. 케이스 문장 동작 · 결과 단어')];
  }
  return 단어줄;
};

/**
 * 케이스 문구 (`wording.md` 「자리마다 형태」) — 개조식 · 화면 글자는 [ ] 와 " " · 전제는 다시 만들 수 있는 상태 · 결과에 실제 값 · WORDS.md §3 단어.
 * 기능 케이스는 더해서 Summary 가 「<조작> 시 <결과>」, 판정 문장은 결과만이다. 종류 글자가 없는 옛 번호는 UI 인지 몰라 기능 쪽을 안 본다
 */
export function 문구모양(c: { tcId: string; name: string | null; 전제: readonly string[]; 절차: readonly string[]; 판정: readonly string[] }): 모양지적[] {
  const 지적: 모양지적[] = [];
  const 문구 = (글: string) => 지적.push({ 갈래: '문구', 줄: 0, 글 });
  const 전부 = [...new Set([c.name ?? '', ...c.전제, ...c.절차, ...c.판정])].filter((x) => x !== '');
  for (const 문장 of 전부) {
    if (/[「」]/u.test(문장)) 문구(`「${문장}」 — 화면 글자는 [ ](버튼 · 메뉴 · 탭 · 팝업 · 화면 이름) 와 " "(문구) 로 감싼다`);
    if (서술조건.test(문장)) 문구(`「${문장}」 — 「~하면」 대신 「~ 시」로 쓴다`);
    for (const z of 케이스단어()) if (z.무늬.test(문장)) 문구(`「${문장}」 — 쓰는 말: 「${z.쓰는말.replace(/\s*\(.*\)$/u, '')}」(docs/WORDS.md §3 · §4)`);
  }
  for (const 문장 of new Set([...c.전제, ...c.절차])) if (서술끝(문장)) 문구(`「${문장}」 — 사전 조건 · 절차는 개조식으로 쓴다(「메인 메뉴 화면」 · 「[빠른시작] 버튼 선택」)`);
  const 버튼반응 = (c.name ?? '').trim().endsWith('버튼 반응');
  for (const 문장 of new Set([...(버튼반응 ? [] : [c.name ?? '']), ...c.판정].filter((x) => x !== '')))
    if (!서술로끝남.test(문장.trim()) || 과거나당위(문장)) 문구(`「${문장}」 — Summary · 기대 결과는 현재형 「~된다」로 끝낸다(「[인원수 선택] 팝업이 노출된다」)`);
  for (const 문장 of new Set(c.전제)) if (상태아닌전제.test(문장.trim())) 문구(`전제 「${문장}」 — 다시 만들 수 있는 상태로 쓴다(「~ 화면」 · 「~ 로그인 상태」)`);
  // R16 준비 「확인」 절차(`5-writing.md`)는 조작 앞에 서서 넘긴다 — 케이스가 확인으로 끝나면 시험한 동작이 없다
  const 끝절차 = c.절차.at(-1);
  for (const 문장 of 끝절차 === undefined ? [] : [끝절차]) if (확인뿐절차.test(문장.trim())) 문구(`절차 「${문장}」 — 절차는 동작이다. 확인할 것은 기대 결과에 쓴다(보기만 하는 케이스는 「<화면> 진입」)`);
  for (const 문장 of new Set([c.name ?? '', ...c.판정])) if (흐린결과.test(문장)) 문구(`「${문장}」 — 무엇이 어떻게 되는지 대상과 값을 적는다(「[인원수 선택] 팝업이 노출된다」)`);
  for (const 문장 of new Set(c.판정)) if (값없는결과.test(문장)) 문구(`「${문장}」 — 비교한 값을 문장에 적는다(「둘째 맵 길이 2개 표시된다」)`);
  if (!/^[^-]+-FN-(?:[A-Z][A-Z0-9]{1,7}-)?\d{3}$/.test(c.tcId) || c.name === null) return 지적;
  if (!버튼반응 && !조건.test(c.name)) 문구(`name 「${c.name}」 — 기능 케이스 Summary 는 「<조작> 시 <결과>」 형태다`);
  for (const 문장 of new Set(c.판정)) if (조건.test(문장)) 문구(`「${문장}」 — 판정 문장은 결과만 쓴다. 조작은 절차 제목과 name 에 있다`);
  return 지적;
}

/** 관문 줄 — `볼` 이 있으면 그 tcId 만(이번 작성이 바꾼 케이스). 앞 작성의 케이스는 이번 요청 밖이라 고치게 하지 않는다 */
export function 모양확인들(케이스들: readonly { tcId: string; 모양: readonly 모양지적[] }[], 볼?: ReadonlySet<string>): string[] {
  return 케이스들.filter((c) => 볼 === undefined || 볼.has(c.tcId)).flatMap((c) => c.모양.map((x) => `${c.tcId} ${x.줄 > 0 ? `${x.줄}줄 ` : ''}[${x.갈래}] ${x.글}`));
}
