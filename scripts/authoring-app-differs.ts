// 앱 · 게임이 기획서와 달라 Fail 인 케이스를 디바이스 돌려 보기 도중에 다시 안 돌리는 표시 — 작성 AI 가 결과 폴더 spec-differs.txt 에 tcId 한 줄씩 적는다
// 값 다름은 케이스를 고칠 일이 없는데 같은 Fail 3회차 규칙에 걸릴 때까지 매번 다시 돌았다(MTA 지난 작성 49건). 표시한 케이스는 다시 실행하지 않는다.
// 그 프로시저의 최종 확인이 남았으면 같이 한 번 돌지만 그 확인 문장 Fail 은 Fail 누적에 안 센다 (2026-12-07 사용자 · ARL D1 · D6)

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { 돌린판 } from './authoring-gate3.js';
import type { 멈춘케이스 } from './authoring-proc-rerun.js';

/** 결과 폴더의 표시 파일 — phone-split-off.txt 처럼 기록(.json) 이 아니라 돌린 기록으로 안 읽힌다 */
export const 다름이름 = 'spec-differs.txt';
export const 다름파일 = (결과폴더: string): string => join(결과폴더, 다름이름);

/** 표시한 tcId — 한 줄에 하나고 첫 단어만 본다(뒤에 메모를 붙여도 된다). 파일이 없으면 빈 목록 */
export function 다름읽기(결과폴더: string): Set<string> {
  const 자리 = 다름파일(결과폴더);
  if (!existsSync(자리)) return new Set();
  return new Set(readFileSync(자리, 'utf8').split('\n').map((줄) => 줄.trim().split(/\s+/)[0] ?? '').filter((t) => t !== ''));
}

/**
 * 표시한 tcId 가 든 이번 대상 파일의 케이스 — 3번 Fail 로 제외한 케이스와 같은 형태라 멈춘파일들이 그대로 다룬다.
 * 프로시저는 `cases` 안 케이스, 옛 꼴은 파일 이름(`<tcId>.spec.ts`)이 케이스 번호다. 보류로 돌린 케이스는 뺀다(멈춘것들과 같다).
 * 옛 꼴 파일은 멈춘파일들이 파일째 멈추고 최종 확인도 프로시저만 실행해서, 가장 늦은 기록이 빨갛기 전에 표시한 것은 안 센다 — 한 번은 돌아 봐야 한다
 */
export function 다름케이스들(표시: ReadonlySet<string>, 대상: Record<string, number>, 목록: (파일: string) => string[] | null, 보류: (파일: string) => ReadonlySet<string>, 판들: ReadonlyMap<string, readonly 돌린판[]>): 멈춘케이스[] {
  if (표시.size === 0) return [];
  const 빨간가 = (파일: string) => [...(판들.get(파일) ?? [])].sort((a, b) => b.시작 - a.시작)[0]?.상태들.includes('unexpected') === true;
  return Object.keys(대상).flatMap((파일): 멈춘케이스[] => {
    const 케이스들 = 목록(파일);
    if (케이스들 === null) return 표시.has(파일.split('/').pop()!.replace(/\.spec\.ts$/, '')) && 보류(파일).size === 0 && 빨간가(파일) ? [{ 파일, tcId: null, 오류: '기획서와 다름 표시' }] : [];
    return 케이스들.filter((t) => 표시.has(t) && !보류(파일).has(t)).map((tcId) => ({ 파일, tcId, 오류: '기획서와 다름 표시' }));
  });
}

/** 명령 출력에 한 줄 — 어느 파일에 적었는지 같이 알려 AI 가 틀리게 표시했으면 줄을 지우게 한다 */
export const 다름말 = (건수: number, 결과폴더: string): string => `기획서와 다름 ${건수}건은 다시 실행하지 않는다. 그 프로시저의 최종 확인이 남았으면 한 번만 같이 실행하고 그 확인 문장 Fail 은 세지 않는다. 표시 파일: ${다름파일(결과폴더)} (표시를 취소하려면 그 줄을 지운다)`;
