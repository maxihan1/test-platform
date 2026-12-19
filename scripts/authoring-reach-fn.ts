// 케이스가 실제로 부르는 함수 · 메서드 · 값을 타입 검사기로 따라간다. 앱은 수정한 함수를 쓰는 프로시저만 다시 실행하고, 앱 · 게임 표본도 수정한 함수를 쓰는 기존 케이스에서 선택한다 (SPEC 도메인/작성-기획서.md "도우미를 고치면 기존 케이스는 표본만 돈다")
// 케이스 폴더 파일과 기본 라이브러리만 읽는다. node_modules · kit 을 읽지 않아 에이전트 · 자식 어느 쪽에서 불러도 같은 답을 내고 메모리를 덜 쓴다

import { createHash } from 'node:crypto';
import { dirname, posix } from 'node:path';

import ts from 'typescript';

import { type 구간, type 내용시각, 겹침, 내용기록 } from './authoring-file-times.js';
import type { 파일글 } from './authoring-quality.js';
import { 닿는파일 } from './authoring-reach.js';

/** 함수(메서드 포함) · 값 · 필드 · 클래스 껍데기(생성자 · extends) · 맨 위 실행문(import 할 때 실행되는 값 초기화 포함). 타입 · 인터페이스 · import 줄은 실행에 영향이 없어 단위가 아니다 */
type 종류 = '함수' | '값' | '필드' | '껍데기' | '맨위';
interface 단위 {
  파일: string;
  종류: 종류;
  노드들: ts.Node[];
  /** 주석을 뺀 본문 해시. 주석만 수정하면 그대로다 */
  글지문: string;
  참조: Set<string>;
  필드껍데기?: string;
  정적?: boolean;
}

const 해시 = (글: string) => createHash('sha256').update(글).digest('hex');
const 인쇄기 = ts.createPrinter({ removeComments: true });
const 함수식 = (n: ts.Node | undefined) => n !== undefined && (ts.isArrowFunction(n) || ts.isFunctionExpression(n));
const 맨위이름 = '(맨위)';
/** import 할 때 실행되는 식인가(무언가를 부르거나 만든다). 함수 · 클래스 본문 안은 부를 때 실행되어 뺀다 */
const 실행되나 = (n: ts.Node | undefined): boolean =>
  n !== undefined &&
  !ts.isFunctionLike(n) &&
  !ts.isClassLike(n) &&
  (ts.isCallExpression(n) || ts.isNewExpression(n) || ts.isTaggedTemplateExpression(n) || ts.isAwaitExpression(n) || ts.forEachChild(n, (c) => (실행되나(c) ? true : undefined)) === true);
const 정적인 = (m: ts.ClassElement) => (ts.getModifiers(m as ts.HasModifiers) ?? []).some((x) => x.kind === ts.SyntaxKind.StaticKeyword);
const 닿음이름 = '(닿음)';
/** 키 `<경로>#<이름>` 의 짧은 이름. 타입을 몰라 따라가지 못한 이름을 같은 이름의 단위에 이을 때 쓴다 */
const 짧은이름 = (키: string) => 키.slice(키.indexOf('#') + 1).replace(/~\d+$/, '').split('.').at(-1)!;

/** 파일 하나를 단위로 나눈다. 키는 `<경로>#<이름>` 이고 같은 이름이 또 나오면 `~2` 를 붙인다. 클래스 선언 노드는 껍데기 단위를 가리킨다(`대표`) */
function 나누기(경로: string, sf: ts.SourceFile): { 단위들: Map<string, 단위>; 대표: [ts.Node, string][] } {
  const 단위들 = new Map<string, 단위>();
  const 대표: [ts.Node, string][] = [];
  const 넣기 = (이름: string, 종류: 종류, 노드들: ts.Node[], 덧: Partial<단위> = {}): string => {
    let 키 = `${경로}#${이름}`;
    for (let i = 2; 단위들.has(키); i++) 키 = `${경로}#${이름}~${i}`;
    const 글 = 노드들.map((n) => 인쇄기.printNode(ts.EmitHint.Unspecified, n, sf)).join('\n');
    단위들.set(키, { 파일: 경로, 종류, 노드들, 글지문: 해시(글), 참조: new Set(), ...덧 });
    return 키;
  };
  const 맨위: ts.Node[] = [];
  for (const s of sf.statements) {
    // import 는 이름만 들여온다. 그 이름을 쓰는 단위의 참조에 담긴다. 이름 없는 import 는 그 파일을 실행하므로 맨 위 실행문이다
    if ((ts.isImportDeclaration(s) && s.importClause !== undefined) || ts.isExportDeclaration(s) || ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s)) continue;
    if (ts.isFunctionDeclaration(s)) {
      if (s.body !== undefined) 넣기(s.name?.text ?? 'default', '함수', [s]);
    } else if (ts.isVariableStatement(s)) {
      // 초기화가 무언가를 부르면 import 할 때 실행된다. 그 값을 쓰지 않는 케이스에도 영향이 있어 맨 위 실행문으로 센다
      for (const d of s.declarationList.declarations) {
        if (실행되나(d.initializer)) 맨위.push(d);
        else 넣기(d.name.getText(sf), 함수식(d.initializer) ? '함수' : '값', [d]);
      }
    } else if (ts.isClassDeclaration(s)) {
      const 클래스 = s.name?.text ?? 'default';
      const 껍데기: ts.Node[] = [...(s.heritageClauses ?? [])];
      const 필드 = new Map<string, { 노드들: ts.Node[]; 정적: boolean }>();
      for (const m of s.members) {
        // body 가 없는 메서드(abstract · overload 선언)도 단위다. 부르는 곳이 그 선언을 가리켜서 override 를 이을 자리가 된다(단위그래프)
        if (ts.isMethodDeclaration(m) || ts.isGetAccessor(m) || ts.isSetAccessor(m)) 넣기(`${클래스}.${m.name.getText(sf)}`, '함수', [m]);
        else if (ts.isPropertyDeclaration(m) && 함수식(m.initializer)) 넣기(`${클래스}.${m.name.getText(sf)}`, '함수', [m]);
        // 정적 필드의 초기화는 클래스를 정의할 때, 곧 import 할 때 실행된다
        else if (ts.isPropertyDeclaration(m) && 정적인(m) && 실행되나(m.initializer)) 맨위.push(m);
        else if (ts.isPropertyDeclaration(m)) 필드.set(m.name.getText(sf), { 노드들: [m], 정적: 정적인(m) });
        else if (ts.isConstructorDeclaration(m)) {
          껍데기.push(...m.parameters);
          // 생성자의 `this.필드 = …` 는 그 필드 단위다. 필드를 쓰는 곳만 영향을 받는다
          for (const st of m.body?.statements ?? []) {
            const e = ts.isExpressionStatement(st) && ts.isBinaryExpression(st.expression) && st.expression.operatorToken.kind === ts.SyntaxKind.EqualsToken ? st.expression : undefined;
            const 이름 = e !== undefined && ts.isPropertyAccessExpression(e.left) && e.left.expression.kind === ts.SyntaxKind.ThisKeyword ? e.left.name.text : undefined;
            const 그필드 = 이름 === undefined ? undefined : 필드.get(이름);
            if (그필드 !== undefined) 그필드.노드들.push(st);
            else 껍데기.push(st);
          }
        } else 껍데기.push(m);
      }
      const 껍데기키 = 넣기(클래스, '껍데기', 껍데기);
      대표.push([s, 껍데기키]);
      for (const [이름, f] of 필드) 넣기(`${클래스}.${이름}`, '필드', f.노드들, { 필드껍데기: 껍데기키, 정적: f.정적 });
    } else 맨위.push(s);
  }
  if (맨위.length > 0) 넣기(맨위이름, '맨위', 맨위);
  return { 단위들, 대표 };
}

/** import 한 이름마다 어느 파일의 무엇인지와 다시 내보내는 줄. 기준과 비교해 같은 이름이 다른 것을 가리키게 됐는지 본다 */
function 연결표(sf: ts.SourceFile): Map<string, string> {
  const 표 = new Map<string, string>();
  for (const s of sf.statements) {
    if (ts.isExportDeclaration(s) && !s.isTypeOnly) 표.set(`다시:${인쇄기.printNode(ts.EmitHint.Unspecified, s, sf)}`, '');
    if (!ts.isImportDeclaration(s) || s.importClause === undefined || s.importClause.isTypeOnly || !ts.isStringLiteral(s.moduleSpecifier)) continue;
    const 곳 = s.moduleSpecifier.text;
    const { name: 기본, namedBindings: 묶음 } = s.importClause;
    if (기본 !== undefined) 표.set(기본.text, `${곳}#default`);
    if (묶음 !== undefined && ts.isNamespaceImport(묶음)) 표.set(묶음.name.text, `${곳}#*`);
    else for (const e of 묶음?.elements ?? []) 표.set(e.name.text, `${곳}#${(e.propertyName ?? e.name).text}`);
  }
  return 표;
}

/** 두 연결표에 다 있는 이름이 다른 것을 가리키거나 다시 내보내는 줄이 달라졌다. import 를 더하거나 빼기만 한 것은 그 이름을 쓰는 단위의 글이 같이 달라져 여기서 안 본다 */
const 연결바뀜 = (앞: Map<string, string>, 뒤: Map<string, string>): boolean =>
  [...앞].some(([k, v]) => (k.startsWith('다시:') ? !뒤.has(k) : 뒤.has(k) && 뒤.get(k) !== v)) || [...뒤.keys()].some((k) => k.startsWith('다시:') && !앞.has(k));

/** 케이스 폴더 파일을 가상 경로 `/<tests 기준 경로>` 에 두고 기본 라이브러리만 디스크에서 읽는 프로그램 */
function 프로그램만들기(파일들: readonly 파일글[]): ts.Program {
  const 옵션: ts.CompilerOptions = { target: ts.ScriptTarget.ES2022, lib: ['lib.es2022.d.ts'], module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, types: [], noEmit: true };
  const 라이브러리 = dirname(ts.getDefaultLibFilePath(옵션));
  const 기본 = ts.createCompilerHost(옵션);
  const 글표 = new Map(파일들.map((f) => [`/${f.경로}`, f.글]));
  const 폴더들 = new Set(['/']);
  for (const k of 글표.keys()) for (let d = posix.dirname(k); !폴더들.has(d); d = posix.dirname(d)) 폴더들.add(d);
  const 라이브러리인가 = (f: string) => f.startsWith(라이브러리);
  return ts.createProgram([...글표.keys()], 옵션, {
    ...기본,
    getCurrentDirectory: () => '/',
    fileExists: (f) => 글표.has(f) || (라이브러리인가(f) && 기본.fileExists(f)),
    readFile: (f) => 글표.get(f) ?? (라이브러리인가(f) ? 기본.readFile(f) : undefined),
    directoryExists: (d) => 폴더들.has(d) || 라이브러리인가(d),
    getDirectories: () => [],
    realpath: (f) => f,
    getSourceFile: (f, v) => {
      const 글 = 글표.get(f);
      return 글 !== undefined ? ts.createSourceFile(f, 글, ts.ScriptTarget.Latest, true) : 라이브러리인가(f) ? 기본.getSourceFile(f, v) : undefined;
    },
  });
}

/**
 * 케이스 폴더의 단위와 그 사이 참조. 참조는 타입 검사기로 이름이 가리키는 선언을 찾는다. 타입 자리는 실행에 영향이 없어 뺀다.
 * kit 을 안 읽어 타입을 모르는 객체의 멤버(`driver.찾기`)는 못 따라간다. 그런 이름과 인터페이스로 받은 멤버는 우리 폴더의 같은 이름 단위에 모두 잇는다(넓게 잡는다)
 */
export function 단위그래프(파일들: readonly 파일글[]): { 단위들: ReadonlyMap<string, 단위>; 닿음: (케이스: string) => ReadonlySet<string> } {
  const 프로그램 = 프로그램만들기(파일들);
  const ck = 프로그램.getTypeChecker();
  const 단위들 = new Map<string, 단위>();
  const 노드단위 = new Map<ts.Node, string>();
  const 클래스들: ts.ClassDeclaration[] = [];
  for (const f of 파일들) {
    const sf = f.경로.endsWith('.spec.ts') ? undefined : 프로그램.getSourceFile(`/${f.경로}`);
    if (sf === undefined) continue;
    const 나눈 = 나누기(f.경로, sf);
    for (const [키, u] of 나눈.단위들) {
      단위들.set(키, u);
      for (const n of u.노드들) 노드단위.set(n, 키);
    }
    for (const [n, 키] of 나눈.대표) {
      노드단위.set(n, 키);
      if (ts.isClassDeclaration(n)) 클래스들.push(n);
    }
  }
  const 같은이름 = new Map<string, string[]>();
  for (const [키, u] of 단위들) if (u.종류 !== '맨위') 같은이름.set(짧은이름(키), [...(같은이름.get(짧은이름(키)) ?? []), 키]);
  const 단위자리 = (d: ts.Node): string | undefined => {
    for (let n: ts.Node | undefined = d; n !== undefined; n = n.parent) if (노드단위.has(n)) return 노드단위.get(n);
    return undefined;
  };
  const 우리것 = (d: ts.Node) => d.getSourceFile().fileName.startsWith('/') && !d.getSourceFile().isDeclarationFile;
  const 키들 = (s: ts.Symbol): string[] => {
    const 원 = s.flags & ts.SymbolFlags.Alias ? ck.getAliasedSymbol(s) : s;
    return (원.declarations ?? []).flatMap((d) => {
      const k = 단위자리(d);
      const 이름같은 = (ts.isMethodSignature(d) || ts.isPropertySignature(d)) && 우리것(d) ? (같은이름.get(d.name.getText()) ?? []) : [];
      return k === undefined ? 이름같은 : [k, ...이름같은];
    });
  };
  const 기호들 = (id: ts.Identifier | ts.PrivateIdentifier): (ts.Symbol | undefined)[] => {
    const p = id.parent;
    if (ts.isShorthandPropertyAssignment(p) && p.name === id) return [ck.getShorthandAssignmentValueSymbol(p)];
    if (ts.isBindingElement(p) && ts.isObjectBindingPattern(p.parent) && (p.propertyName === id || (p.propertyName === undefined && p.name === id)))
      return [ck.getTypeAtLocation(p.parent).getProperty(id.text), ck.getSymbolAtLocation(id)];
    return [ck.getSymbolAtLocation(id)];
  };
  const 담기 = (기호: readonly (ts.Symbol | undefined)[], 이름: string, 담을: Set<string>) => {
    const 찾은 = 기호.filter((s) => s !== undefined);
    for (const k of 찾은.length === 0 ? (같은이름.get(이름) ?? []) : 찾은.flatMap(키들)) 담을.add(k);
  };
  const 모으기 = (노드들: readonly ts.Node[], 담을: Set<string>) => {
    const 가기 = (c: ts.Node): void => {
      if ((ts.isTypeNode(c) && !ts.isExpressionWithTypeArguments(c)) || ts.isImportDeclaration(c) || ts.isInterfaceDeclaration(c) || ts.isTypeAliasDeclaration(c)) return;
      if (ts.isIdentifier(c) || ts.isPrivateIdentifier(c)) 담기(기호들(c), c.text, 담을);
      else if (ts.isStringLiteralLike(c) && ts.isElementAccessExpression(c.parent) && c.parent.argumentExpression === c) 담기([ck.getSymbolAtLocation(c)], c.text, 담을);
      ts.forEachChild(c, 가기);
    };
    노드들.forEach(가기);
  };
  for (const [키, u] of 단위들) {
    모으기(u.노드들, u.참조);
    u.참조.delete(키);
  }
  // 필드는 생성자가 채운다. 생성할 때 우리 함수를 부르거나 다른 클래스를 만드는 필드는 생성자와 같이 실행된다(정적 필드는 클래스를 정의할 때 한 번)
  for (const [키, u] of 단위들) {
    if (u.필드껍데기 === undefined) continue;
    u.참조.add(u.필드껍데기);
    const 실행 = [...u.참조].some((k) => k !== u.필드껍데기 && ['함수', '껍데기'].includes(단위들.get(k)?.종류 ?? ''));
    if (실행 && u.정적 !== true) 단위들.get(u.필드껍데기)!.참조.add(키);
  }
  // 상위 클래스 메서드에서 부른 메서드는 하위 클래스가 override 한 것이 실행될 수 있다. 타입 검사기는 상위 선언을 가리키므로 상위 메서드가 하위의 같은 이름 메서드를 가리키게 잇는다
  const 상위들 = (c: ts.ClassDeclaration): ts.ClassDeclaration[] => {
    const 들: ts.ClassDeclaration[] = [];
    for (let 지금 = c; ; ) {
      const e = 지금.heritageClauses?.find((h) => h.token === ts.SyntaxKind.ExtendsKeyword)?.types[0]?.expression;
      const 기호 = e === undefined ? undefined : ck.getSymbolAtLocation(e);
      const 위 = (기호 !== undefined && 기호.flags & ts.SymbolFlags.Alias ? ck.getAliasedSymbol(기호) : 기호)?.declarations?.find(ts.isClassDeclaration);
      if (위 === undefined || 위 === c || 들.includes(위)) return 들;
      들.push(위);
      지금 = 위;
    }
  };
  for (const c of 클래스들) {
    const 위들 = 상위들(c);
    for (const m of 위들.length === 0 ? [] : c.members) {
      const 키 = 노드단위.get(m);
      if (키 === undefined || 단위들.get(키)!.종류 !== '함수' || m.name === undefined) continue;
      for (const wm of 위들.flatMap((위) => 위.members)) {
        const 위키 = wm.name?.getText() === m.name.getText() ? 노드단위.get(wm) : undefined;
        if (위키 !== undefined && 위키 !== 키) 단위들.get(위키)!.참조.add(키);
      }
    }
  }
  const 파일닿음 = 닿는파일(파일들);
  const 본것 = new Map<string, Set<string>>();
  const 닿음 = (케이스: string): ReadonlySet<string> => {
    const 있던 = 본것.get(케이스);
    if (있던 !== undefined) return 있던;
    const 시작 = new Set<string>();
    const sf = 프로그램.getSourceFile(`/${케이스}`);
    if (sf !== undefined) 모으기(sf.statements, 시작);
    // import 한 파일의 맨 위 실행문은 import 만 해도 실행된다. 그것이 부르는 함수까지 따라간다
    for (const p of 파일닿음(케이스)) if (단위들.has(`${p}#${맨위이름}`)) 시작.add(`${p}#${맨위이름}`);
    const 닿은 = new Set<string>();
    const 갈곳 = [...시작];
    for (let k = 갈곳.pop(); k !== undefined; k = 갈곳.pop()) {
      if (닿은.has(k)) continue;
      닿은.add(k);
      갈곳.push(...(단위들.get(k)?.참조 ?? []));
    }
    본것.set(케이스, 닿은);
    return 닿은;
  };
  return { 단위들, 닿음 };
}

/**
 * 함수 단위로 본 케이스의 다시 실행 기준 시각과 표본 짝을 낸다(`폰고르기`).
 * 때: 케이스 파일의 때와 케이스가 닿는 단위(import 로 닿는 파일의 맨 위 실행문과 그것이 부르는 함수 포함)의 때 가운데 가장 늦은 것. 단위의 때는 결과 폴더 file-times.json 에 `<경로>#<이름>` 키로 파일과 같이 남긴다(`내용때`).
 * 단위의 지문은 본문과 그 단위가 가리키는 단위 목록이다. import 를 다른 파일로 바꾸면 쓰는 단위의 지문이 바뀐다. 지문이 바뀐 단위의 때는 그 파일의 내용이 바뀐 때다.
 * 다시 내보내는 줄을 바꾸면 어느 단위의 지문도 안 바뀌고 케이스가 같은 이름으로 다른 함수를 쓰게 된다. 그래서 케이스가 닿는 단위 목록도 남기고, 목록이 바뀌면 그 케이스는 가져다 쓰는 파일 가운데 가장 늦은 때를 쓴다.
 * 닿음: 기준과 달라진 단위를 쓰는 파일과, 맨 위 실행문이나 import 한 이름이 기준과 달라진 파일 가운데 import 로 닿는 파일. 기준 글이 없으면(null) 지금처럼 import 로 닿는 바뀐 파일이다
 * 시각: 때와 같은 키들로 본 지금과 같은 내용이던 지난 구간(`겹침`). 쓰는 함수를 이전 내용으로 복원하면 그 구간에 시작한 실행으로 판정한다(작성 하네스 개선 8번)
 */
export function 함수로보기(
  파일들: readonly (파일글 & { 때: number; 옛?: 구간[] })[],
  결과폴더: string,
  바뀐: ReadonlySet<string>,
  기준글: ReadonlyMap<string, string> | null,
): { 때: (케이스: string) => number; 시각: (케이스: string) => 내용시각; 닿음: (케이스: string) => string[] } {
  const 그래프 = 단위그래프(파일들);
  // 케이스마다 닿는 단위를 여기서 다 구한다. 타입 검사기 오류가 부르는 쪽의 try 안에서 나게 한다(authoring-phone-pick 함수단위)
  const 케이스닿음 = new Map(파일들.filter((f) => f.경로.endsWith('.spec.ts')).map((f) => [f.경로, 그래프.닿음(f.경로)]));
  const 쓰는단위 = (케이스: string) => [...(케이스닿음.get(케이스) ?? [])];
  const 파일때 = new Map(파일들.map((f) => [f.경로, f.때]));
  const 파일시각 = new Map(파일들.map((f) => [f.경로, { 때: f.때, 옛: f.옛 ?? [] }]));
  const 파일닿음 = 닿는파일(파일들);
  const 단위시각 = 내용기록(결과폴더, [
    ...[...그래프.단위들].map(([키, u]) => ({ 경로: 키, 글: [u.글지문, ...[...u.참조].sort()].join('\n'), 때: 파일때.get(u.파일)! })),
    ...[...케이스닿음].map(([케이스, 닿은]) => ({ 경로: `${케이스}#${닿음이름}`, 글: [...닿은].sort().join('\n'), 때: Math.max(...파일닿음(케이스).map((p) => 파일때.get(p) ?? 0)) })),
  ]);
  const 모름 = { 때: 0, 옛: [] };
  const 시각 = (케이스: string) => 겹침([파일시각.get(케이스) ?? 모름, 단위시각.get(`${케이스}#${닿음이름}`) ?? 모름, ...쓰는단위(케이스).map((k) => 단위시각.get(k)!)]);
  const 때 = (케이스: string) => 시각(케이스).때;
  if (기준글 === null) return { 때, 시각, 닿음: (케이스) => 파일닿음(케이스).filter((p) => 바뀐.has(p)) };
  const 파일단위 = new Map<string, [string, 단위][]>();
  for (const e of 그래프.단위들) 파일단위.set(e[1].파일, [...(파일단위.get(e[1].파일) ?? []), e]);
  const 파싱 = (경로: string, 글: string) => ts.createSourceFile(`/${경로}`, 글, ts.ScriptTarget.Latest, true);
  const 달라진 = new Set<string>();
  const 맨위달라진 = new Set<string>();
  for (const f of 파일들) {
    if (!바뀐.has(f.경로) || f.경로.endsWith('.spec.ts')) continue;
    const 옛글 = 기준글.get(`tests/${f.경로}`);
    const 옛 = 옛글 === undefined ? undefined : 파싱(f.경로, 옛글);
    // import 한 이름이 다른 것을 가리키게 됐거나 다시 내보내는 줄이 달라지면 어느 함수가 영향을 받는지 따라가지 않고 파일 단위로 본다
    if (옛 !== undefined && 연결바뀜(연결표(옛), 연결표(파싱(f.경로, f.글)))) 맨위달라진.add(f.경로);
    const 옛지문 = new Map(옛 === undefined ? [] : [...나누기(f.경로, 옛).단위들].map(([k, u]) => [k, u.글지문]));
    for (const [키, u] of 파일단위.get(f.경로) ?? []) {
      if (옛지문.get(키) === u.글지문) continue;
      if (u.종류 === '맨위') 맨위달라진.add(f.경로);
      else 달라진.add(키);
    }
  }
  return {
    때,
    시각,
    닿음: (케이스) => [
      ...new Set([
        ...쓰는단위(케이스).filter((k) => 달라진.has(k)).map((k) => 그래프.단위들.get(k)!.파일),
        // 맨 위 실행문은 import 만 해도 실행된다. 폴더 밖 파일은 단위로 못 나눠 파일 단위로 본다
        ...파일닿음(케이스).filter((p) => 맨위달라진.has(p) || (바뀐.has(p) && !파일때.has(p))),
      ]),
    ],
  };
}
