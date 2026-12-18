// 함수 단위 그래프 검사. 케이스가 실제로 쓰는 함수 · 메서드 · 값을 수정했을 때만 그 케이스의 시각이 늦어지는지와 기준 글과 달라진 함수의 닿음
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 함수로보기 } from './authoring-reach-fn.js';

let 폴더들: string[] = [];
afterEach(() => {
  for (const d of 폴더들) rmSync(d, { recursive: true, force: true });
  폴더들 = [];
});
const 결과폴더 = () => {
  const d = mkdtempSync(join(tmpdir(), 'reach-fn-'));
  폴더들.push(d);
  return d;
};
const 케이스 = (가져옴: string, 몸: string) => `${가져옴}\ndefineCase({ tcId: 'M-FN-001', platforms: ['android'] }, async ({ app }) => { ${몸} });\n`;
const 화면 = (열기: string, 닫기: string, 제목: string) =>
  `export class 홈화면 {\n  static 제목 = '${제목}';\n  constructor(private app: { 누르기(x: string): Promise<void> }) {}\n  async 열기() { await this.app.누르기('${열기}'); }\n  async 닫기() { await this.app.누르기('${닫기}'); }\n}\n`;

describe('함수로보기: 케이스의 시각', () => {
  it('주석만 수정하거나 케이스가 안 쓰는 메서드를 수정하면 시각이 그대로고, 쓰는 메서드 · 정적 값을 수정하면 그 케이스만 늦어진다', () => {
    const 폴더 = 결과폴더();
    const A = 케이스("import { 홈화면 } from './pages/home.page.js';", 'await new 홈화면(app).열기();');
    const B = 케이스("import { 홈화면 } from './pages/home.page.js';", 'await app.확인(홈화면.제목);');
    const 때들 = (화면글: string, 화면때: number) => {
      const r = 함수로보기([{ 경로: 'm/A.spec.ts', 글: A, 때: 1 }, { 경로: 'm/B.spec.ts', 글: B, 때: 1 }, { 경로: 'm/pages/home.page.ts', 글: 화면글, 때: 화면때 }], 폴더, new Set(), null);
      return [r.때('m/A.spec.ts'), r.때('m/B.spec.ts')];
    };
    expect(때들(화면('열기', '닫기', '홈'), 1)).toEqual([1, 1]);
    expect(때들(`// 홈 화면\n${화면('열기', '닫기', '홈')}`, 2)).toEqual([1, 1]);
    expect(때들(화면('열기', '나가기', '홈'), 3)).toEqual([1, 1]);
    expect(때들(화면('들어가기', '나가기', '홈'), 4)).toEqual([4, 1]);
    expect(때들(화면('들어가기', '나가기', '메인'), 5)).toEqual([4, 5]);
  });

  it('맨 위 실행문을 수정하면 그 파일을 가져다 쓰는 케이스가 모두 늦어지고, import 를 다른 파일로 바꾸면 그 이름을 쓰는 함수가 바뀐 것으로 본다', () => {
    const 폴더 = 결과폴더();
    const C = 케이스("import { 로그인 } from './helpers/login.js';", 'await 로그인(app);');
    const D = 케이스("import { 이름 } from './helpers/login.js';", 'await app.쉬기(이름.length);');
    const 로그인 = (어디: string, 말: string) => `import { 기다림 } from './${어디}.js';\nexport const 이름 = '로그인';\nexport async function 로그인(app: { 쉬기(n: number): Promise<void> }) { await app.쉬기(기다림); }\nconsole.log('${말}');\n`;
    const 때들 = (글: string, 때: number) => {
      const r = 함수로보기(
        [
          { 경로: 'm/C.spec.ts', 글: C, 때: 1 },
          { 경로: 'm/D.spec.ts', 글: D, 때: 1 },
          { 경로: 'm/helpers/login.ts', 글, 때 },
          { 경로: 'm/helpers/wait.ts', 글: 'export const 기다림 = 1000;\n', 때: 1 },
          { 경로: 'm/helpers/wait2.ts', 글: 'export const 기다림 = 1000;\n', 때: 1 },
        ],
        폴더,
        new Set(),
        null,
      );
      return [r.때('m/C.spec.ts'), r.때('m/D.spec.ts')];
    };
    expect(때들(로그인('wait', '불러옴'), 1)).toEqual([1, 1]);
    expect(때들(로그인('wait', '읽음'), 2)).toEqual([2, 2]);
    expect(때들(로그인('wait2', '읽음'), 3)).toEqual([3, 2]);
  });

  it('상위 클래스 메서드가 부르는 메서드를 하위 클래스가 override 하면 override 를 수정했을 때 하위 클래스를 쓰는 케이스가 늦어진다(상위가 abstract 여도 같다)', () => {
    const G = 케이스("import { 로그인화면 } from './pages/login.page.js';", 'await new 로그인화면(app).들어가기();');
    const 바탕 = (추상: boolean) =>
      `export ${추상 ? 'abstract ' : ''}class 바탕화면 {\n  constructor(protected app: { 누르기(x: string): Promise<void> }) {}\n  async 들어가기() { await this.채우기(); }\n  ${추상 ? 'abstract 채우기(): Promise<void>;' : "async 채우기() { await this.app.누르기('바탕'); }"}\n}\n`;
    const 로그인 = (말: string) => `import { 바탕화면 } from './base.page.js';\nexport class 로그인화면 extends 바탕화면 {\n  async 채우기() { await this.app.누르기('${말}'); }\n}\n`;
    for (const 추상 of [false, true]) {
      const 폴더 = 결과폴더();
      const 때 = (글: string, 글때: number) =>
        함수로보기([{ 경로: 'm/G.spec.ts', 글: G, 때: 1 }, { 경로: 'm/pages/base.page.ts', 글: 바탕(추상), 때: 1 }, { 경로: 'm/pages/login.page.ts', 글, 때: 글때 }], 폴더, new Set(), null).때('m/G.spec.ts');
      expect(때(로그인('아이디'), 1)).toBe(1);
      expect(때(로그인('비밀번호'), 2)).toBe(2);
    }
  });

  it('맨 위 값의 초기화가 함수를 부르면 import 만 해도 실행되어, 그 값을 쓰지 않는 케이스도 초기화나 초기화가 부르는 함수를 수정하면 늦어진다', () => {
    const 폴더 = 결과폴더();
    const H = 케이스("import { 누르기 } from './helpers/env.js';", 'await 누르기(app);');
    const 환경 = (준비: string) =>
      `import { 등록, 다른등록 } from './hooks.js';\nexport const 준비됨 = ${준비}();\nexport async function 누르기(app: { 누르기(x: string): Promise<void> }) { await app.누르기('확인'); }\n`;
    const 훅 = (말: string) => `export function 등록() { return '${말}'; }\nexport function 다른등록() { return 1; }\n`;
    const 때 = (환경글: string, 환경때: number, 훅글: string, 훅때: number) =>
      함수로보기([{ 경로: 'm/H.spec.ts', 글: H, 때: 1 }, { 경로: 'm/helpers/env.ts', 글: 환경글, 때: 환경때 }, { 경로: 'm/helpers/hooks.ts', 글: 훅글, 때: 훅때 }], 폴더, new Set(), null).때('m/H.spec.ts');
    expect(때(환경('등록'), 1, 훅('훅'), 1)).toBe(1);
    expect(때(환경('등록'), 1, 훅('새 훅'), 2)).toBe(2);
    expect(때(환경('다른등록'), 3, 훅('새 훅'), 2)).toBe(3);
  });

  it('타입을 몰라 따라가지 못한 이름과 인터페이스로 받은 멤버는 같은 이름의 함수에 잇는다', () => {
    const 폴더 = 결과폴더();
    const E = 케이스('', "await app.화면('홈').열기();");
    const F = 케이스("import { 홈화면 } from './pages/home.page.js';\nimport { 열어보기 } from './helpers/open.js';", 'await 열어보기(new 홈화면(app));');
    const 열기 = "export interface 화면 { 열기(): Promise<void> }\nexport async function 열어보기(s: 화면) { await s.열기(); }\n";
    const 때들 = (화면글: string, 화면때: number) => {
      const r = 함수로보기(
        [
          { 경로: 'm/E.spec.ts', 글: E, 때: 1 },
          { 경로: 'm/F.spec.ts', 글: F, 때: 1 },
          { 경로: 'm/helpers/open.ts', 글: 열기, 때: 1 },
          { 경로: 'm/pages/home.page.ts', 글: 화면글, 때: 화면때 },
        ],
        폴더,
        new Set(),
        null,
      );
      return [r.때('m/E.spec.ts'), r.때('m/F.spec.ts')];
    };
    expect(때들(화면('열기', '닫기', '홈'), 1)).toEqual([1, 1]);
    expect(때들(화면('열기', '나가기', '홈'), 2)).toEqual([1, 1]);
    expect(때들(화면('들어가기', '나가기', '홈'), 3)).toEqual([3, 3]);
  });

  it('다시 내보내는 줄을 바꿔 같은 이름이 다른 함수를 가리키게 되면 그 이름을 쓰는 케이스가 늦어진다', () => {
    const 폴더 = 결과폴더();
    const K = 케이스("import { 열기 } from './pages/index.js';", 'await 열기(app);');
    const 함수 = (말: string) => `export async function 열기(app: { 누르기(x: string): Promise<void> }) { await app.누르기('${말}'); }\n`;
    const 때 = (모음: string, 모음때: number) =>
      함수로보기(
        [
          { 경로: 'm/K.spec.ts', 글: K, 때: 1 },
          { 경로: 'm/pages/index.ts', 글: 모음, 때: 모음때 },
          { 경로: 'm/pages/a.ts', 글: 함수('가'), 때: 1 },
          { 경로: 'm/pages/b.ts', 글: 함수('나'), 때: 1 },
        ],
        폴더,
        new Set(),
        null,
      ).때('m/K.spec.ts');
    expect(때("export { 열기 } from './a.js';\n", 1)).toBe(1);
    expect(때("export { 열기 } from './b.js';\n", 2)).toBe(2);
  });
});

describe('함수로보기: 표본 닿음', () => {
  const 도우미 = (로그아웃: string, 끝 = '') =>
    `type 앱 = { click(이름: string): Promise<void> };\nexport async function 로그인(app: 앱) { await app.click('로그인'); }\nexport async function 로그아웃(app: 앱) { await app.click('${로그아웃}'); }\n${끝}`;
  const G = 케이스("import { 로그인 } from './helpers/login.js';\nimport { 둘러보기 } from './helpers/tour.js';", 'await 로그인(app); await 둘러보기(app);');
  const H = 케이스("import { 로그아웃 } from './helpers/login.js';", 'await 로그아웃(app);');
  const 둘러보기 = "export async function 둘러보기(app: { click(이름: string): Promise<void> }) { await app.click('둘러보기'); }\n";
  const 닿음들 = (지금: string, 기준: string) => {
    const 파일들 = [
      { 경로: 'm/G.spec.ts', 글: G, 때: 1 },
      { 경로: 'm/H.spec.ts', 글: H, 때: 1 },
      { 경로: 'm/helpers/login.ts', 글: 지금, 때: 2 },
      { 경로: 'm/helpers/tour.ts', 글: 둘러보기, 때: 2 },
    ];
    const r = 함수로보기(파일들, 결과폴더(), new Set(['m/helpers/login.ts', 'm/helpers/tour.ts']), new Map([['tests/m/helpers/login.ts', 기준]]));
    return [r.닿음('m/G.spec.ts').sort(), r.닿음('m/H.spec.ts').sort()];
  };

  it('기준 글과 달라진 함수를 쓰는 파일만 닿고, 기준 글이 없는 신규 파일은 함수가 다 달라진 것으로 본다', () => {
    expect(닿음들(도우미('나가기'), 도우미('로그아웃'))).toEqual([['m/helpers/tour.ts'], ['m/helpers/login.ts']]);
  });

  it('맨 위 실행문이 달라진 파일은 그 파일을 가져다 쓰는 케이스 모두에 닿는다', () => {
    expect(닿음들(도우미('로그아웃', "console.log('불러옴');\n"), 도우미('로그아웃'))).toEqual([['m/helpers/login.ts', 'm/helpers/tour.ts'], ['m/helpers/login.ts']]);
  });

  it('import 한 이름이 기준과 다른 파일을 가리키면 그 파일을 가져다 쓰는 케이스 모두에 닿는다', () => {
    const 대기 = (어디: string) => `import { 기다림 } from './${어디}.js';\n${도우미('로그아웃')}export const 쉬기 = () => 기다림;\n`;
    const 파일들 = [
      { 경로: 'm/H.spec.ts', 글: H, 때: 1 },
      { 경로: 'm/helpers/login.ts', 글: 대기('wait2'), 때: 2 },
      { 경로: 'm/helpers/wait.ts', 글: 'export const 기다림 = 1;\n', 때: 1 },
      { 경로: 'm/helpers/wait2.ts', 글: 'export const 기다림 = 1;\n', 때: 1 },
    ];
    expect(함수로보기(파일들, 결과폴더(), new Set(['m/helpers/login.ts']), new Map([['tests/m/helpers/login.ts', 대기('wait')]])).닿음('m/H.spec.ts')).toEqual(['m/helpers/login.ts']);
    expect(함수로보기(파일들, 결과폴더(), new Set(['m/helpers/login.ts']), new Map([['tests/m/helpers/login.ts', 대기('wait2')]])).닿음('m/H.spec.ts')).toEqual([]);
  });
});
