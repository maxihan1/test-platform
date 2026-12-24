// 알림의 탐색적 테스트 줄. 작성 요청 표에 있지만 테스트 작성이 아니라 실행 read 인 애플리케이션 것만 담는다 (도메인/탐색적테스트 §3.18 "알림" · 공통/3-공유계약 §7.1)

import { 오류첫줄 } from '../authoring/history.js';
import { 탐색제목, 탐색집계열, type 탐색집계 } from '../authoring/notify.js';
import type { NoticeRecent, NoticeRunning, NoticeService, 보이는서비스 } from './store.js';

async function db() {
  const { pool } = await import('../db/index.js');
  return pool;
}

/** 끝난 것은 다른 줄과 같은 날수 · 상한이다 */
export async function 탐색알림(
  서비스들: 보이는서비스[],
  서비스칸: (id: number) => NoticeService,
  최근날수: number,
  최근상한: number,
): Promise<{ running: NoticeRunning[]; recent: NoticeRecent[] }> {
  const r = await (await db()).query<
    { id: string; service_id: string; status: 'PENDING' | 'RUNNING' | 'DONE' | 'FAILED' | 'STOPPED'; stage: string | null; error: string | null; started_at: Date | null; finished_at: Date | null } & 탐색집계
  >(
    `SELECT a.id, a.service_id, a.status, a.stage, a.error, a.started_at, a.finished_at, ${탐색집계열('a.id')}
       FROM ((SELECT * FROM authoring_request WHERE service_id = ANY($1) AND kind = 'EXPLORE' AND status IN ('PENDING', 'RUNNING'))
             UNION ALL
             (SELECT * FROM authoring_request
               WHERE service_id = ANY($1) AND kind = 'EXPLORE' AND status IN ('DONE', 'FAILED', 'STOPPED') AND finished_at >= now() - make_interval(days => $2::int)
               ORDER BY finished_at DESC LIMIT $3)) a
      ORDER BY a.id DESC`,
    [서비스들.map((s) => s.id), 최근날수, 최근상한],
  );
  const running: NoticeRunning[] = [];
  const recent: NoticeRecent[] = [];
  for (const 줄 of r.rows) {
    const 공통 = { ...서비스칸(Number(줄.service_id)), kind: 'authoring' as const, requestId: Number(줄.id), title: 탐색제목 };
    if (줄.status === 'PENDING' || 줄.status === 'RUNNING') {
      running.push({ ...공통, status: 줄.status, stage: 줄.stage, startedAt: 줄.started_at?.toISOString() ?? null, fiveSteps: false, expected: null });
    } else {
      recent.push({
        ...공통, status: 줄.status, finishedAt: 줄.finished_at!.toISOString(), caseFiles: null, prUrl: null,
        error: 줄.error === null ? null : 오류첫줄(줄.error), prdNeedsCheck: 0, funQa: null, explore: { reproduced: 줄.reproduced, notReproduced: 줄.notReproduced },
      });
    }
  }
  return { running, recent };
}
