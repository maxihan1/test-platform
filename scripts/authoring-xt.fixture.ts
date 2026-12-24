// 탐색 처리 테스트가 같이 쓰는 fixture. 가짜 Device VISION(HTTP) · 작은 git 저장소 · AI 자리에 끼우는 함수 (테스트 전용, 제품 코드가 아니다)
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { type IncomingMessage, createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Link } from 'control-cli';

import type { 집은것 } from './authoring-rules.js';
import type { 판 } from './authoring-run.js';
import type { 돌린결과 } from './authoring-spawn.js';
import type { 서비스설정 } from './authoring-token.js';
import { 실행 } from './authoring-xt.js';
import { PNG만들기 } from './authoring-xt-png.js';
import type { 단계 } from './authoring-xt-record.js';
import type { 곁 } from './authoring-xt-run.js';
import type { 띄울것 } from './authoring-xt-session.js';

export const 비밀들 = { 비밀번호: 'pw-secret-1', 어드민키: 'adm-secret-2' };

type 답 = { status: number; body?: unknown };
/** 작은 HTTP 서버. 답을 `null` 로 주면 답하지 않은 채 둔다(멈춘 서버) */
export async function 서버열기(처리: (method: string, url: string, 몸: Buffer, req: IncomingMessage) => 답 | null) {
  const 서버 = createServer((req, res) => {
    const 조각: Buffer[] = [];
    req.on('data', (b: Buffer) => 조각.push(b));
    req.on('end', () => {
      const r = 처리(req.method ?? '', req.url ?? '', Buffer.concat(조각), req);
      if (r === null) return;
      res.writeHead(r.status, { 'content-type': 'application/json' });
      res.end(r.body === undefined ? undefined : JSON.stringify(r.body));
    });
  });
  await new Promise<void>((됐다) => 서버.listen(0, '127.0.0.1', 됐다));
  return { 주소: `http://127.0.0.1:${String((서버.address() as AddressInfo).port)}`, 끊기: () => 서버.closeAllConnections(), 닫기: () => new Promise((됐다) => (서버.closeAllConnections(), 서버.close(됐다))) };
}

export interface 가짜팜 { 주소: string; 빈PC: boolean; 쥔PC: string | null; 닫기: () => Promise<unknown> }
/** PC 한 대뿐인 Device VISION. 할당은 AI 자리의 함수가 `쥔PC` 를 채워 흉내 낸다 */
export async function 팜열기(일: (글: string) => void): Promise<가짜팜> {
  const 팜: 가짜팜 = { 주소: '', 빈PC: true, 쥔PC: null, 닫기: async () => undefined };
  const 서버 = await 서버열기((method, url, 몸) => {
    if (method === 'GET' && url.startsWith('/api/devices')) return { status: 200, body: { value: { devices: [{ serial: 'pc-pc1', state: 팜.빈PC && 팜.쥔PC === null ? 'IDLE' : 'BUSY' }] } } };
    if (method === 'DELETE' && url === '/api/devices/pc-pc1/hold') {
      일(`반납 ${(JSON.parse(몸.toString() || '{}') as { ticket?: string }).ticket ?? '번호표 없음'}`);
      팜.쥔PC = null;
      return { status: 200, body: {} };
    }
    return { status: 404 };
  });
  return Object.assign(팜, { 주소: 서버.주소, 닫기: 서버.닫기 });
}

/** origin/main 이 있는 작은 저장소와, 이전 작성이 남긴 조작 도우미 · 게임 파일 */
export function 저장소만들기(접두사: string, 폴더: string) {
  const 바탕 = realpathSync(mkdtempSync(join(tmpdir(), 'xt-run-')));
  const 원천 = join(바탕, 'repo');
  const git = (...인자: string[]) => execFileSync('git', 인자, { cwd: 원천, stdio: 'pipe' });
  mkdirSync(join(원천, 'tests', 폴더, 'helpers'), { recursive: true });
  writeFileSync(join(원천, 'tests', 폴더, 'helpers', 'main.helper.ts'), 'export const main = 1;\n');
  writeFileSync(join(원천, '.gitignore'), 'node_modules\n');
  git('init', '-q', '-b', 'main');
  git('add', '.');
  git('-c', 'user.name=t', '-c', 'user.email=t@t.invalid', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'init');
  execFileSync('git', ['clone', '-q', '--bare', 원천, join(바탕, 'origin.git')], { stdio: 'pipe' });
  git('remote', 'add', 'origin', join(바탕, 'origin.git'));
  mkdirSync(join(원천, 'node_modules'));
  const 게임바탕 = join(바탕, 'shared');
  mkdirSync(join(게임바탕, 'game-helpers', 접두사), { recursive: true });
  writeFileSync(join(게임바탕, 'game-helpers', 접두사, 'lobby.helper.ts'), 'export const lobby = 1;\n');
  mkdirSync(join(게임바탕, 'game-learn-files', 접두사, 'game-calc'), { recursive: true });
  writeFileSync(join(게임바탕, 'game-learn-files', 접두사, 'game-calc', 'a.json'), '{}');
  const 판: 판 = { 판정: () => true, 모델: { model: 'opus', effort: 'high', fallback: null }, 바탕: join(바탕, 'work'), 게임바탕, 원천, 원격주소: join(바탕, 'origin.git'), 계정: null, 호스트로: {} };
  return { 바탕, 판, 설정: { 서버들: [], 폴더: { 폴더 }, 제외: [], 게임: true, 종류: 'APP' } as unknown as 서비스설정, 삭제: () => rmSync(바탕, { recursive: true, force: true }) };
}

export const 가져온것 = (id: number, 덮어: object = {}): 집은것 => ({
  id, kind: 'EXPLORE', params: {}, gamePlatform: 'windows', gamePads: [], mcpKey: 'mcj_secret-key',
  accounts: [{ env: 'qa', baseUrl: 'https://game.test', role: '일반 회원', loginId: 'user1', loginPassword: 비밀들.비밀번호 }],
  adminKey: { env: 'qa', baseUrl: 'https://game.test', header: 'authorization', value: `Bearer ${비밀들.어드민키}` }, ...덮어,
});

const 화면 = PNG만들기({ 가로: 2, 세로: 2, 채널: 3, 값: Buffer.alloc(12, 7) });
const 게임: Link = async (cmd) => {
  const c = cmd as unknown as { cmd: string };
  return (c.cmd === 'screenshot' ? { ok: true, png: 화면.toString('base64') } : c.cmd === 'errors' ? { ok: true, last: 0, errors: [] } : { ok: true }) as never;
};

/** AI 가 하는 일. 진짜 기록 명령을 부르고, 할당 명령이 남기는 파일을 같은 이름으로 남긴다 */
export interface AI손 {
  적기: (명령: string, 값: unknown) => Promise<string>;
  할당: () => void;
  /** 중단이나 마감으로 끊길 때까지 기다린다 */
  끊길때까지: () => Promise<void>;
  o: 띄울것;
}
export type 각본 = Partial<Record<단계, (ai: AI손) => Promise<Partial<돌린결과> | void>>>;

export function AI자리(팜: 가짜팜, 각본: 각본, 본: (o: 띄울것) => void = () => undefined): 곁['띄우기'] {
  let 대화 = 0;
  return async (o) => {
    본(o);
    const 이어서 = o.인자.includes('--resume') ? o.인자[o.인자.indexOf('--resume') + 1]! : null;
    const session_id = 이어서 ?? `talk-${String((대화 += 1))}`;
    const ai: AI손 = {
      o,
      적기: async (명령, 값) => (await 실행([명령, JSON.stringify(값)], o.트리, o.환경 as NodeJS.ProcessEnv, 게임)).글,
      할당: () => {
        const 폴더 = join(o.트리, '.control-cli');
        mkdirSync(폴더, { recursive: true });
        for (const [이름, 글] of [['ticket', `ticket-${session_id}`], ['held', 'pc-pc1'], ['held-session', `rec-${session_id}`]] as const) writeFileSync(join(폴더, 이름), 글);
        팜.쥔PC = 'pc-pc1';
      },
      끊길때까지: () => new Promise((됐다) => {
        if (o.신호.aborted || o.끊기.aborted) 됐다();
        for (const s of [o.신호, o.끊기]) s.addEventListener('abort', () => 됐다(), { once: true });
      }),
    };
    const 줄 = (v: object) => (o.흘림줄(JSON.stringify(v)), JSON.stringify(v));
    const 시작 = 줄({ type: 'system', subtype: 'init', session_id });
    const 말 = 줄({ type: 'assistant', session_id, message: { id: `m-${session_id}-${o.단계}`, model: 'opus', content: [{ type: 'text', text: `${o.단계} 를 시작한다` }], usage: { input_tokens: 10, output_tokens: 5 } } });
    const r = (await 각본[o.단계]?.(ai)) ?? {};
    const 끊긴 = o.신호.aborted || o.끊기.aborted;
    return {
      코드: 끊긴 ? null : 0, 오류: '', 시간초과: false, 멈춤으로죽음: o.신호.aborted, ...(o.끊기.aborted && !o.신호.aborted ? { 마감으로끊김: true as const } : {}),
      낸것: `${시작}\n${말}\n${끊긴 ? '' : JSON.stringify({ type: 'result', session_id, result: '완료', usage: { input_tokens: 10, output_tokens: 5 } })}`, ...r,
    };
  };
}

/** 폴더 아래 모든 파일의 길과 글 */
export const 모든파일 = (자리: string): { 길: string; 글: string }[] =>
  readdirSync(자리, { recursive: true, withFileTypes: true }).flatMap((e) => (e.isFile() ? [{ 길: join(e.parentPath, e.name), 글: readFileSync(join(e.parentPath, e.name), 'utf8') }] : []));

export const 의심값 = (이름: string, 덮어: object = {}) => ({
  title: `${이름} 제목`, steps: ['상점을 연다', `${이름} 물약을 산다`], look: '골드와 물약 수', expected: `${이름} 기대한다`, actual: `${이름} 실제 결과다`, basis: 'INCONSISTENT', basisText: '다른 물건과 다르다', tries: 3, hits: 2, ...덮어,
});
