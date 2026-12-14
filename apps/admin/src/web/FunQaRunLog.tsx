// [Fun QA] › [측정 기록]의 [로그]로 펼친 줄 — 작성 상세가 쓰는 AI 작업 기록(그 측정과 이어받은 측정 전부의 최신 50줄)을 [측정] 안에서 보인다. [테스트 작성]으로 보내지 않는다 (2026-12-14 사용자 · LEFT-F1-81)

import { api } from './api.js';
import { 작업기록줄들 } from './AuthoringMonitor.js';
import { use말 } from './i18n.js';
import { Failed, Loading, useAsync } from './ui.js';

export function 측정로그({ service, id }: { service: string; id: number }) {
  const t = use말();
  const 상세 = useAsync(() => api.authoringRequest(service, id), [service, id]);
  if (상세.error !== null) return <Failed error={상세.error} />;
  if (상세.data === null) return <Loading />;
  const log = 상세.data.log ?? [];
  return log.length === 0 ? <p className="fq-summary">{t('아직 AI 작업 기록이 없습니다')}</p> : <작업기록줄들 log={log} />;
}
