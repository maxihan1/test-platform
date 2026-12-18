// 테스트 수정 묶음의 케이스마다 정식 실행 Fail 자료(traces/RUN<runId>-<tcId>.fail.json)를 읽어 수정 전에 실행해 볼지 정한다 (도메인/BTS §3.12 "테스트 수정 묶음" 4 의 1 · 2)

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { z } from 'zod';

import { Fail이유, 다시볼이유 } from './authoring-fail-why.js';
import { 확인부르기글 } from './authoring-fix-measure.js';
import { 프로시저케이스들 } from './authoring-proc-run.js';
import { type 테스트고침요청, 실패자료자리, 실패trace자리 } from './authoring-test-fix-request.js';

/** 형태 정본은 서버 apps/admin/src/prd/failItem.ts 의 정식실행Fail 이다 */
const 정식실행Fail틀 = z.object({
  file: z.string().nullable(),
  caseSha256: z.string().nullable(),
  step: z.string().nullable(),
  error: z.string().nullable(),
  assertion: z.object({ statement: z.string(), expected: z.unknown(), actual: z.unknown(), blocker: z.literal(true).optional() }).nullable(),
});
export type 정식실행Fail = z.infer<typeof 정식실행Fail틀>;

export type Fail자료 = { 자료: 정식실행Fail } | { 없음: string };

export function 정식실행Fail읽기(자료폴더: string, runId: number, tcId: string): Fail자료 {
  let 글: string;
  try {
    글 = readFileSync(실패자료자리(실패trace자리(자료폴더, runId, tcId)), 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { 없음: '정식 실행 Fail 자료가 없음' };
    throw e;
  }
  let 값: unknown;
  try {
    값 = JSON.parse(글);
  } catch {
    return { 없음: '정식 실행 Fail 자료를 못 읽음' };
  }
  const r = 정식실행Fail틀.safeParse(값);
  return r.success ? { 자료: r.data } : { 없음: '정식 실행 Fail 자료를 못 읽음' };
}

/** 기준 파일 내용의 지문. 서버가 실행할 때 남긴 run_item.case_sha256 과 같은 계산(파일 전체 sha256)이다 */
export const 글지문 = (글: string): string => createHash('sha256').update(글).digest('hex');

/**
 * Android 앱 케이스를 수정 전에 실행해 볼 이유. null 이면 정식 실행 Fail 자료를 보고 바로 수정한다.
 * 자료가 없거나 정식 실행 뒤 파일이 변경됐거나, 이유 표에서 다시 실행하면 결과가 달라질 수 있는 이유(요소를 못 찾음 · 제한 시간 초과 · 연결이 끊김)면 실행해 본다.
 * #16848 은 54건 중 44건이 엿새 전 정식 실행과 같은 곳에서 같은 Fail 이었다
 */
export function 먼저실행이유(읽음: Fail자료, 기준지문: string | null): string | null {
  if ('없음' in 읽음) return 읽음.없음;
  const f = 읽음.자료;
  if (f.file === null || f.caseSha256 === null || 기준지문 === null) return '정식 실행 파일 지문을 확인하지 못함';
  if (f.caseSha256 !== 기준지문) return '정식 실행 뒤 파일이 변경됨';
  // 확인 문장은 예외 없이 확인으로 끝났을 때만 싣는다. 정식 실행은 확인만 Fail 하면 오류가 없고, 에이전트 자기 실행은 kit 이 "검증 실패:" 로 끝낸다(authoring-gate3.ts)
  const 확인으로끝남 = f.assertion !== null && (f.error === null || /^(Error: )?검증 실패:/.test(f.error));
  const 이유 = Fail이유('앱', { 오류: f.error, 재료: 확인으로끝남 ? { 확인: { ...f.assertion, status: 'FAIL' } } : {} });
  return 다시볼이유('앱', 이유) ? `정식 실행 Fail 이유가 ${이유}` : null;
}

/**
 * 고장 내 보기를 생략해도 되는 확인 문장. 정식 실행에서 먼저 Fail 한 확인 문장이 시작 상태 확인이 아니고, 정식 실행한 파일이 기준 파일과 같고,
 * 기준 파일에 그 문장을 글자로 적은 verify 부르기가 있을 때만이다. 자식이 그 부르기를 수정하지 않았는지는 작성이 완료될 때 다시 본다(authoring-fix-measure.ts 생략지켰나)
 */
export function 고장생략문장(읽음: Fail자료, 기준글: string | null): string | null {
  if (!('자료' in 읽음) || 기준글 === null) return null;
  const { assertion, caseSha256 } = 읽음.자료;
  if (assertion === null || assertion.blocker === true || caseSha256 !== 글지문(기준글)) return null;
  return 확인부르기글(기준글, assertion.statement).length > 0 ? assertion.statement : null;
}

/**
 * 묶음 케이스에 에이전트가 정한 것을 싣는다. 네 종류 모두 고장 내 보기를 생략해도 되는 확인 문장(생략)을, Android 앱은 수정 전에 실행해 볼 이유(먼저)도 싣는다.
 * 정식 실행이 없는 케이스는 그대로 둔다. 기준글은 기준 SHA 의 tests/<파일> 내용이다. 없으면 null
 */
export function 수정전정하기(고침: 테스트고침요청, 자료폴더: string, 앱: boolean, 기준글: (파일: string) => string | null): 테스트고침요청 {
  // Issue Bunker 묶음만 정한다. 이전 버전(이슈 하나)은 묶음 규칙 밖이라 케이스 줄 안내와 실행 명령이 어긋난다
  if (고침.issues === undefined) return 고침;
  return {
    ...고침,
    cases: 고침.cases.map((x) => {
      if (x.runId === undefined) return x;
      const 읽음 = 정식실행Fail읽기(자료폴더, x.runId, x.tcId);
      const 글 = '자료' in 읽음 && 읽음.자료.file !== null ? 기준글(읽음.자료.file) : null;
      const 생략 = 고장생략문장(읽음, 글);
      const 생략칸 = 생략 === null ? {} : { 생략 };
      // 수정 전 실행 줄이기는 Android 앱만이다. 웹 · API · 게임은 모두 먼저 실행한다
      if (!앱) return { ...x, ...생략칸 };
      const 먼저 = 먼저실행이유(읽음, 글 === null ? null : 글지문(글));
      // 수정 전 실행을 건너뛰면 막혔던 뒤 케이스의 수정 전 기록이 없다. 받아들이는 기준이 정식 실행의 막힘을 그 기록으로 센다(authoring-test-fix-files.ts 맡지않은실패)
      const 차례 = 먼저 === null && '자료' in 읽음 && 읽음.자료.assertion?.blocker === true && 글 !== null ? 프로시저케이스들(글) : null;
      const 자리 = 차례?.indexOf(x.tcId) ?? -1;
      return { ...x, 먼저, ...(자리 < 0 ? {} : { 뒤막힘: 차례!.slice(자리 + 1) }), ...생략칸 };
    }),
  };
}

/** 수정 전에 실행할 케이스. 폰 돌려 보기가 변경 안 된 파일도 실행하게 넘긴다(고칠케이스환경). 앱 묶음은 먼저 실행해 볼 이유가 있는 케이스만이다 */
export const 먼저실행할케이스 = (고침: 테스트고침요청 | null | undefined): string[] | undefined => 고침?.cases.filter((x) => x.먼저 !== null).map((x) => x.tcId);
