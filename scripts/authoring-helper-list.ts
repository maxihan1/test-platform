// 도우미 목록. tests/<폴더> 의 helpers · components 가 내보내는 함수마다 인자 · 반환값 · 실행 기록 · 쓰는 케이스를 한 줄로 찍는다
// 작성 흐름에서 도우미가 이름만 넘어가 같은 일을 다시 만들거나 완료 뒤 화면을 짐작해 Fail 이 났다(CGP 맵 들어가기 함수 약 20개 · 2026-12-03 사용자 "인수인계가 잘 안되서")
// 코드 · 기록에서 매번 다시 뽑아 손으로 쓴 설명처럼 낡지 않는다. 보조 프롬프트(fanout.md §2) · 메인이 도우미를 쓰기 전 · 케이스 리뷰가 읽는다
// 쓰는 법: npx tsx scripts/authoring-helper-list.ts <테스트 폴더> [<자료 폴더>]. 자료 폴더를 안 주면 작성 세션의 게임 · 앱 자료 폴더 환경값을 본다
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

import ts from 'typescript';

import { 앱기록자리 } from './authoring-app-state.js';
import { 앱자료환경 } from './authoring-check-app-held.js';
import { 감싼API들, 폴더도우미글들 } from './authoring-check-prep-paths.js';
import { 게임자료환경 } from './authoring-check-game.js';
import { 웹자료환경, 웹표본기록, 준비도우미들 } from './authoring-check-web-prep.js';
import { API자료환경 } from './authoring-check-api-prep.js';
import { type 가이드칸, 가이드경로, 가이드읽기, 가이드칸이름, 내보낸함수들, 목록표시남기기 } from './authoring-check-helpers.js';
import { 게임자리 } from './authoring-game.js';
import { type 돌린판, 돌린기록들, 케이스파일읽기, 판들읽기 } from './authoring-gate3.js';

/** 실행 기록 한 건을 줄인 것. 게임은 플레이 기록(game-play), 앱은 준비 도우미 불러 보기 기록(app-state), 웹은 준비 도우미에 닿는 케이스의 표본 실행 기록 */
export interface 기록요약 {
  건수: number;
  장면?: string;
  ms?: number;
  오류: number;
  결과?: string;
}

// ponytail: 서명을 120자에서 자른다. 반환 객체가 길면 칸 일부만 보이니 그때는 정의 줄(:N)을 연다
const 서명한도 = 120;
const 기록이름 = /^(\d{17})-(.+)\.json$/u;

/** 자료 폴더의 한 기록 자리에서 함수 이름별로 가장 새 기록을 줄인다. 파일 이름이 `<시각 17자리>-<함수>.json` 이라 이름으로 고르고 가장 새 것만 연다 */
export function 기록모으기(자리: string, 줄이기: (j: Record<string, unknown>) => Omit<기록요약, '건수'>): Map<string, 기록요약> {
  const 함수별 = new Map<string, string[]>();
  if (!existsSync(자리)) return new Map();
  for (const 파일 of readdirSync(자리)) {
    const m = 기록이름.exec(파일);
    if (m === null) continue;
    함수별.set(m[2]!, [...(함수별.get(m[2]!) ?? []), 파일]);
  }
  const 결과 = new Map<string, 기록요약>();
  for (const [함수, 파일들] of 함수별) {
    const 새것 = [...파일들].sort().at(-1)!;
    try {
      결과.set(함수, { 건수: 파일들.length, ...줄이기(JSON.parse(readFileSync(join(자리, 새것), 'utf8')) as Record<string, unknown>) });
    } catch (e) {
      결과.set(함수, { 건수: 파일들.length, 오류: 0, 결과: `기록을 못 읽음(${e instanceof Error ? e.message : String(e)})` });
    }
  }
  return 결과;
}

/** 게임 플레이 기록. 마지막 장면 · 소요 시간 · 도우미가 던졌나 · 게임 오류 수(던짐은 `오류`, 게임 엔진이 남긴 것은 `게임오류`) */
export function 게임기록줄이기(j: Record<string, unknown>): Omit<기록요약, '건수'> {
  const 장면들 = Array.isArray(j.장면들) ? (j.장면들 as unknown[]) : [];
  const 던짐 = typeof j.오류 === 'string' && j.오류 !== '';
  return {
    ...(장면들.length > 0 ? { 장면: String(장면들.at(-1)) } : {}),
    ...(typeof j.걸린ms === 'number' ? { ms: j.걸린ms } : {}),
    오류: (던짐 ? 1 : 0) + (Array.isArray(j.게임오류) ? j.게임오류.length : 0),
    결과: 던짐 ? `던졌다(${Array.from(String(j.오류).replace(/\s+/g, ' ')).slice(0, 60).join('')})` : '완료',
  };
}

/** 앱 준비 도우미 기록. 불렀다 · 던졌다와 소요 시간 */
export function 앱기록줄이기(j: Record<string, unknown>): Omit<기록요약, '건수'> {
  return { ...(typeof j.걸린ms === 'number' ? { ms: j.걸린ms } : {}), 오류: j.오류 === undefined ? 0 : 1, 결과: j.오류 === undefined ? '불렀다' : '던졌다' };
}

export function 기록글(r: 기록요약 | undefined): string {
  if (r === undefined) return '실행 기록 없음';
  const 칸 = [`실행 ${r.건수}번`, r.장면 && `마지막 장면 ${r.장면}`, r.ms !== undefined && `${(r.ms / 1000).toFixed(1)}초`, r.결과, `오류 ${r.오류}`].filter(Boolean);
  return 칸.join(' · ');
}

// 앞에 `.` 이 붙은 것(page.로그인)은 화면 객체 메서드라 세지 않는다
// ponytail: 글자로 센다. 주석 · 문자열 속 이름도 세고, `import * as 맵` 뒤 `맵.이름()` 처럼 부르는 곳은 못 센다. 정확한 수가 필요하면 검사기 참조로 바꾼다
const 이름경계 = (이름: string) => new RegExp(`(?<![\\p{L}\\p{N}_$.])${이름.replace(/\$/g, '\\$')}(?![\\p{L}\\p{N}_$])`, 'u');

/** 이름을 부르는 다른 파일. 케이스 파일(.spec.ts) 이름과 도우미 · 화면 파일 수 */
export function 쓰는곳(이름: string, 정의파일: string, 파일글: ReadonlyMap<string, string>): { 케이스: string[]; 다른도우미: number } {
  const 찾기 = 이름경계(이름);
  const 케이스: string[] = [];
  let 다른도우미 = 0;
  for (const [파일, 글] of 파일글) {
    if (파일 === 정의파일 || !찾기.test(글)) continue;
    if (파일.endsWith('.spec.ts')) 케이스.push(basename(파일, '.spec.ts'));
    else 다른도우미 += 1;
  }
  return { 케이스: 케이스.sort(), 다른도우미 };
}

export function 쓰는곳글(u: { 케이스: string[]; 다른도우미: number }): string {
  const 케이스 = u.케이스.length === 0 ? '케이스 0' : `케이스 ${u.케이스.length} (${u.케이스.slice(0, 3).join(', ')}${u.케이스.length > 3 ? ' 외' : ''})`;
  return u.다른도우미 === 0 ? 케이스 : `${케이스} · 도우미 ${u.다른도우미}`;
}

/** 한 줄로 · 거의 모든 도우미가 받는 `game: GameDriver` 는 뺀다(목록 머리에 한 번 적는다) */
export const 줄이기 = (글: string) => {
  const 글자들 = Array.from(글.replace(/\s+/g, ' ').replace(/\bgame: GameDriver(, )?/g, ''));
  return 글자들.length > 서명한도 ? `${글자들.slice(0, 서명한도 - 1).join('')}…` : 글자들.join('');
};

interface 내보낸것 {
  이름: string;
  줄: number;
  모양: string;
}

/** 파일이 내보내는 값마다 모양. 함수는 서명, 클래스는 메서드 이름들, 그 밖은 타입. 타입만 내보낸 것은 뺀다 */
function 내보낸것들(검사기: ts.TypeChecker, 파일: ts.SourceFile): 내보낸것[] {
  const 모듈 = 검사기.getSymbolAtLocation(파일);
  if (모듈 === undefined) return [];
  const 결과: 내보낸것[] = [];
  for (const 기호 of 검사기.getExportsOfModule(모듈)) {
    const 진짜 = 기호.flags & ts.SymbolFlags.Alias ? 검사기.getAliasedSymbol(기호) : 기호;
    if (!(진짜.flags & ts.SymbolFlags.Value)) continue;
    const 선언 = 진짜.valueDeclaration ?? 진짜.declarations?.[0];
    if (선언 === undefined) continue;
    const 줄 = 선언.getSourceFile().getLineAndCharacterOfPosition(선언.getStart()).line + 1;
    const 타입 = 검사기.getTypeOfSymbolAtLocation(진짜, 선언);
    let 모양: string;
    if (진짜.flags & ts.SymbolFlags.Class) {
      const 인스턴스 = 검사기.getDeclaredTypeOfSymbol(진짜);
      const 메서드 = 인스턴스.getProperties().filter((p) => p.flags & ts.SymbolFlags.Method && !p.name.startsWith('#')).map((p) => p.name);
      모양 = `클래스 · 메서드 ${메서드.join(', ') || '없음'}`;
    } else {
      const 서명 = 타입.getCallSignatures()[0];
      모양 = 서명 === undefined ? 검사기.typeToString(타입) : 검사기.signatureToString(서명, undefined, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.WriteArrowStyleSignature);
    }
    결과.push({ 이름: 기호.name, 줄, 모양: 줄이기(모양) });
  }
  return 결과.sort((a, b) => a.줄 - b.줄);
}

function 파일들(폴더길: string, 아래: string, 끝: string): string[] {
  const 자리 = join(폴더길, 아래);
  return existsSync(자리) ? readdirSync(자리).filter((f) => f.endsWith(끝)).sort().map((f) => join(자리, f)) : [];
}

/** 목록 줄 밑에 붙는 가이드 한 줄 */
export function 가이드글(칸: 가이드칸 | undefined): string {
  if (칸 === undefined) return '가이드 없음. 정의를 열어 무엇을 기다리고 언제 완료되는지 본다';
  return 가이드칸이름.map((k) => `${k} ${칸[k] ?? '(비었다)'}`).join(' · ');
}

/** 목록이 제대로 나왔을 때 첫 줄 머리. 목록 명령은 이 머리로 나왔을 때만 목록을 봤다는 표시를 남긴다 */
export const 목록머리 = '# 도우미 목록.';
/** helpers · components 가 아직 없는 폴더의 목록 글. 첫 도우미를 쓰기 전에 본 것이라 이것도 목록을 본 것으로 센다 */
export const 빈목록 = (폴더: string) => `tests/${폴더} 에 helpers · components 파일이 없다`;

/** 목록 글. 저장소 뿌리 · 테스트 폴더 이름 · 자료 폴더(없으면 실행 기록 칸은 비운다) · 웹 실행 기록 자리(웹 작성의 AUTHORING_GATE3_DIR. 있으면 웹 준비 도우미의 표본 실행 기록을 싣는다) */
export function 목록(뿌리: string, 폴더: string, 자료?: string, 웹기록?: string): string {
  const 폴더길 = join(뿌리, 'tests', 폴더);
  const 대상 = [...파일들(폴더길, 'helpers', '.ts'), ...파일들(폴더길, 'components', '.ts')].filter((f) => !f.endsWith('.test.ts'));
  if (대상.length === 0) return 빈목록(폴더);
  const 읽은설정 = ts.readConfigFile(join(뿌리, 'tsconfig.json'), ts.sys.readFile);
  if (읽은설정.error !== undefined) return `${뿌리}/tsconfig.json 을 못 읽었다. 저장소 뿌리에서 실행한다`;
  const 설정 = ts.parseJsonConfigFileContent(읽은설정.config, ts.sys, 뿌리);
  const 프로그램 = ts.createProgram(대상, { ...설정.options, noEmit: true });
  const 검사기 = 프로그램.getTypeChecker();
  const 모든파일 = [...파일들(폴더길, '', '.spec.ts'), ...파일들(폴더길, 'pages', '.ts'), ...대상];
  const 파일글 = new Map(모든파일.map((f) => [f, readFileSync(f, 'utf8')] as const));
  const 게임기록 = 자료 === undefined ? new Map<string, 기록요약>() : 기록모으기(join(자료, 게임자리.조작기록), 게임기록줄이기);
  const 앱기록 = 자료 === undefined ? new Map<string, 기록요약>() : 기록모으기(join(자료, 앱기록자리), 앱기록줄이기);
  // 끝 검사(표본없는준비)와 같게 도우미를 손본 때는 내용이 바뀐 때다(authoring-file-times)
  const 케이스들 = 웹기록 === undefined ? [] : 케이스파일읽기(뿌리, 폴더, 웹기록);
  const 웹판들 = 웹기록 === undefined ? new Map<string, 돌린판[]>() : (판들읽기([...돌린기록들(웹기록, /^once-/), ...돌린기록들(웹기록)], true)?.판들 ?? new Map<string, 돌린판[]>());
  // 끝 검사(웹준비결과)와 같게 helpers 하위 폴더까지 읽고, components 도 import 한 감싼 함수를 잇게 같이 넣는다
  const 도우미글들 = 폴더도우미글들(뿌리, 폴더);
  const 감싼 = 감싼API들([...도우미글들, ...대상.map((f) => ({ 경로: relative(뿌리, f).split(sep).join('/'), 글: 파일글.get(f) ?? '' })).filter((f) => !도우미글들.some((d) => d.경로 === f.경로))]);
  const 가이드자리 = 가이드경로(폴더);
  const 가이드 = existsSync(join(뿌리, 가이드자리)) ? 가이드읽기(readFileSync(join(뿌리, 가이드자리), 'utf8')) : new Map<string, 가이드칸>();
  const 줄들: string[] = [`${목록머리} 줄마다 :정의 줄 · 이름 · 인자 → 반환(첫 인자 game: GameDriver 는 생략) · 실행 기록 · 쓰는 곳, 그 아래 ${가이드자리} 의 언제 · 어디서 · 완료. 같은 일을 하는 함수가 있으면 새로 만들지 않고 쓴다`];
  for (const 파일 of 대상) {
    const 원본 = 프로그램.getSourceFile(파일);
    if (원본 === undefined) continue;
    const 것들 = 내보낸것들(검사기, 원본);
    if (것들.length === 0) continue;
    const 가이드바람 = /\/helpers\//.test(파일) && !/\/helpers\/draft-/.test(파일) ? new Set(내보낸함수들({ 경로: 파일, 글: 파일글.get(파일) ?? '' }).map((x) => x.이름)) : new Set<string>();
    const 상대 = relative(뿌리, 파일);
    const 웹준비 = 웹기록 === undefined ? new Set<string>() : new Set(준비도우미들({ 경로: 상대, 글: 파일글.get(파일) ?? '' }, 감싼.get(상대.split(sep).join('/'))).map((d) => d.이름));
    줄들.push(상대);
    for (const 것 of 것들) {
      const 기록 = 게임기록.get(것.이름) ?? 앱기록.get(것.이름) ?? (웹준비.has(것.이름) ? 웹표본기록({ 경로: 상대, 이름: 것.이름 }, 케이스들, 웹판들, 케이스들.find((f) => `tests/${f.경로}` === 상대)?.때) : undefined);
      const 실행칸 = 자료 === undefined ? '' : ` · ${기록글(기록)}`;
      줄들.push(`  :${것.줄} ${것.이름} ${것.모양}${실행칸} · ${쓰는곳글(쓰는곳(것.이름, 파일, 파일글))}`);
      if (가이드바람.has(것.이름)) 줄들.push(`      ${가이드글(가이드.get(것.이름))}`);
    }
  }
  return 줄들.join('\n');
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [폴더, 자료인자] = process.argv.slice(2);
  if (폴더 === undefined || !/^[A-Za-z0-9._-]+$/.test(폴더) || 폴더.startsWith('.')) {
    console.error('쓰는 법: npx tsx scripts/authoring-helper-list.ts <테스트 폴더> [<자료 폴더>]');
    process.exitCode = 2;
  } else {
    const 환경자료 = process.env[게임자료환경] || process.env[앱자료환경] || process.env[웹자료환경] || process.env[API자료환경] || undefined;
    // 웹 작성은 준비 도우미 표본 실행 기록이 돌려 보기 기록 자리에 있다(authoring-check-web-prep 웹표본기록)
    const 웹기록 = process.env[웹자료환경] ? process.env.AUTHORING_GATE3_DIR || undefined : undefined;
    const 글 = 목록(process.cwd(), 폴더, 자료인자 || 환경자료, 웹기록);
    console.log(글);
    // 빠른 검사가 이 작성에서 목록을 봤나 확인한다(authoring-check-helpers 목록안봄). 검사가 보는 환경 자료 폴더에만, 목록이 제대로 나왔을 때만 남긴다
    const 못남김 = 글.startsWith(목록머리) || 글 === 빈목록(폴더) ? 목록표시남기기(환경자료, 폴더) : null;
    if (못남김 !== null) console.error(`[도우미 목록] 목록을 봤다는 표시를 못 남겼다. ${못남김}`);
  }
}
