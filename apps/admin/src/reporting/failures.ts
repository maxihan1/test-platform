// 실행 결과 화면의 실패 케이스 카드 질의 — 실패 · 변화 · 최근 흐름 · 처음 실패한 회차의 항목 상세 (도메인/리포팅 §7)

import type { DeviceInfo, ElementCheck, FpsSample, ItemStatus, Platform } from '@platform/kit';

import { BTS카드칸들, 판정목록주소, type BTS카드칸 } from '../bts/card.js';
import { 카드자동수정중들, type 카드자동수정중 } from '../bts/gameFixView.js';
import { 자동수정실행빼기, 카드자동수정들, type 카드자동수정 } from '../bts/testFixView.js';
import { 항목팜증적, type 팜파일 } from '../execution/farmEvidence.js';
import { findItem } from '../execution/queries.js';
import { 최근몇건 } from '../execution/history.js';
import type { RunItemDetail } from '../execution/runTypes.js';
import { 다시실행칸들, 다시실행칸으로, 지금항목, type 다시실행원재료, type 다시실행칸 } from '../execution/single.js';
import { 스모크건너뛰기식, 판정접기식 } from './dashboardSql.js';
import { 연속실패수, 쪽을자른다, 케이스로묶는다, type 실패행, type 실패디바이스, type 카드변화 } from './failuresShape.js';
import { 카드요구들, 판정들, type 카드요구, type 판정 } from './failReqs.js';
import { compareWithPrevious, db } from './insights.js';
import { 지난판정들, 흔들린Pass들, type 지난판정 } from './priorJudgment.js';

export interface FailureDevice extends Omit<실패디바이스, 'firstFailedHistoryId'> {
  streak: number | null;
  recent: ItemStatus[];
  item: RunItemDetail;
  /** 러너가 받아 둔 팜 화면 영상 · logcat — 앱 항목이 통과하지 못했을 때만 있다 (도메인/러너 §5.2) */
  farm: 팜파일[];
  /** 한 건 실행이 덮은 디바이스면 그 한 건 · 원래 결과 (도메인/실행 §7 `GET /api/runs/:runId` items[].rerun) */
  rerun: 다시실행칸 | null;
  /** 그 회차를 돌린 폰과 앱의 판 — android 만 있다. 증거 칸 「기기 정보」 탭이 읽는다 (리포팅 §7) */
  device: DeviceInfo | null;
  // 멀티 디바이스 케이스의 둘째 디바이스 — 그 밖은 null (도메인/실행 §3.2 "멀티 디바이스 실행")
  device2: DeviceInfo | null;
  /** 그 회차가 데이터 대조로 읽은 게임 서버 값 — 게임 항목만 차고 나머지는 빈 목록이다. 증거 칸 「오브젝트」 탭이 읽는다 (리포팅 §7) */
  elementChecks: ElementCheck[];
  /** 그 회차 동안 러너가 1초마다 읽은 FPS — 게임 정식 실행 항목만 차고 나머지는 빈 목록이다. 시간축 띠 아래 FPS 선이 읽는다 (리포팅 §7) */
  fps: FpsSample[];
}

export interface FailureCase {
  tcId: string;
  tcName: string;
  devices: FailureDevice[];
  /** 지도 ① 로 덮는 요구 — 현재 버전 기준이라 실행 때 박제하지 않는다 */
  reqs: 카드요구[];
  judgment: 판정;
  /** 다른 실행 · 작성 · Issue Bunker 에서 판정 때와 값이 같은 Fail 로 판정한 것. 이 실행의 judgment 가 있으면 null (도메인/리포팅 §7 priorJudgment) */
  priorJudgment: 지난판정 | null;
  /** 게임 · 같은 빌드의 다른 실행에서 Pass 한 가장 늦은 실행 — 화면은 "흔들리는 테스트" (도메인/리포팅 §7 flakyPassRun) */
  flakyPassRun: number | null;
  /** BTS 를 이은 프로젝트만 칸이 있다. 보낼 줄이 없는 케이스(흔들림으로 닫혀 안 올림)는 null (도메인/BTS §7) */
  bts?: BTS카드칸 | null;
  /** Issue Bunker 「테스트 수정」으로 고쳐 다시 실행에서 통과한 카드 — 「수정 후 통과」 (도메인/BTS §7 · §8.15 「자동 수정 표시」 B) */
  autoFix: 카드자동수정 | null;
  /** 게임 실패 자동 수정이 도는 중이거나 통과 못 하고 끝난 카드 — 카드는 실패 그대로다 (도메인/게임 §3.10 「실패 자동 수정」 7) */
  autoFixing: 카드자동수정중 | null;
}

export interface FailureCards {
  items: FailureCase[];
  total: number;
  page: number;
  pageSize: number;
  /** 자동 수정 카드 수 — 거르기 「자동 수정 N」. ?autoFix 를 뺀 조건으로 센다 */
  autoFixCount: number;
  /** Issue Bunker 에서 판정할 이슈 목록 주소. 잇지 않았거나 "QA 검토" 짝이 비면 없다 (도메인/리포팅 §7 btsReviewUrl) */
  btsReviewUrl?: string;
}

// 같은 서비스 · env · 종류의 끝난 실행을 이번 실행까지 모아 실행마다 회차를 접고, 쌍마다 새 것부터 최근몇건만 남긴다.
// 앞 실행은 insights 의 직전 실행처럼 started_at 이 더 이른 것만이다 — 시각이 같은 실행이 끼면 streak 이 계속깨짐을 정한 실행과 어긋난다.
// 스모크 아닌 실행은 스모크도 건너뛴다 — 같은 까닭이다(dashboardSql.ts 스모크건너뛰기식)
const 최근흐름SQL = `
  SELECT x.tc_id, x.platform, x.verdict
  FROM (
    SELECT i.tc_id, i.platform, ${판정접기식} AS verdict,
           ROW_NUMBER() OVER (PARTITION BY i.tc_id, i.platform ORDER BY r.started_at DESC, r.run_id DESC) AS n
    FROM test_run t
    JOIN test_run r ON r.service_id = t.service_id AND r.env = t.env AND r.kind = t.kind
                   AND r.status NOT IN ('RUNNING', 'PREP_FAILED') AND (r.run_id = t.run_id OR (r.started_at < t.started_at AND ${스모크건너뛰기식('r', 't')}))
    JOIN LATERAL ${지금항목('o.run_id = r.run_id')} i ON true
    WHERE t.run_id = $1
      AND (i.tc_id, i.platform) IN (SELECT * FROM unnest($2::text[], $3::text[]))
    GROUP BY r.run_id, r.started_at, i.tc_id, i.platform
  ) x
  WHERE x.n <= $4
  ORDER BY x.tc_id, x.platform, x.n`;

// 지금 결과다 — 다시 돌려 통과한 케이스는 카드가 되지 않는다 (도메인/실행 §3.2).
// 자동 수정의 다시 실행만은 빼고 본다 — 고치기 전 실패를 「수정 후 통과」 카드로 세운다 (도메인/BTS §8.15 B)
const 실패행들SQL = `
  SELECT i.history_id, i.tc_id, i.tc_name, i.platform, i.attempt, i.status, ${다시실행칸들}
  FROM ${지금항목('o.run_id = $1', 자동수정실행빼기)} i`;

export async function 실패카드(runId: number, page: number, platform?: Platform, 자동수정만 = false, tc?: string): Promise<FailureCards> {
  const pool = await db();
  const [비교, 자동수정, 고치는중] = await Promise.all([compareWithPrevious(runId), 카드자동수정들(runId), 카드자동수정중들(runId)]);
  const 변화표 = new Map<string, 카드변화>();
  for (const c of 비교.케이스들) {
    if (c.판정 === '새로깨짐' || c.판정 === '계속깨짐') 변화표.set(`${c.tcId}|${c.platform}`, c.판정);
  }

  const 행들 = await pool.query<{
    history_id: string;
    tc_id: string;
    tc_name: string;
    platform: Platform;
    attempt: number;
    status: ItemStatus;
  } & 다시실행원재료>(실패행들SQL, [runId]);
  // 덮인 항목은 한 건 실행의 것이라 상세 · 팜 증적을 그 실행 번호로 읽는다
  const 다시실행들 = new Map(행들.rows.map((r) => [Number(r.history_id), 다시실행칸으로(r)]));
  const 모양: 실패행[] = 행들.rows.map((r) => ({
    historyId: Number(r.history_id),
    tcId: r.tc_id,
    tcName: r.tc_name,
    platform: r.platform,
    attempt: r.attempt,
    status: r.status,
  }));

  const 카드들 = 케이스로묶는다(모양, 변화표, platform);
  const autoFixCount = 카드들.filter((c) => 자동수정.has(c.tcId)).length;
  // 케이스 하나의 카드만 찾는 통로다(실행 결과 표의 Fail 줄이 쪽을 넘기며 찾지 않게). autoFixCount 는 이 조건과 상관없이 실행 전체 수다
  const 고른카드 = (자동수정만 ? 카드들.filter((c) => 자동수정.has(c.tcId)) : 카드들).filter((c) => tc === undefined || c.tcId === tc);
  const 쪽 = 쪽을자른다(고른카드, page);
  const 쌍들 = 쪽.items.flatMap((c) => c.devices.map((d) => ({ tcId: c.tcId, platform: d.platform })));

  const 흐름 = new Map<string, ItemStatus[]>();
  if (쌍들.length > 0) {
    const { rows } = await pool.query<{ tc_id: string; platform: string; verdict: ItemStatus }>(최근흐름SQL, [
      runId,
      쌍들.map((q) => q.tcId),
      쌍들.map((q) => q.platform),
      최근몇건,
    ]);
    for (const r of rows) {
      const 키 = `${r.tc_id}|${r.platform}`;
      흐름.set(키, [...(흐름.get(키) ?? []), r.verdict]);
    }
  }

  const tcIds = 쪽.items.map((c) => c.tcId);
  const 실행 = (await pool.query<{ service_id: string; env: string }>('SELECT service_id, env FROM test_run WHERE run_id = $1', [runId])).rows[0];
  if (실행 === undefined) throw new Error(`실패 카드의 실행 ${runId}을 찾을 수 없다`);
  // 판정함은 플랫폼 필터와 상관없이 그 케이스의 모든 Fail 디바이스로 본다. 결정 목록 · 필터 없는 카드와 답이 같아야 한다
  const 모든디바이스 = new Map((platform === undefined ? 카드들 : 케이스로묶는다(모양, 변화표)).map((c) => [c.tcId, c.devices]));
  const 대상들 = 쪽.items.map((c) => ({ tcId: c.tcId, runId, env: 실행.env, historyIds: 모든디바이스.get(c.tcId)!.map((d) => d.firstFailedHistoryId) }));
  const [요구표, 판정표, bts표, 지난표, 흔들림, 판정목록] = await Promise.all([
    카드요구들(runId, tcIds),
    판정들(runId, tcIds),
    BTS카드칸들(runId, tcIds),
    지난판정들(Number(실행.service_id), 대상들),
    흔들린Pass들(runId, 쌍들),
    판정목록주소(runId),
  ]);

  // 폰 · 앱 판과 게임 요소 대조 · FPS 는 쪽의 회차를 한 번에 읽는다 — history_id 는 실행을 넘어 하나라 한 건 실행이 덮은 회차도 그대로 찾는다
  const 회차들 = 쪽.items.flatMap((c) => c.devices.map((d) => d.firstFailedHistoryId));
  const 회차칸 = new Map(
    (
      await pool.query<{ history_id: string; device: DeviceInfo | null; device2: DeviceInfo | null; element_checks: ElementCheck[] | null; fps: FpsSample[] | null }>(
        'SELECT history_id, device, device2, element_checks, fps FROM run_item WHERE history_id = ANY($1)',
        [회차들],
      )
    ).rows.map((r) => [Number(r.history_id), r]),
  );

  // ponytail: 쪽 크기만큼 묻는다 — 쪽이 커지면 한 질의로 모은다
  const items = await Promise.all(
    쪽.items.map(async (c): Promise<FailureCase> => ({
      tcId: c.tcId,
      tcName: c.tcName,
      reqs: 요구표.get(c.tcId) ?? [],
      judgment: 판정표.get(c.tcId) ?? null,
      priorJudgment: (판정표.get(c.tcId) ?? null) === null ? (지난표.get(c.tcId) ?? null) : null,
      flakyPassRun: 흔들림.get(c.tcId) ?? null,
      ...(bts표 !== null && { bts: bts표.get(c.tcId) ?? null }),
      autoFix: 자동수정.get(c.tcId) ?? null,
      autoFixing: 고치는중.get(c.tcId) ?? null,
      devices: await Promise.all(
        c.devices.map(async ({ firstFailedHistoryId, ...나머지 }): Promise<FailureDevice> => {
          const rerun = 다시실행들.get(firstFailedHistoryId) ?? null;
          const 실행번호 = rerun?.runId ?? runId;
          const item = await findItem(실행번호, firstFailedHistoryId);
          if (item === null) throw new Error(`실패 카드의 항목 ${firstFailedHistoryId}을 실행 ${실행번호}에서 찾을 수 없다`);
          const recent = 흐름.get(`${c.tcId}|${나머지.platform}`) ?? [];
          return {
            ...나머지,
            streak: 연속실패수(나머지.change, recent),
            recent,
            item,
            // 폴더는 실행 단위에 하나다 — 프로시저 줄도 항목 상세와 같이 실행 단위로 찾는다 (도메인/실행 §3.2 「한도 · 폰」)
            farm: await 항목팜증적(실행번호, firstFailedHistoryId),
            rerun,
            device: 회차칸.get(firstFailedHistoryId)?.device ?? null,
            device2: 회차칸.get(firstFailedHistoryId)?.device2 ?? null,
            elementChecks: 회차칸.get(firstFailedHistoryId)?.element_checks ?? [],
            fps: 회차칸.get(firstFailedHistoryId)?.fps ?? [],
          };
        }),
      ),
    })),
  );

  return { ...쪽, items, autoFixCount, ...(판정목록 !== undefined && { btsReviewUrl: 판정목록 }) };
}
