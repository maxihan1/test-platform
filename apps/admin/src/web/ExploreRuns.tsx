// [탐색적 테스트]의 탐색 기록 표. 최근 20번이고 결과로 가는 링크를 단다 (도메인/탐색적테스트 §8.22)

import type { 탐색줄 } from './exploreApi.js';
import { 탐색상태 } from './exploreView.js';
import { use말, use언어 } from './i18n.js';
import { when } from './ui.js';

export const 탐색결과주소 = (id: number, service: string): string => `#/explore/runs/${String(id)}?service=${encodeURIComponent(service)}`;

/** 지금 — 결과 주소로 연 탐색. 그 줄에 표시한다 */
export function 탐색기록({ runs, service, 지금 }: { runs: 탐색줄[]; service: string; 지금?: number }) {
  const t = use말();
  const 언어 = use언어();
  return (
    <section className="authoring-panel" aria-label={t('탐색 기록')}>
      <h3>{t('탐색 기록')}</h3>
      {runs.length === 0 ? (
        <p className="fq-summary">{t('아직 탐색 기록이 없습니다')}</p>
      ) : (
        <div className="fqs-scroll">
          <table className="perf-table xt-runs">
            <thead>
              <tr>
                <th>{t('번호')}</th>
                <th>{t('시작')}</th>
                <th>{t('빌드')}</th>
                <th>{t('목표')}</th>
                <th>{t('결함 의심')}</th>
                <th>{t('상태')}</th>
                <th>{t('요청')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.id} aria-current={r.id === 지금 ? 'true' : undefined}>
                  <td className="mono">#{r.id}</td>
                  <td data-label={t('시작')}>{when(r.startedAt, 언어)}</td>
                  <td data-label={t('빌드')}>{r.buildNo ?? '—'}</td>
                  <td data-label={t('목표')}>{t('{수}개', { 수: r.goals })}</td>
                  <td data-label={t('결함 의심')}>
                    {t('{수}건', { 수: r.findings })}
                    {r.findings === 0 ? null : <> · {r.unjudged === 0 ? t('판정 완료') : t('미판정 {수}건', { 수: r.unjudged })}</>}
                  </td>
                  <td data-label={t('상태')}>{탐색상태(r.status, 언어)}</td>
                  <td data-label={t('요청')}>{r.by}</td>
                  <td className="fq-run-acts">{r.status === 'PENDING' ? null : <a href={탐색결과주소(r.id, service)}>{t('결과')}</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
