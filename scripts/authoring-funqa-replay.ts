// fun QA 실제 플레이만 하는 측정 — 원래 측정의 리포트와 고른 칸(맵 × 인원)의 최선 작전을 받아 그 칸만 플레이하고, 결과를 그 리포트에 덧붙여 끝낸다 (도메인/게임-플레이 "fun QA 작성" "실제 플레이만 다시")
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { 리포트검사, type 펀QA리포트 } from '../apps/admin/src/authoring/funQa.js';
import { 펀QA선택지만들기 } from '../apps/admin/src/authoring/funQaOptions.js';
import { type 펀QA작전, 작전검사 } from '../apps/admin/src/authoring/funQaPlan.js';
import { type 시뮬실제, 설치물없음 } from '../apps/admin/src/authoring/funQaSim.js';
import { type 흐름손, 단계표지, 지도받기 } from './authoring-funqa.js';
import { 따라갈쓰기, 못함, 실제마감ms, 실제읽기, 실제프롬프트, 작전칸들 } from './authoring-funqa-real.js';
import { 실제덧붙이기 } from './authoring-funqa-report.js';
import { 게임자리 } from './authoring-game.js';
import { 지도읽기 } from './authoring-game-find.js';
import { 부른다 } from './authoring-io.js';

type 끝몸 = Record<string, unknown>;

/** 원래 측정의 지금 리포트와 고른 칸의 작전(칸 키) — 서버가 못 주면 이유 */
async function 자료받기(o: 흐름손<unknown>): Promise<{ report: 펀QA리포트; plans: 펀QA작전 } | string> {
  try {
    const 답 = await 부른다(o.통로.주소기지, o.통로.토큰, `/authoring/requests/${o.통로.번호}/funqa-replay?service=${encodeURIComponent(o.접두사)}`);
    const 몸 = 답.몸 as { report?: unknown; plans?: unknown } | null;
    const 리포트 = 리포트검사(몸?.report, o.접두사);
    const 작전 = 작전검사(몸?.plans);
    if (답.status !== 200 || !('리포트' in 리포트) || 작전 === null) return `서버 ${답.status}`;
    return { report: 리포트.리포트, plans: 작전 };
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

export async function 다시플레이흐름<R>(o: 흐름손<R>, 원래: number): Promise<{ 띄움: R | null; 몸: 끝몸 | null }> {
  const 자료 = await 자료받기(o as 흐름손<unknown>);
  if (typeof 자료 === 'string') return { 띄움: null, 몸: { status: 'FAILED', error: `원래 측정 #${원래} 의 리포트나 최선 작전을 받지 못했다(${자료})` } };
  const 칸들 = 작전칸들(자료.plans);
  const 실제들 = new Map<string, 시뮬실제>();
  let 띄움: R | null = null;
  if (typeof o.실제세션 === 'string') for (const c of 칸들) 실제들.set(c.키, 못함(o.실제세션));
  else {
    await o.표지(단계표지.실제);
    try {
      // 세션 글의 지도 경로와 맵 이름은 지금 지도다 — 조작 도우미가 맵에 들어갈 때 읽는다
      const 지도 = await 지도받기(o.통로);
      const 맵이름 = '까닭' in 지도 ? [] : 펀QA선택지만들기(지도읽기(지도.글).줄들).maps;
      if (!('까닭' in 지도)) writeFileSync(join(o.자료, 게임자리.지도), 지도.글);
      const 해시들 = 따라갈쓰기(o.자료, 자료.plans, o.자식);
      const 플레이 = await o.실제세션(실제프롬프트(o.폴더, o.자료, 칸들, 맵이름), 실제마감ms(칸들.length));
      if (플레이.멈춤) return { 띄움: 플레이.띄움, 몸: null };
      띄움 = 플레이.띄움;
      if (!(await o.거두기())) return { 띄움, 몸: null };
      // 설계서는 원래 측정 작업 폴더에 있어 원래 리포트의 칸 데이터로 HP 이름을 정한다
      const HP이름 = 자료.report.sim !== undefined && 설치물없음(자료.report.sim) ? '팀 HP' : '거점 HP';
      for (const c of 칸들) 실제들.set(c.키, 실제읽기(o.자료, c.키, c.웨이브수, 해시들.get(c.키), HP이름));
    } catch (e) {
      const 왜 = `실제 플레이를 준비하지 못했습니다: ${e instanceof Error ? e.message : String(e)}`;
      for (const c of 칸들) if (!실제들.has(c.키)) 실제들.set(c.키, 못함(왜));
    }
  }
  await o.표지(단계표지.리포트);
  const 검 = 리포트검사(실제덧붙이기(자료.report, 실제들), o.접두사);
  return { 띄움, 몸: '까닭' in 검 ? { status: 'FAILED', error: `fun QA 리포트 형태가 틀렸다(코드 결함) — ${검.까닭}` } : { status: 'DONE', result: { funQa: 검.리포트 } } };
}
