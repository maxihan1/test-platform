// 자식 세션의 실행 명령이 관리 서버에 준비 · 잠금을 요청하는 중계 — 에이전트 토큰은 에이전트 밖으로 안 나간다 (작성-환경.md "작성 중 실행 전 준비" · ARL-F5-01)

import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { 인증헤더 } from './authoring-io.js';

/**
 * 이 컴퓨터 안(127.0.0.1)에서만 열리는 주소를 연다. 경로에 매번 새 비밀 글자를 넣어 같은 컴퓨터의 다른 프로세스가 짐작해 부르지 못하게 한다.
 * POST <주소> 는 POST /api/authoring/requests/<번호>/prep 로, DELETE <주소>/<hold> 는 그 hold 풀기로 넘긴다. 그 밖은 404 다
 */
export async function 준비중계열기(서버: { 주소기지: string; 토큰: string }, 번호: number, 부르기: typeof fetch = fetch): Promise<{ 주소: string; 닫기: () => Promise<void> }> {
  const 비밀 = `/${randomUUID()}`;
  const 갈곳 = `${서버.주소기지}/api/authoring/requests/${String(번호)}/prep`;
  const 중계 = createServer((req, res) => {
    const 길 = req.url ?? '';
    const 풀기 = req.method === 'DELETE' && 길.startsWith(`${비밀}/`) ? 길.slice(비밀.length + 1) : null;
    if (!(req.method === 'POST' && 길 === 비밀) && (풀기 === null || 풀기 === '' || 풀기.includes('/'))) {
      res.writeHead(404).end();
      return;
    }
    let 글 = '';
    req.on('data', (c: Buffer) => {
      글 += c.toString();
    });
    req.on('end', () => {
      // 관리 서버는 한 번에 50초까지 기다린다 — 그보다 길게 잡는다
      const 보냄 =
        풀기 === null
          ? 부르기(갈곳, { method: 'POST', headers: { ...인증헤더(서버.토큰), 'content-type': 'application/json' }, body: 글, signal: AbortSignal.timeout(80_000) })
          : 부르기(`${갈곳}/${풀기}`, { method: 'DELETE', headers: 인증헤더(서버.토큰), signal: AbortSignal.timeout(30_000) });
      보냄.then(
        async (r) => res.writeHead(r.status, { 'content-type': 'application/json' }).end(await r.text()),
        (e: unknown) => res.writeHead(502, { 'content-type': 'application/json' }).end(JSON.stringify({ error: 'RELAY', detail: e instanceof Error ? e.message : String(e) })),
      );
    });
  });
  await new Promise<void>((r) => 중계.listen(0, '127.0.0.1', r));
  return {
    주소: `http://127.0.0.1:${String((중계.address() as AddressInfo).port)}${비밀}`,
    닫기: () => new Promise((r) => 중계.close(() => r())),
  };
}
