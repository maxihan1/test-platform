// 디바이스 실행의 Playwright 띄우기 검사. 실행 도중 갱신된 앱 링크를 세션마다 읽는지 본다 (도메인/작성 §3.6 "링크 갈아 끼우기")
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 데이터남기나, 돌리기 } from './authoring-run3-phone-base.js';

const 폴더들: string[] = [];
afterEach(() => {
  for (const d of 폴더들.splice(0)) rmSync(d, { recursive: true, force: true });
});

function 가짜만들기(트리: string, 본문: string): string {
  const 가짜 = join(트리, 'bin');
  mkdirSync(가짜);
  writeFileSync(join(가짜, 'pw.mjs'), 본문);
  writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nexec node "${join(가짜, 'pw.mjs')}"\n`, { mode: 0o755 });
  return `${가짜}:${process.env.PATH ?? ''}`;
}

describe('돌리기', () => {
  it('한 Playwright 실행 도중 에이전트가 링크 파일을 갱신하면 다음 세션은 새 링크로 설치한다', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'phone-base-'));
    폴더들.push(트리);
    // 가짜 Playwright 는 kit 처럼 세션을 열 때마다 process.env.PLATFORM_APP 을 읽는다. 첫 세션 뒤 에이전트가 링크를 갱신한다
    const PATH = 가짜만들기(
      트리,
      `import { appendFileSync, writeFileSync } from 'node:fs';
process.env.PLATFORM_OUTPUT_ID = 'npm 처럼 env 에 값을 쓴다';
const 적기 = () => appendFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, process.env.PLATFORM_APP + '\\n');
적기();
writeFileSync(process.env.AUTHORING_APP_FILE, 'https://qa.test/apk?exp=2&sig=new\\n');
적기();
`,
    );
    const 링크파일 = join(트리, 'app-link.txt');
    writeFileSync(링크파일, 'https://qa.test/apk?exp=1&sig=old\n');

    const env = { ...process.env, PATH, AUTHORING_APP_FILE: 링크파일, PLATFORM_APP: 'https://qa.test/apk?exp=0&sig=start' };
    expect(await 돌리기(트리, 트리, 'gate3-app-1', ['m/a.spec.ts'], {}, 60_000, env)).toBe(0);

    expect(readFileSync(join(트리, 'gate3-app-1.json'), 'utf8').trim().split('\n')).toEqual(['https://qa.test/apk?exp=1&sig=old', 'https://qa.test/apk?exp=2&sig=new']);
  });

  it('링크 파일이 없으면 받은 PLATFORM_APP 을 그대로 쓴다', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'phone-base-'));
    폴더들.push(트리);
    const PATH = 가짜만들기(트리, `import { writeFileSync } from 'node:fs';\nwriteFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, process.env.PLATFORM_APP);\n`);

    const env = { ...process.env, PATH, AUTHORING_APP_FILE: join(트리, '없음.txt'), PLATFORM_APP: '/apk/g.apk' };
    expect(await 돌리기(트리, 트리, 'gate3-app-1', ['m/a.spec.ts'], {}, 60_000, env)).toBe(0);

    expect(readFileSync(join(트리, 'gate3-app-1.json'), 'utf8')).toBe('/apk/g.apk');
  });
});

describe('데이터남기나 — 앱 데이터를 남기는 케이스끼리 붙여 실행하려고 선언을 읽는다', () => {
  it('본문 앞 선언의 keepAppData: true 만 남기기로 본다. 한 줄 선언도 읽고, 없는 파일 · false · 본문 속 글자는 아니다', () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'keep-'));
    폴더들.push(트리);
    mkdirSync(join(트리, 'tests', 'm'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'm', 'K.spec.ts'), "export const spec = defineCase({\n  tcId: 'M-1',\n  platforms: ['android'],\n  keepAppData: true,\n});\n");
    writeFileSync(join(트리, 'tests', 'm', 'F.spec.ts'), 'export const spec = defineCase({\n  keepAppData: false,\n});\n');
    writeFileSync(join(트리, 'tests', 'm', 'S.spec.ts'), "export const spec = defineCase({ name: 'x' });\n\ntest(spec, async ({ driver }) => {\n  const 글 = 'keepAppData: true 라는 글자';\n});\n");
    writeFileSync(join(트리, 'tests', 'm', 'O.spec.ts'), "export const spec = defineCase({ tcId: 'M-2', platforms: ['android'], keepAppData: true });\n\ntest(spec, async () => {});\n");
    expect(데이터남기나(트리, 'm/O.spec.ts')).toBe(true);
    expect(데이터남기나(트리, 'm/K.spec.ts')).toBe(true);
    expect(데이터남기나(트리, 'm/F.spec.ts')).toBe(false);
    expect(데이터남기나(트리, 'm/S.spec.ts')).toBe(false);
    expect(데이터남기나(트리, 'm/없음.spec.ts')).toBe(false);
  });
});
