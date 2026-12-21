// 게임 케이스의 준비 함수(setupCall) 검사 — 게임 배우기 · 케이스 작성이 실제로 불러 본 함수만 받는다 (도메인/게임 결정 37 · 사용자 11-30 "배운 준비 함수만" · 12-04 "배우기는 모든 수단")
// kit 은 준비 구간인지만 본다. 어느 함수를 불러 봤는지는 기록만 안다. 웨이브 넘기기(정보 모으기) · 함수 부르기(authoring-game-call) 기록과 확인된 상태 설정 행(맵)이 근거다
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';

import { 게임자료환경 } from './authoring-check-game.js';
import { 게임자리 } from './authoring-game.js';
import { 부름읽기 } from './authoring-game-info-args.js';
import { 맵읽기 } from './authoring-game-route-map.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';
import { 읽기 } from './authoring-held-apply.js';

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 까닭 = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** 상태 설정 행의 동작이 게임 함수 부르기 글(`/<주소>|<컴포넌트.메서드>[|<인자,…>]`)인가 — GM · 어드민 API 행과 가른다 */
export const 게임함수행인가 = (action: string): boolean => action.startsWith('/') && 부름읽기(action) !== null;

/**
 * 기록으로 불러 본 게임 함수 — `<주소>|<컴포넌트.메서드>[|<인자,…>]` (authoring-game-info-args.ts 부름글).
 * 웨이브 넘기기(정보 모으기)는 웨이브를 한 단계라도 넘긴(먹힌) 기록의 call 을, 돈 단계마다 실패한 함수(못한것 `<n>단계 <call>: …`)를 빼고 받는다 — 같이 넘긴 다른 함수가 먹혀 단계가 셌을 뿐 그 함수는 불러 본 것이 아니다.
 * 함수 부르기는 실패하지 않은 call 을 받는다(못한것 `<call>: …`). 웨이브 에는 웨이브 넘기기 부분만 따로 담는다(상태 설정 행 없이 kit 웨이브넘기기 부품이 부른다). 기록 폴더가 없으면 빈 목록이고, 못 읽은 기록은 못읽음에 이름과 이유를 남긴다
 */
export function 불러본함수(자료: string): { 배운: string[]; 웨이브: string[]; 못읽음: string[] } {
  const 배운 = new Set<string>();
  const 웨이브 = new Set<string>();
  const 못읽음: string[] = [];
  const 폴더 = join(자료, 게임자리.조작기록);
  const 이름들 = existsSync(폴더) ? readdirSync(폴더).filter((x) => /^\d{17}-.+\.json$/.test(x)) : [];
  for (const x of 이름들) {
    let 몸: Record<string, unknown>;
    try {
      몸 = 객체(JSON.parse(readFileSync(join(폴더, x), 'utf8')));
    } catch (e) {
      못읽음.push(`${게임자리.조작기록}/${x}: ${까닭(e)}`);
      continue;
    }
    if (!Array.isArray(몸.call)) continue;
    const 못한것 = Array.isArray(몸.못한것) ? 몸.못한것.filter((v): v is string => typeof v === 'string') : [];
    const 부른것 = 몸.call.filter((c): c is string => typeof c === 'string');
    if (몸.함수 === '함수부르기') {
      for (const c of 부른것) if (!못한것.some((v) => v.startsWith(`${c}: `))) 배운.add(c);
      continue;
    }
    const 모음 = 객체(객체(몸.값).정보모으기);
    if (몸.함수 !== '정보모으기' || typeof 모음.단계 !== 'number' || 모음.단계 <= 0) continue;
    const 돈단계 = typeof 모음.돈단계 === 'number' ? 모음.돈단계 : 모음.단계;
    for (const c of 부른것) {
      const 실패 = 못한것.filter((v) => /^\d+단계 /.test(v) && v.replace(/^\d+단계 /, '').startsWith(`${c}: `)).length;
      if (실패 < 돈단계) {
        배운.add(c);
        웨이브.add(c);
      }
    }
  }
  return { 배운: [...배운], 웨이브: [...웨이브], 못읽음 };
}

/**
 * 케이스 setupCall 의 근거 — 기록으로 불러 본 함수(위)와 받은 맵(game-route.txt)의 확인된 게임 함수 상태 설정 행(앞 작성이 불러 보고 남긴 행).
 * 이번 작성이 적은 행(game-route.json)은 근거가 아니다 — 기록 없이 행만 적어 검사를 지나지 않게(이번 행은 위 기록이 근거다)
 */
export function 배운준비함수(자료: string): { 배운: string[]; 못읽음: string[] } {
  const r = 불러본함수(자료);
  const 받은 = 맵읽기(안전히읽기(자료, 게임자리.맵, 4_000_000) ?? '').filter((x) => x.kind === 'SETUP' && x.status === 'OK' && 게임함수행인가(x.action)).map((x) => x.action);
  return { 배운: [...new Set([...받은, ...r.배운])], 못읽음: r.못읽음 };
}

const 줄 = (sf: ts.SourceFile, n: ts.Node): number => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;

/**
 * 파일들의 setupCall 가운데 불러 본 주소 · 함수가 아닌 것. 인자는 단계마다 다를 수 있어 안 비교한다. 주소에 `|` 가 들 수 있어 기록 글을 가르지 않고 앞부분으로 맞춘다.
 * `x.setupCall('주소', '함수')` 로 부르지 않은 것(꺼내 담기 · 대괄호 · 함수째 넘기기)은 무엇을 부르는지 못 봐서 걸린다
 */
export function 준비함수틀림(파일들: readonly { 경로: string; 글: string }[], 배운: readonly string[]): string[] {
  const 틀림: string[] = [];
  for (const f of 파일들) {
    if (!f.글.includes('setupCall')) continue;
    const sf = 읽기(f.글);
    const 형태틀림 = (n: ts.Node): void => {
      틀림.push(`${f.경로}:${줄(sf, n)} — setupCall 은 game.setupCall('<주소>', '<컴포넌트.메서드>') 처럼 바로 부른다(꺼내 담기 · 대괄호 · 함수째 넘기기면 무엇을 부르는지 못 본다)`);
    };
    const 걷기 = (n: ts.Node): void => {
      if (ts.isPropertyAccessExpression(n) && n.name.text === 'setupCall') {
        const 부름 = n.parent;
        if (!ts.isCallExpression(부름) || 부름.expression !== n) {
          형태틀림(n);
        } else {
          const [주소, 함수] = 부름.arguments;
          if (주소 === undefined || 함수 === undefined || !ts.isStringLiteralLike(주소) || !ts.isStringLiteralLike(함수)) {
            틀림.push(`${f.경로}:${줄(sf, n)} — setupCall 의 주소 · 함수는 글자 리터럴로 적는다(변수 · 식이면 불러 본 함수인지 못 본다)`);
          } else {
            const 열쇠 = `${주소.text}|${함수.text}`;
            if (!배운.some((c) => c === 열쇠 || c.startsWith(`${열쇠}|`))) {
              틀림.push(`${f.경로}:${줄(sf, n)} — setupCall 로 부른 ${열쇠} 는 게임 배우기 · 케이스 작성이 불러 본 함수가 아니다(웨이브 넘기기 · 함수 부르기 기록 · 확인된 상태 설정 행). 먼저 npx tsx scripts/authoring-game-call.ts 로 불러 본다. 불러 본 것: ${배운.length === 0 ? '없음' : 배운.join(' · ')}`);
            }
          }
        }
      } else if (ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression) && n.argumentExpression.text === 'setupCall') {
        형태틀림(n);
      } else if (ts.isBindingElement(n) && (n.propertyName ?? n.name).getText(sf) === 'setupCall') {
        형태틀림(n);
      }
      ts.forEachChild(n, 걷기);
    };
    걷기(sf);
  }
  return 틀림;
}

/** 빠른 검사가 부른다 — 게임 작성이 아니거나 setupCall 을 쓴 파일이 없으면 null */
export function 준비함수검사(트리: string, 경로들: readonly string[], env: NodeJS.ProcessEnv): { 이름: string; ok: boolean; 줄들: string[]; 머리: string } | null {
  const 자료 = env[게임자료환경];
  if (!자료) return null;
  const 파일들 = 경로들.filter((p) => p.startsWith('tests/') && p.endsWith('.ts') && existsSync(join(트리, p))).map((p) => ({ 경로: p, 글: readFileSync(join(트리, p), 'utf8') }));
  if (!파일들.some((f) => f.글.includes('setupCall'))) return null;
  const { 배운, 못읽음 } = 배운준비함수(자료);
  const 틀림 = 준비함수틀림(파일들, 배운);
  return { 이름: '준비 함수는 배운 것만', ok: 틀림.length === 0, 줄들: [...틀림, ...못읽음.map((x) => `불러 본 기록을 못 읽었다 — ${x}`)], 머리: `불러 본 게임 함수 ${배운.length}개` };
}
