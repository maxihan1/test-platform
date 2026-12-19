// 보류 등록 명령이 케이스 파일과 목록 문서를 맞추는 순수 함수 — held 달기 · 보류한 케이스를 맨 뒤로 · 첫 케이스 계정 칸 복사 · 절 줄 · 출처 칸 (도메인/작성-케이스 "보류는 등록 명령 하나로 단다")
// 인쇄기로 다시 찍지 않고 원문을 고친다 — 다시 찍으면 다른 케이스의 줄까지 바뀐다
import ts from 'typescript';

import { 계정칸 } from '@platform/kit/accounts';
import { 프로시저글읽기 } from '../apps/admin/src/catalog/procedure.js';
import { type 고침, 고치기, 리터럴, 명세글, 번호글, 사슬에서, 속성, 읽기 } from './authoring-held-apply.js';
import { 백틱벗기기, 칸채우기, 표읽기 } from './authoring-md-table.js';
import { 절제목, 절줄들 } from './authoring-proc-table.js';

/** 노드가 선 줄의 앞 공백. 같은 줄 앞에 다른 글이 있으면 null */
function 들여(글: string, 시작: number): string | null {
  const 앞 = 글.slice(글.lastIndexOf('\n', 시작 - 1) + 1, 시작);
  return /^[ \t]*$/.test(앞) ? 앞 : null;
}

/** tcId 케이스 선언에 held 를 단다. 있으면 글만 바꾸고 같은 글이면 그대로다. 새로 달 때는 name(없으면 tcId) 다음 줄이다 */
export function 보류달기(글: string, tcId: string, held: string): { 글: string } | { 사유: string } {
  const sf = 읽기(글);
  const 명세 = 명세글(sf, tcId);
  if (명세 === undefined) return { 사유: `${tcId} 를 적은 defineCase 를 못 찾았다` };
  const 찍은 = 리터럴(held, sf)!;
  const 있던 = 속성(명세, 'held');
  if (있던 !== undefined) {
    if (ts.isStringLiteralLike(있던.initializer) && 있던.initializer.text === held) return { 글 };
    return { 글: 고치기(글, [{ 시작: 있던.initializer.getStart(sf), 끝: 있던.initializer.end, 글: 찍은 }]) };
  }
  const 앞 = 속성(명세, 'name') ?? 속성(명세, 'tcId')!;
  const 쉼표 = /^[ \t]*,/.exec(글.slice(앞.end))?.[0] ?? '';
  const 줄머리 = 들여(글, 앞.getStart(sf));
  const 넣을 = `${쉼표 === '' ? ',' : ''}${줄머리 === null ? ' ' : `\n${줄머리}`}held: ${찍은},`;
  return { 글: 고치기(글, [{ 시작: 앞.end + 쉼표.length, 끝: 앞.end + 쉼표.length, 글: 넣을 }]) };
}

function 구간번호(c: { 선언: ts.VariableStatement; 이름: string }): string | null {
  const 값 = c.선언.declarationList.declarations.find((d) => ts.isIdentifier(d.name) && d.name.text === c.이름)?.initializer;
  const 인자 = 값 !== undefined && ts.isCallExpression(값) ? 값.arguments[0] : undefined;
  return 인자 !== undefined && ts.isObjectLiteralExpression(인자) ? 번호글(인자) : null;
}

/**
 * 프로시저 파일에서 tcId 케이스를 cases · test.case 차례의 맨 뒤로 옮긴다. 앞 준비 구간은 그 자리에 남아 다음 케이스의 준비가 된다 —
 * 보류한 케이스는 kit 이 건너뛰므로 다른 케이스가 실행되는 차례는 그대로다. 첫 케이스를 옮겼으면 옛 · 새 첫 케이스 번호를 준다.
 * 프로시저 파일이 아니거나 이미 맨 뒤면 글이 그대로다. ponytail: 이번 케이스만 옮긴다. 앞쪽에 옛 보류가 남은 파일은 2026-12-19 tests/ 297건 중 0건이라 모으지 않는다
 */
export function 맨뒤로(글: string, tcId: string): { 글: string; 첫케이스: { 옛: string; 새: string } | null } | { 사유: string } {
  const 읽은 = 프로시저글읽기(글);
  if (읽은 === null) return { 글, 첫케이스: null };
  if (읽은.구간 === null) return { 사유: '케이스 구간을 못 갈랐다 — 프로시저 파일의 K19 · K20 어긋남을 먼저 수정해야 한다' };
  const 번호들 = 읽은.구간.map(구간번호);
  const 번째 = 번호들.indexOf(tcId);
  if (번째 < 0) return { 사유: '프로시저 파일에서 그 케이스의 선언을 못 찾았다' };
  const 끝 = 읽은.구간.length - 1;
  if (번째 === 끝) return { 글, 첫케이스: null };
  // 구간을 갈랐으면 cases 는 선언 이름의 배열이고 차례가 test.case 와 같다(프로시저읽기 K19 · K20)
  const 원소들 = (속성(읽은.인자!, 'cases')!.initializer as ts.ArrayLiteralExpression).elements;
  const sf = 읽은.sf;
  const 이름들 = 원소들.map((e) => e.getText(sf));
  const 새차례 = [...이름들.slice(0, 번째), ...이름들.slice(번째 + 1), 이름들[번째]!];
  const 옮길 = 읽은.구간[번째]!.부름;
  const 마지막 = 읽은.구간[끝]!.부름;
  const 고침들: 고침[] = [
    ...원소들.map((e, i) => ({ 시작: e.getStart(sf), 끝: e.end, 글: 새차례[i]! })),
    { 시작: 마지막.end, 끝: 마지막.end, 글: 글.slice(옮길.getFullStart(), 옮길.end) },
    { 시작: 옮길.getFullStart(), 끝: 옮길.end, 글: '' },
  ];
  if (번째 === 0 && 번호들[1] === null) return { 사유: '새 첫 케이스의 tcId 를 못 읽어 계정 칸을 옮길 수 없다' };
  return { 글: 고치기(글, 고침들), 첫케이스: 번째 === 0 ? { 옛: tcId, 새: 번호들[1]! } : null };
}

const 칸이름 = (p: ts.ObjectLiteralElementLike): string | undefined =>
  ts.isPropertyAssignment(p) && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) ? p.name.text : undefined;

/** `.meta({ secret, account })` 의 글자 값 — kit 계정칸이 보는 꼬리표 */
function 꼬리표(칸: ts.PropertyAssignment): { secret?: unknown; account?: unknown } {
  const meta = 사슬에서(칸.initializer, 'meta')?.arguments[0];
  if (meta === undefined || !ts.isObjectLiteralExpression(meta)) return {};
  const 값 = (키: string): unknown => {
    const v = 속성(meta, 키)?.initializer;
    if (v?.kind === ts.SyntaxKind.TrueKeyword) return true;
    return v !== undefined && ts.isStringLiteralLike(v) ? v.text : undefined;
  };
  return { secret: 값('secret'), account: 값('account') };
}

/** params 의 칸들. 없거나 null 이면 빈 목록, z.object({...}) 가 아니거나 이름을 글자로 못 읽는 칸이 있으면 null */
function 칸들(명세: ts.ObjectLiteralExpression): ts.PropertyAssignment[] | null {
  const p = 속성(명세, 'params');
  if (p === undefined || p.initializer.kind === ts.SyntaxKind.NullKeyword) return [];
  const 객체 = 사슬에서(p.initializer, 'object')?.arguments[0];
  if (객체 === undefined || !ts.isObjectLiteralExpression(객체)) return null;
  const 모두 = 객체.properties.filter((e): e is ts.PropertyAssignment => 칸이름(e) !== undefined);
  return 모두.length === 객체.properties.length ? 모두 : null;
}

/**
 * 옛 첫 케이스 params 의 계정 칸(kit 계정칸)을 새 첫 케이스 params 에 글자 그대로 복사한다. 본문과 앱 켜기는 첫 케이스의 값을 받는다(kit 첫케이스값).
 * 옮긴은 복사한 칸, 다른은 두 케이스에 같은 이름으로 있는데 글이 다른 칸(그대로 둔다 · 본문이 받는 값이 달라진다), 남긴은 옛 첫 케이스에만 있는 계정 아닌 칸이다
 */
export function 계정칸옮기기(글: string, 옛tcId: string, 새tcId: string): { 글: string; 옮긴: string[]; 다른: string[]; 남긴: string[] } | { 사유: string } {
  const sf = 읽기(글);
  const 옛 = 명세글(sf, 옛tcId);
  const 새 = 명세글(sf, 새tcId);
  if (옛 === undefined || 새 === undefined) return { 사유: `${옛 === undefined ? 옛tcId : 새tcId} 를 적은 defineCase 를 못 찾았다` };
  const 옛칸 = 칸들(옛);
  const 새칸 = 칸들(새);
  if (옛칸 === null || 새칸 === null) return { 사유: `${옛칸 === null ? 옛tcId : 새tcId} 의 params 가 z.object({ … }) 칸 목록이 아니라 계정 칸을 글자로 못 옮긴다. 손으로 옮기고 다시 등록한다` };
  const 새글 = new Map(새칸.map((p) => [칸이름(p)!, p.getText(sf)]));
  const 옮길 = 옛칸.filter((p) => !새글.has(칸이름(p)!) && 계정칸(칸이름(p)!, 꼬리표(p)) !== null);
  const 다른 = 옛칸.filter((p) => 새글.has(칸이름(p)!) && 새글.get(칸이름(p)!) !== p.getText(sf)).map((p) => 칸이름(p)!);
  const 남긴 = 옛칸.filter((p) => !새글.has(칸이름(p)!) && !옮길.includes(p)).map((p) => 칸이름(p)!);
  const 결과 = { 옮긴: 옮길.map((p) => 칸이름(p)!), 다른, 남긴 };
  if (옮길.length === 0) return { 글, ...결과 };

  const 새params = 속성(새, 'params');
  if (새params === undefined) return { 사유: `${새tcId} 에 params 가 없어 계정 칸을 넣을 자리가 없다` };
  const 닫는들여 = 들여(글, 새params.getStart(sf)) ?? '';
  const 줄들 = 옮길.map((p) => `${들여(글, p.getStart(sf)) ?? `${닫는들여}  `}${p.getText(sf)},`).join('\n');
  let 고침: 고침;
  if (새params.initializer.kind === ts.SyntaxKind.NullKeyword) {
    const 만들기 = 사슬에서(속성(옛, 'params')!.initializer, 'object')!.expression.getText(sf);
    고침 = { 시작: 새params.initializer.getStart(sf), 끝: 새params.initializer.end, 글: `${만들기}({\n${줄들}\n${닫는들여}})` };
  } else {
    const 객체 = 사슬에서(새params.initializer, 'object')!.arguments[0] as ts.ObjectLiteralExpression;
    const 뒤 = 객체.properties.at(-1);
    if (뒤 === undefined) 고침 = { 시작: 객체.getStart(sf), 끝: 객체.end, 글: `{\n${줄들}\n${닫는들여}}` };
    else {
      const 쉼표 = /^[ \t]*,/.exec(글.slice(뒤.end))?.[0] ?? '';
      고침 = { 시작: 뒤.end + 쉼표.length, 끝: 뒤.end + 쉼표.length, 글: `${쉼표 === '' ? ',' : ''}\n${줄들}` };
    }
  }
  return { 글: 고치기(글, [고침]), ...결과 };
}

/** 목록 문서 "테스트 프로시저" 절에서 그 번호가 든 줄의 케이스 칸을 번호가 맨 뒤인 차례로. 가름표는 그 줄이 쓰던 것(→ 또는 ·)을 쓴다 */
export function 절맨뒤로(표글: string, tcId: string): string {
  const 칸들 = 표읽기(표글, 절제목);
  const 고침 = 절줄들(표글).flatMap((줄) => {
    const i = 줄.케이스.indexOf(tcId);
    const 가름 = (칸들[줄.차례]?.['케이스'] ?? '').includes('→') ? ' → ' : ' · ';
    return i < 0 || i === 줄.케이스.length - 1 ? [] : [[줄.차례, [...줄.케이스.filter((t) => t !== tcId), tcId].join(가름)] as const];
  });
  return 칸채우기(표글, 절제목, '케이스', new Map(고침));
}

/** 요구사항 표의 그 tcId 줄마다 출처 칸의 `보류 — ` 부터 끝을 새 글로 쓴다. 없으면 끝에 ` · ` 로 붙인다. 칸 가름표(|)는 `\|` 로 적는다 */
export function 출처쓰기(표글: string, tcId: string, 새: string): string {
  const 글 = 새.replace(/\|/g, '\\|');
  const 고침 = 표읽기(표글, '요구사항').flatMap((줄, 차례) => {
    if (백틱벗기기(줄['tcId'] ?? '') !== tcId) return [];
    const 옛 = 줄['출처'] ?? '';
    const 자리 = 옛.indexOf('보류 — ');
    return [[차례, 자리 >= 0 ? 옛.slice(0, 자리) + 글 : 옛 === '' ? 글 : `${옛} · ${글}`] as const];
  });
  return 칸채우기(표글, '요구사항', '출처', new Map(고침));
}
