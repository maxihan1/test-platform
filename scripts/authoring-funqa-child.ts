// fun QA 자식 프로세스 — AI 가 쓴 세계 코드를 실행하는 검사 · 시뮬을 자식 계정 프로세스로 띄우고 마지막 줄을 읽는다 (도메인/게임-플레이 "fun QA 작성" "검사 넷")
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export type 자식 = { uid: number; gid: number } | null;
/** stderr 에서 보일 한 줄 — 잡히지 않은 예외는 마지막 줄이 늘 "Node.js vX" 라 오류 이름이 든 줄을 찾는다 */
export const 오류줄 = (stderr: string): string => {
  const 줄들 = stderr.trim().split('\n');
  return [...줄들].reverse().find((x) => /\b\w*Error\b/.test(x)) ?? 줄들.at(-1) ?? '';
};
/**
 * AI 가 쓴 세계 코드를 실행하는 일(검사 ② · ③ · 시뮬)은 에이전트 프로세스가 아니라 자식 계정 프로세스로 띄운다 — node:vm 은 보안 경계가 아니다.
 * 표준 출력의 마지막 줄을 돌려준다
 */
export function 자식실행(인자: readonly string[], 자식: 자식, 임시: string, 신호?: AbortSignal): Promise<{ 코드: number | null; 끝줄: string; 오류: string }> {
  return new Promise((끝) => {
    // cwd 는 에이전트 것(저장소)을 물려받는다 — `node --import tsx` 가 tsx 를 cwd 기준으로 찾아서 임시 폴더에서 띄우면 검사 · 시뮬이 시작부터 죽는다(12-09). 자식 계정은 저장소에 쓸 수 없다
    const p = spawn(process.execPath, [...process.execArgv, ...인자], { stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: process.env.PATH ?? '', TMPDIR: 임시, HOME: 임시 }, ...(자식 === null ? {} : { uid: 자식.uid, gid: 자식.gid }) });
    let 출력 = '';
    let 오류 = '';
    // 띄우기 실패(EACCES · ENOENT)는 이 검사 · 시뮬만 실패로 닫는다 — 듣는 곳이 없으면 에이전트 전체가 죽는다
    p.on('error', (e) => 끝({ 코드: null, 끝줄: '', 오류: e.message }));
    p.stdout.on('data', (b: Buffer) => void (출력 = (출력 + b.toString()).slice(-20_000)));
    p.stderr.on('data', (b: Buffer) => void (오류 = (오류 + b.toString()).slice(-2000)));
    const 끄기 = () => p.kill('SIGKILL');
    신호?.addEventListener('abort', 끄기, { once: true });
    p.on('close', (코드) => {
      신호?.removeEventListener('abort', 끄기);
      끝({ 코드, 끝줄: 출력.trim().split('\n').at(-1) ?? '', 오류: 오류줄(오류) });
    });
  });
}
export const 이파일 = (이름: string): string => fileURLToPath(new URL(`./${이름}`, import.meta.url));

/** 앞설계 — 이어서 측정이 앞 측정의 설계를 게임 지도 · 규칙 줄 · 출현과 비교하지 않고 보는 설계 검사 */
export type 검사명 = '설계' | '앞설계' | '결과' | '측정작전' | '싱크' | '지도수정' | '정답지';
export const 검사명들: readonly string[] = ['설계', '앞설계', '결과', '측정작전', '싱크', '지도수정', '정답지'] satisfies readonly 검사명[];
/** 검사 명령(authoring-funqa.ts <자료> 설계|앞설계|결과|측정작전|싱크|지도수정|정답지)을 자식 계정으로 — 틀린 곳 글 목록 */
export async function 검사실행(자료: string, 무엇: 검사명, 자식: 자식, 임시: string): Promise<string[]> {
  const r = await 자식실행([이파일('authoring-funqa.ts'), 자료, 무엇], 자식, 임시);
  if (r.끝줄 === `${무엇} 맞음`) return [];
  return [r.끝줄.startsWith(`${무엇} 틀림 — `) ? r.끝줄.slice(`${무엇} 틀림 — `.length) : `${무엇} 검사를 못 실행했다(${String(r.코드)}) ${r.오류}`];
}
