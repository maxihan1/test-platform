// 게임 케이스의 준비 함수(setupCall) 검사 — 게임 배우기의 웨이브 넘기기(정보 모으기)가 실제로 불러 본 함수만 받는다 (도메인/게임 결정 37 · 사용자 11-30 「배운 준비 함수만」)
// kit 은 준비 구간인지만 본다. 어느 함수가 진행만 넘기는 함수인지는 배우기가 불러 본 기록만 안다 — 처치 · 값 바꾸기 치트를 준비라며 부르지 않게
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';

import { 게임자료환경 } from './authoring-check-game.js';
import { 게임자리 } from './authoring-game.js';
import { 읽기 } from './authoring-held-apply.js';

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** 웨이브를 한 단계라도 넘긴(먹힌) 정보 모으기 기록의 call — `<주소>|<컴포넌트.메서드>[|<인자,…>]` (authoring-game-info-args.ts 부름글) */
export function 배운준비함수(자료: string): string[] {
  const 폴더 = join(자료, 게임자리.조작기록);
  let 이름들: string[];
  try {
    이름들 = readdirSync(폴더).filter((x) => /^\d{17}-.+\.json$/.test(x));
  } catch {
    return [];
  }
  const 들 = new Set<string>();
  for (const x of 이름들) {
    let 몸: Record<string, unknown>;
    try {
      몸 = 객체(JSON.parse(readFileSync(join(폴더, x), 'utf8')));
    } catch {
      continue;
    }
    const 단계 = 객체(객체(몸.값).정보모으기).단계;
    if (몸.함수 !== '정보모으기' || typeof 단계 !== 'number' || 단계 <= 0 || !Array.isArray(몸.call)) continue;
    for (const c of 몸.call) if (typeof c === 'string') 들.add(c);
  }
  return [...들];
}

/** 파일들의 setupCall 가운데 불러 본 주소 · 함수가 아닌 것 — 인자는 단계마다 다를 수 있어 안 견준다. 주소에 `|` 가 들 수 있어 기록 글을 가르지 않고 앞부분으로 맞춘다 */
export function 준비함수틀림(파일들: readonly { 경로: string; 글: string }[], 배운: readonly string[]): string[] {
  const 틀림: string[] = [];
  for (const f of 파일들) {
    if (!f.글.includes('setupCall')) continue;
    const sf = 읽기(f.글);
    const 걷기 = (n: ts.Node): void => {
      if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'setupCall') {
        const 줄 = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
        const [주소, 함수] = n.arguments;
        if (주소 === undefined || 함수 === undefined || !ts.isStringLiteralLike(주소) || !ts.isStringLiteralLike(함수)) {
          틀림.push(`${f.경로}:${줄} — setupCall 의 주소 · 함수는 글자 리터럴로 적는다(변수 · 식이면 불러 본 함수인지 못 본다)`);
        } else {
          const 열쇠 = `${주소.text}|${함수.text}`;
          if (!배운.some((c) => c === 열쇠 || c.startsWith(`${열쇠}|`))) {
            틀림.push(`${f.경로}:${줄} — setupCall 로 부른 ${열쇠} 는 게임 배우기의 웨이브 넘기기(정보 모으기)가 불러 본 함수가 아니다. 불러 본 것: ${배운.length === 0 ? '없음' : 배운.join(' · ')}`);
          }
        }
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
  const 배운 = 배운준비함수(자료);
  const 틀림 = 준비함수틀림(파일들, 배운);
  return { 이름: '준비 함수는 배운 것만', ok: 틀림.length === 0, 줄들: 틀림, 머리: `웨이브 넘기기로 불러 본 함수 ${배운.length}개` };
}
