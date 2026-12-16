// 보류 반영이 적을 글을 계산한다 — 값 적기 · 제거 · 케이스 목록 문서 · 나누기 계획 · 남은 보류와 비밀번호 거절 (도메인/작성 §3.6 "★ 보류 케이스" 반영)
// authoring-held-merge 가 300줄을 넘지 않게 뗐다

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { 줄번호 } from '../apps/admin/src/catalog/devicePlan.js';

import { 모양보기 } from './authoring-child.js';
import { type 보류입력, 보류남은번호들, 케이스tcId들, 표고치기 } from './authoring-held-apply.js';
import { 보류반영, 절케이스빼기 } from './authoring-held-proc.js';
import { 계획번호바꾸기 } from './authoring-json-merge.js';
import { 계정섞였나 } from './authoring-reverse.js';

/** 보류 값을 적을 글. 커밋한 뒤에 관문이 돌아서 케이스 코드가 돌며 바꾼 것은 커밋에 안 들어간다 */
export interface 쓸것 {
  쓰기: Map<string, string>;
  지우기: string[];
}

export function 케이스들(트리: string): { 경로: string; 글: string }[] {
  const 뿌리 = join(트리, 'tests');
  if (!existsSync(뿌리)) return [];
  return readdirSync(뿌리, { recursive: true, encoding: 'utf8' })
    .filter((p) => p.endsWith('.spec.ts') && 모양보기(트리, join('tests', p)).종류 === '파일')
    .map((p) => ({ 경로: join('tests', p), 글: readFileSync(join(뿌리, p), 'utf8') }));
}

/** 넣은 값이 비밀번호 원문이면 거절한다 — 사람이 값 칸에 계정을 적으면 그대로 코드에 박혀 저장소로 나간다 */
export const 비밀거절 = '넣은 값에 테스트 계정 비밀번호가 들어 있어 올리지 않았다';

export function 계산(
  트리: string,
  서비스: string,
  held: Record<string, 보류입력>,
  비밀: readonly string[],
): 쓸것 | { 사유: string } {
  const 모두 = 케이스들(트리);
  const 쓰기 = new Map<string, string>();
  const 지우기: string[] = [];
  for (const [tcId, 입력] of Object.entries(held)) {
    const 파일 = 모두.find((f) => 케이스tcId들(f.글).includes(tcId));
    if (파일 === undefined) return { 사유: `${tcId} 케이스 파일을 못 찾았다` };
    // 같은 파일에 보류가 여럿이면 앞 고침 결과 위에 적는다 — 원본에서 다시 읽으면 앞 고침을 덮는다
    const r = 보류반영(쓰기.get(파일.경로) ?? 파일.글, tcId, 입력);
    if ('사유' in r) return { 사유: `${tcId}: ${r.사유}` };
    if (r.지움) {
      쓰기.delete(파일.경로);
      지우기.push(파일.경로);
    } else 쓰기.set(파일.경로, r.글);
  }
  const 표 = join('docs', 'cases', `${서비스}.md`);
  const 제거 = Object.entries(held).flatMap(([id, 입력]) => (입력.removed === true ? [id] : []));
  if (제거.length > 0 && existsSync(join(트리, 표))) 쓰기.set(표, 표고치기(제거.reduce(절케이스빼기, readFileSync(join(트리, 표), 'utf8')), 제거));
  // 지운 파일의 줄은 나누기 계획에서도 뺀다 — 남기면 K24 로 반영의 케이스 규칙 검사가 늘 실패한다(2026-12-08 MDA #16230)
  const 지운줄 = 모두.flatMap((f) => (지우기.includes(f.경로) ? [{ 옛: 줄번호(f.글) ?? '' }] : []));
  for (const 계획 of new Set(지우기.map((f) => join('tests', f.split('/')[1] ?? '', 'device-plan.json')))) {
    if (모양보기(트리, 계획).종류 !== '파일') continue;
    const 글 = readFileSync(join(트리, 계획), 'utf8');
    const 새글 = 계획번호바꾸기(글, 지운줄);
    if (새글 !== 글) 쓰기.set(계획, 새글);
  }
  // ⒝ — 입력에 없던 보류까지 본다. 남으면 값 없이 건너뛰는 케이스가 main 에 들어간다. 남은 Fail 보류는 막지 않는다(2026-12-09 사용자 E2)
  const 남음 = 모두
    .filter((f) => !지우기.includes(f.경로))
    .flatMap((f) => 보류남은번호들(쓰기.get(f.경로) ?? f.글, true).map((t) => t ?? f.경로));
  if (남음.length > 0) return { 사유: `보류 표시가 남아 반영하지 않는다: ${남음.join(' · ')}` };
  if (계정섞였나([...쓰기.values()], 비밀)) return { 사유: 비밀거절 };
  return { 쓰기, 지우기 };
}
