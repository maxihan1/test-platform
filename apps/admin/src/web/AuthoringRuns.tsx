// 작성 요청의 실행 기록 표 — 번호는 하나, 이어서 작성 · 다시 작성은 회차로 쌓인다 (도메인/작성 §7 「실행 기록」 · 시안 A)

import type { AuthoringRun } from './api.js';
import { 실패글 } from './authoringFailText.js';
import { 보임라벨, 중단이유라벨, type 보임 } from './authoringView.js';
import { use말, use언어 } from './i18n.js';
import { when } from './ui.js';

/**
 * 이 실행이 어떻게 섰나 — 목록 줄도 최신 실행의 방식을 이것으로 적는다.
 * `뿌리종류` 가 EDIT 면 재실행은 「다시 적용」이다 — 같은 고칠 내용을 새 main 위에서 다시 고친다 (DESIGN.md 「작성 상태」)
 */
export function 방식(
  실행: Pick<AuthoringRun, 'kind'> & { resumeFrom?: number | null },
  t: (키: string) => string,
  뿌리종류?: AuthoringRun['kind'],
): string {
  if (실행.kind === 'MERGE') return t('반영');
  if (실행.kind === 'EDIT') return t('케이스 수정');
  if (실행.kind === 'AUTHOR') return t('신규 작성');
  if (뿌리종류 === 'EDIT') return t('다시 적용');
  return 실행.resumeFrom == null ? t('다시 작성') : t('이어서 작성');
}

function 상태보임(status: AuthoringRun['status']): 보임 {
  if (status === 'DRAFT') return 'draft';
  if (status === 'PENDING') return 'queued';
  if (status === 'RUNNING') return 'running';
  if (status === 'DONE') return 'done';
  if (status === 'STOPPED') return 'stopped';
  return 'failed';
}

export function AuthoringRuns({ runs, 뿌리종류, 운영자 = false }: { runs: AuthoringRun[]; 뿌리종류?: AuthoringRun['kind']; 운영자?: boolean }) {
  const t = use말();
  const 언어 = use언어();
  // 한 번만 돈 요청은 기록이 곧 상태 카드다 — 같은 것을 두 번 그리지 않는다
  if (runs.length < 2) return null;

  const 결과 = (r: AuthoringRun): string => {
    // 도는 반영 · 고치기를 「작성 중」이라 하면 거짓말이다 — 상태 칩(authoringView `칩글`)과 같은 말을 쓴다
    if (r.status === 'RUNNING' && r.kind === 'MERGE') return t('반영 중');
    if (r.status === 'RUNNING' && 뿌리종류 === 'EDIT') return t('수정 중');
    const 이름 = 보임라벨(상태보임(r.status), 언어);
    if (r.status === 'STOPPED') return `${이름} · ${중단이유라벨(r.stopReason, 언어)}`;
    if (r.status === 'FAILED' && r.error !== null) return `${이름} · ${실패글(r.error, 언어, 운영자).글}`;
    return 이름;
  };

  return (
    <section className="authoring-panel authoring-runs" aria-label={t('실행 기록')}>
      <h3>
        {t('실행 기록')} · {t('{차}회차', { 차: runs.length })}
      </h3>
      {/* 좁은 화면에서 칸이 쪼개지지 않게 표만 옆으로 구른다 (DESIGN.md 「반응형」).
          토큰 네 칸은 사람이 할 일과 상관없어 뺐다 — Grafana 「작성 토큰」이 본다 (점검 12.9) */}
      <div className="authoring-diffs-wrap">
        <table className="dhist" aria-label={t('실행 기록')}>
          <thead>
            <tr>
              <th>{t('회차')}</th>
              <th>{t('작성 방식')}</th>
              <th>{t('시작 일시')}</th>
              <th>{t('상태')}</th>
              <th>{t('생성된 케이스 파일')}</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((r, i) => (
              <tr key={r.id} className={i === 0 ? 'now' : undefined}>
                <td>{t('{차}회차', { 차: runs.length - i })}</td>
                <td>{방식(r, t, 뿌리종류)}</td>
                <td>{when(r.startedAt ?? r.createdAt, 언어)}</td>
                <td>{결과(r)}</td>
                <td className="mono">{r.caseFiles === null ? '—' : String(r.caseFiles)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
