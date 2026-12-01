// npm run check:tests 진입점. 스캐너를 DB 없이 돌려 SPEC §4 K표의 케이스 파일 규칙을 검사한다.
// CI(.github/workflows/ci.yml)와 pre-push 훅이 이 이름으로 부르므로 위반이 있으면 exit 1 해야 한다

import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { promisify } from 'node:util';

import type { JsonSchema } from '@platform/kit';

import { 계획읽기, 계획파일 } from './devicePlan.js';
import { checkProcedure, checkSource, checkSpec, formatViolation, k23, k24, RULES, type SourceResult, type Violation } from './rules.js';
import { 케이스빌린쉬기 } from './fixedWait.js';
import { checkNonCase, nonCaseFiles } from './pageObject.js';
import { checkRegistration, k8, type ListReport } from './registration.js';
import { caseFiles, duplicatesWith, scan, testsRoot } from './scanner.js';

const run = promisify(execFile);

async function registration(files: string[], filters: string[]): Promise<Violation[]> {
  // 스캔이 PLATFORM_SCAN=1을 켜 두면 자식 playwright도 그대로 물려받아 테스트를 하나도 등록하지 않는다.
  // 그러면 멀쩡한 파일이 전부 K8 위반으로 찍힌다. 자식에게는 지우고 넘긴다
  const env = { ...process.env };
  delete env.PLATFORM_SCAN;

  let stdout: string;
  try {
    ({ stdout } = await run('npx', ['playwright', 'test', '--list', '--reporter=json', ...filters], {
      env,
      maxBuffer: 32 * 1024 * 1024,
    }));
  } catch (err) {
    // 수집이 깨져도 playwright는 JSON을 stdout에 뱉고 종료 코드만 1이 된다. 그 JSON에 사유가 들어 있다
    const partial = (err as { stdout?: unknown }).stdout;
    if (typeof partial !== 'string' || partial.trim() === '') {
      return [k8('(playwright)', `--list를 돌리지 못했다: ${err instanceof Error ? err.message : String(err)}`)];
    }
    stdout = partial;
  }

  try {
    return checkRegistration(JSON.parse(stdout) as ListReport, files);
  } catch (err) {
    return [k8('(playwright)', `--list 출력을 읽지 못했다: ${err instanceof Error ? err.message : String(err)}`)];
  }
}

async function main(): Promise<void> {
  // CI 가 초안이 아닌 PR 에서 켠다. 작성 중(초안)에는 보류 케이스가 정상이라 기본은 끈다
  const noHeld = process.argv.includes('--no-held');
  const root = testsRoot();
  // 파일을 주면 그 파일만 본다 — 작성 보조가 맡은 파일을 검사할 때 1,112건을 다 보면 한 번에 중간값 106초였다 (PRD-F14-04)
  const only = process.argv.slice(2).filter((a) => !a.startsWith('--')).map((a) => resolve(a));
  const scoped = only.length > 0;
  const rel = (file: string): string => relative(root, file);
  // 틀린 경로를 조용히 넘기면 「통과」가 거짓이 된다. 테스트 폴더 밖이면 tcId 경로 기준이 달라 겹침 · 등록을 엉뚱하게 견준다
  const bad = only.filter((f) => !existsSync(f) || rel(f).startsWith('..'));
  if (bad.length > 0) {
    console.error(`[check:tests] 없거나 테스트 폴더(${root}) 밖인 파일: ${bad.join(' · ')}`);
    process.exitCode = 2;
    return;
  }
  const files = scoped ? only.filter((f) => f.endsWith('.spec.ts')) : await caseFiles(root);

  const violations: Violation[] = [];
  const 읽은 = new Map<string, SourceResult>();

  for (const file of files) {
    const text = await readFile(file, 'utf8');
    const result = checkSource(rel(file), text);
    violations.push(...result.violations, ...케이스빌린쉬기(rel(file), file, text));
    읽은.set(rel(file), result);
  }

  // 케이스가 아닌 .ts 는 K7 만 진다. registration 쪽에 섞으면 테스트가 없다고 K8 로 잘못 찍힌다. 나누기 계획은 아래 K24 가 본다
  for (const file of scoped ? only.filter((f) => !f.endsWith('.spec.ts') && basename(f) !== 계획파일) : await nonCaseFiles(root)) {
    violations.push(...checkNonCase(rel(file), await readFile(file, 'utf8')));
  }

  // 맡은 파일만 볼 때는 넘겨받은 계획만 본다 — 보조 AI 가 케이스를 고쳐 남의 계획 줄이 어긋나도 계획은 메인 AI 가 케이스 리뷰 때 고친다
  const 계획들 = scoped
    ? only.filter((f) => basename(f) === 계획파일)
    : (await readdir(root, { recursive: true })).filter((p) => basename(p) === 계획파일 && !p.split(/[\\/]/).includes('node_modules')).map((p) => join(root, p));
  for (const file of 계획들) violations.push(...k24(rel(file), (await 계획읽기(dirname(file)))?.문제 ?? []));

  const scanned = await scan(root, scoped ? files : undefined);
  const { specs, failures } = scanned;
  const duplicates = scoped ? await duplicatesWith(specs, root) : scanned.duplicates;

  for (const failure of failures) {
    violations.push(k8(failure.file, `명세를 읽지 못했다: ${failure.message}`));
  }
  for (const duplicate of duplicates) {
    const [first, second] = duplicate.files;
    violations.push({
      file: second,
      line: (읽은.get(second)?.caseLines.get(duplicate.tcId) ?? 읽은.get(second)?.propLines)?.get('tcId') ?? 1,
      rule: 'K2',
      what: `tcId ${duplicate.tcId}이 ${first}와 겹친다`,
      why: '검색·이력·문서 번호가 깨진다',
    });
  }
  // 프로시저 파일은 케이스 여럿이 한 파일이다 — 키 줄을 케이스 번호로 찾는다
  const 프로시저 = new Map<string, string>();
  // 멀티 디바이스 프로시저의 안 케이스 입력값 — K23 은 프로시저마다 한 번 본다
  const 두대프로시저 = new Map<string, JsonSchema[]>();
  for (const spec of specs) {
    const 줄 = 읽은.get(spec.filePath);
    violations.push(...checkSpec(spec.filePath, spec, (spec.procId === undefined ? 줄?.propLines : 줄?.caseLines.get(spec.tcId)) ?? new Map(), { noHeld }));
    if (spec.procId !== undefined) 프로시저.set(spec.filePath, spec.procId);
    if (spec.procId !== undefined && spec.devices === 2) 두대프로시저.set(spec.filePath, [...(두대프로시저.get(spec.filePath) ?? []), spec.paramSchema]);
  }
  for (const [file, schemas] of 두대프로시저) violations.push(...k23(file, 읽은.get(file)?.propLines.get('devices') ?? 1, schemas));
  // 프로시저 번호가 곧 파일 이름이라 맡은 파일만 볼 때도 같은 이름의 다른 파일로 겹침을 본다
  const 모든파일 = scoped ? (await caseFiles(root)).map(rel) : files.map(rel);
  for (const [file, procId] of 프로시저) {
    const 겹친 = new Set([
      ...[...프로시저].filter(([f, id]) => f !== file && id === procId).map(([f]) => f),
      ...모든파일.filter((f) => f !== file && basename(f) === `${procId}.spec.ts`),
    ]);
    violations.push(...checkProcedure(file, procId, 읽은.get(file)?.propLines ?? new Map(), [...겹친]));
  }

  // 맡은 케이스가 없으면(Page Object 만 맡음) 등록 검사를 건너뛴다 — 거르개 없이 부르면 저장소 전체를 수집한다
  // Playwright 는 거르개를 정규식으로 읽는다 — 괄호 · 더하기가 든 파일 이름이 저를 못 찾지 않게 글자를 이스케이프한다
  const filters = scoped ? files.map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) : [];
  if (!scoped || files.length > 0) violations.push(...(await registration(files.map(rel), filters)));

  if (violations.length === 0) {
    // 프로시저 파일 하나에 케이스가 여럿이라 파일이 아니라 읽은 케이스를 센다
    console.log(`[check:tests] ${scoped ? `맡은 파일 ${only.length}개 · 케이스` : '케이스'} ${specs.length}건 · SPEC §4 규칙 ${RULES[0]}~${RULES[RULES.length - 1]} 통과`);
    return;
  }

  violations.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  for (const violation of violations) console.error(formatViolation(violation));
  console.error(`\n[check:tests] 위반 ${violations.length}건 — SPEC §4 케이스 파일 규칙을 보라.`);
  process.exitCode = 1;
}

await main();
