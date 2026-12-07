// K8 의 --list 실행이 큰 목록 출력도 끝까지 읽는지 본다. playwright 대신 큰 JSON 을 stdout 에 쓰는 가짜 프로세스를 띄운다

import { promisify } from 'node:util';

import { describe, expect, it, vi } from 'vitest';

// 40MB 는 예전 버퍼 상한 32MB 를 넘긴다
const 가짜 = `process.stdout.write(JSON.stringify({ config: { pad: 'x'.repeat(40 * 1024 * 1024) }, suites: [{ file: 'big/BIG-001.spec.ts', specs: [{ title: 'BIG-001' }] }] }))`;

vi.mock('node:child_process', async (importOriginal) => {
  const 원래 = await importOriginal<typeof import('node:child_process')>();
  const 실행 = promisify(원래.execFile);
  const execFile = Object.assign(() => {
    throw new Error('promisify 로만 부른다');
  }, {
    [promisify.custom]: (_명령: string, _인자: string[], 옵션: object) => 실행(process.execPath, ['-e', 가짜], 옵션),
  });
  return { ...원래, execFile };
});

const { registration } = await import('./registration.js');

describe('registration', () => {
  it('목록 출력이 32MB 를 넘어도 끝까지 읽어 거짓 K8 을 내지 않는다', async () => {
    expect(await registration(['big/BIG-001.spec.ts'], [])).toEqual([]);
  }, 30_000);
});
