// K8 — Playwright 가 파일마다 테스트 1개를 등록하는지 본다 (SPEC §4 K표). rules.ts 가 300줄을 넘어 떼어 냈다

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import type { Violation } from './rules.js';

const run = promisify(execFile);

// 저장소 전체 목록 JSON 이 2026-12-07 에 30MB 였다. 상한을 아예 없애면 문자열 한계(약 512MB)에서 K8 줄 없이 프로세스가 죽어 넉넉한 유한 값으로 둔다
const LIST_MAX_BUFFER = 256 * 1024 * 1024;

export const K8_WHY = '문법 오류나 import 실패로 케이스가 등록되지 않는다';

export function k8(file: string, what: string, line = 1): Violation {
  return { file, line, rule: 'K8', what, why: K8_WHY };
}

export interface ListSuite {
  file?: string;
  specs?: { title?: string }[];
  suites?: ListSuite[];
}

export interface ListReport {
  errors?: { message?: string; location?: { file?: string; line?: number } }[];
  suites?: ListSuite[];
}

// 같은 제목이 프로젝트(desktop·mobile) 수만큼 겹쳐 나온다. 제목 가짓수로 세야 파일당 1건이 잡힌다 (LEARNINGS WS-C)
function titlesIn(suite: ListSuite, into: Set<string>): void {
  for (const s of suite.specs ?? []) if (s.title !== undefined) into.add(s.title);
  for (const nested of suite.suites ?? []) titlesIn(nested, into);
}

export function checkRegistration(report: ListReport, files: string[]): Violation[] {
  const out: Violation[] = [];

  for (const err of report.errors ?? []) {
    out.push(
      k8(err.location?.file ?? '(수집)', `테스트를 수집하지 못했다: ${err.message ?? '사유 없음'}`, err.location?.line ?? 1),
    );
  }

  const titles = new Map<string, Set<string>>();
  for (const suite of report.suites ?? []) {
    if (suite.file === undefined) continue;
    const bucket = titles.get(suite.file) ?? new Set<string>();
    titlesIn(suite, bucket);
    titles.set(suite.file, bucket);
  }

  for (const file of files) {
    const found = titles.get(file);
    if (found === undefined || found.size === 0) {
      out.push(k8(file, 'playwright가 이 파일에서 테스트를 하나도 등록하지 않았다'));
    } else if (found.size !== 1) {
      // 프로시저 파일도 테스트는 하나다 — 케이스 여럿이 그 테스트 하나 안에서 돈다
      out.push(k8(file, `등록된 테스트가 ${found.size}개다. 파일 1개 = 테스트 1개여야 한다(케이스 1건 또는 프로시저 1개)`));
    }
  }

  return out;
}

export async function registration(files: string[], filters: string[]): Promise<Violation[]> {
  // 스캔이 PLATFORM_SCAN=1을 켜 두면 자식 playwright도 그대로 물려받아 테스트를 하나도 등록하지 않는다.
  // 그러면 멀쩡한 파일이 전부 K8 위반으로 찍힌다. 자식에게는 지우고 넘긴다
  const env = { ...process.env };
  delete env.PLATFORM_SCAN;

  let stdout: string;
  try {
    ({ stdout } = await run('npx', ['playwright', 'test', '--list', '--reporter=json', ...filters], {
      env,
      // 목록 JSON 은 케이스 수만큼 커진다. 32MB 상한에서 잘려 큰 작성 PR 의 반영이 전부 막혔다(2026-12-07 MDW #16199)
      maxBuffer: LIST_MAX_BUFFER,
    }));
  } catch (err) {
    // 잘린 JSON 을 읽으면 원인이 안 보이는 파싱 오류만 남는다
    if ((err as { code?: unknown }).code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
      return [k8('(playwright)', `--list 출력이 ${LIST_MAX_BUFFER / 1024 / 1024}MB 를 넘어 끝까지 읽지 못했다`)];
    }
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
