// 게임 빠른 검사의 가림 기다리기 짚기. 로딩 화면 · 떠 있는 창 기다리기를 kit 가림이걷힐때까지 없이 만들었나, 가림을 본 게임인데 안 부르나 (도메인/게임 §3.10 "작성 — 한 바퀴" 6 · 2026-12-03 16139)

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';

import { 게임자료환경 } from './authoring-check-game.js';
import { kit에서가져온, 들었나, 반복인가, 부른이름 } from './authoring-check-game-walk.js';
import { 게임자리 } from './authoring-game.js';
import { 읽기 } from './authoring-held-apply.js';

const 줄 = (sf: ts.SourceFile, n: ts.Node) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
const 널 = (e: ts.Expression) => e.kind === ts.SyntaxKind.NullKeyword;
const 찾기든 = (e: ts.Node) => 들었나(e, (y) => ts.isCallExpression(y) && 부른이름(y) === 'find');
/** `find(…) !== null`. 찾아지는 동안 */
const 있는동안 = (조건: ts.Expression | undefined): boolean =>
  조건 !== undefined &&
  들었나(조건, (x) => ts.isBinaryExpression(x) && (x.operatorToken.kind === ts.SyntaxKind.ExclamationEqualsEqualsToken || x.operatorToken.kind === ts.SyntaxKind.ExclamationEqualsToken) && ((널(x.left) && 찾기든(x.right)) || (널(x.right) && 찾기든(x.left))));
/** 반복 몸통이 쉬기만 한다. 몸통에서 부르는 것이 하나 이상이고 모두 쉬기다 — 주소를 늘려 가며 세는 반복(`수 += 1`) · 누르며 닫는 반복 · 도우미를 부르는 반복은 아니다 */
const 쉬기만 = (몸: ts.Statement): boolean => {
  const 이름들: string[] = [];
  들었나(몸, (y) => (ts.isCallExpression(y) && 이름들.push(부른이름(y)), false));
  return 이름들.length > 0 && 이름들.every((n) => /쉬|sleep|delay|setTimeout|waitForTimeout/i.test(n));
};

/**
 * 가림 기다리기를 직접 만든 자리. blocksRaycasts 를 읽는 가림 확인, 찾아지는 동안 쉬기만 되풀이하는 반복.
 * 직접 만든 반복은 한도가 지나면 아무 말 없이 넘어가 가려진 채 누른다(2026-11-30 AIM-F2-01 · 정식 실행 21244). ponytail: 몸통 안 `if (… === null) break` 모양은 안 본다
 */
export function 가림직접자리(sf: ts.SourceFile): string[] {
  const 틀림 = new Map<number, string>();
  들었나(sf, (x) => {
    const 글 = ts.isStringLiteralLike(x) ? x.text : ts.isTemplateExpression(x) ? x.getText(sf) : '';
    if (글.includes('blocksRaycasts'))
      틀림.set(줄(sf, x), '가림 확인(blocksRaycasts)을 직접 읽는다. 로딩 화면 · 떠 있는 창은 kit `@platform/kit/parts` 의 가림이걷힐때까지(game, 가림 주소 목록, 한도)로 기다리고 서비스 도우미는 가림 주소 목록만 들고 있는다');
    if (반복인가(x) && 있는동안(ts.isForStatement(x) ? x.condition : ts.isWhileStatement(x) || ts.isDoStatement(x) ? x.expression : undefined) && 쉬기만((x as ts.IterationStatement).statement))
      틀림.set(줄(sf, x), '오브젝트가 사라질 때까지 쉬기만 되풀이하는 반복을 직접 만들었다. 한도가 지나도 말없이 넘어가 가려진 채 누른다. game.waitFor(주소, { gone: true }) 나, 로딩 화면 · 떠 있는 창이면 kit 가림이걷힐때까지로 기다린다');
    return false;
  });
  return [...틀림].map(([n, 글]) => `${n} — ${글}`);
}

/** 조작 도우미 기록의 가림 오류. control-cli 가 누를 자리를 다른 것이 가리면 그 경로를 단다(control-cli game.js click) */
const 가림오류 = /누를 자리 \([^)]*\) 를 (.+?) 가 덮고 있습니다/;

/** 학습 조작 기록에서 누를 자리를 가린 주소 → 횟수. 못 읽은 기록은 건너뛴다(한 판 기록이 깨져도 나머지로 본다) */
function 본가림(자료: string): Map<string, number> {
  const 수 = new Map<string, number>();
  const 자리 = join(자료, 게임자리.조작기록);
  if (!existsSync(자리)) return 수;
  for (const 이름 of readdirSync(자리).filter((n) => n.endsWith('.json'))) {
    let 오류: unknown;
    try {
      오류 = (JSON.parse(readFileSync(join(자리, 이름), 'utf8')) as { 오류?: unknown }).오류;
    } catch {
      continue;
    }
    const m = typeof 오류 === 'string' ? 가림오류.exec(오류) : null;
    if (m !== null) 수.set(m[1]!, (수.get(m[1]!) ?? 0) + 1);
  }
  return 수;
}

/**
 * 학습에서 가림에 막힌 게임은 케이스 폴더 어딘가에서 kit 가림이걷힐때까지를 불러야 한다. 가림 도우미는 앞 작성이 쓴 파일에 있을 수 있어 폴더 전체를 본다.
 * 주소마다 다 부르는지는 안 본다. 가린 것 가운데 어느 것이 로딩 화면 · 떠 있는 창인지는 게임마다 달라 AI 가 가른다(2026-12-03 16139 · 폴더에 0개라 장면이 바뀐 뒤 키 · 클릭 5건이 실패)
 */
export function 가림검사(트리: string, 경로들: readonly string[], env: NodeJS.ProcessEnv): { 이름: string; ok: boolean; 줄들: string[]; 머리: string } | null {
  const 자료 = env[게임자료환경];
  if (!자료) return null;
  const 가림 = 본가림(자료);
  if (가림.size === 0) return null;
  const 부르는파일 = 경로들.filter((p) => {
    if (!p.startsWith('tests/') || !p.endsWith('.ts') || !existsSync(join(트리, p))) return false;
    const sf = 읽기(readFileSync(join(트리, p), 'utf8'));
    const 이름들 = kit에서가져온(sf, new Set(['가림이걷힐때까지']));
    return 이름들.size > 0 && 들었나(sf, (x) => ts.isCallExpression(x) && ts.isIdentifier(x.expression) && 이름들.has(x.expression.text));
  });
  const 목록 = [...가림].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([주소, n]) => `${주소} ${n}번`).join(' · ') + (가림.size > 5 ? ` 외 ${가림.size - 5}곳` : '');
  return {
    이름: '가림 기다리기',
    ok: 부르는파일.length > 0,
    줄들:
      부르는파일.length > 0
        ? []
        : [`케이스 폴더 — 학습 조작 기록에서 누를 자리가 가려진 적이 있다(${목록}). 폴더에서 kit \`@platform/kit/parts\` 의 가림이걷힐때까지를 부르는 곳이 없다. 이 가운데 로딩 화면 · 떠 있는 창 주소를 서비스 도우미의 가림 주소 목록에 두고, 장면 · 화면이 바뀐 뒤 첫 키 · 클릭 전에 가림이걷힐때까지(game, 가림 주소 목록)를 부른다`],
    머리: `학습에서 가려진 주소 ${가림.size}곳 · 가림이걷힐때까지 부르는 파일 ${부르는파일.length}개`,
  };
}
