// 대시보드 「fun QA」 — 게임 애플리케이션마다 가장 최근 fun QA 리포트 카드 (도메인/리포팅 §8.12 「fun QA」 · DESIGN.md 「대시보드」 6.5)

import type { 대시보드응답 } from '../reporting/dashboardResults.js';
import { 곡선있음, 난이도곡선 } from '../reporting/difficultyCurve.js';
import { 펀QA셈 } from '../reporting/qaReportWords.js';
import { 서비스를열며 } from './DashboardPick.js';
import { 떠오름 } from './DashboardTop.js';
import { 날짜글자 } from './dashboardView.js';
import { use말 } from './i18n.js';
import { 서울날 } from './seoul.js';

type 프로젝트 = 대시보드응답['project'];
type 카드재료 = 프로젝트['funQa'][number];
type 근거 = NonNullable<카드재료['report']>['basis'];

// 리포트 summary 첫 문장과 같은 세 가지 — 헤더 한 줄이 게임 여럿에 같은 근거를 붙이지 않게 카드마다 둔다 (LEFT-F1-95 · 2026-12-14 사용자)
const 근거글: Record<근거, string> = {
  map: '지도 값으로 시뮬레이션한 결과',
  rules: '지도 값과 게임 규칙으로 시뮬레이션한 결과',
  skill: '지도 값과 게임 규칙, 측정한 도우미 실력으로 시뮬레이션한 결과',
};

export const 펀QA주소 = (접두사: string) => `#/funqa?service=${encodeURIComponent(접두사)}`;

function 카드({ 재료, 접두사, 서비스열기, 차례 }: { 재료: 카드재료; 접두사: string | undefined; 서비스열기: (id: number) => void; 차례: number }) {
  const t = use말();
  const r = 재료.report;
  const 머리 =
    r === null
      ? null
      : [t('fun QA #{번호}', { 번호: r.requestId }), ...(r.buildNo === null ? [] : [t('빌드 {빌드}', { 빌드: r.buildNo })]), ...(r.finishedAt === null ? [] : [날짜글자(서울날(r.finishedAt))])].join(' · ');
  // 셈은 리포트 첫 장과 같은 함수다 — 클리어한 스테이지 · 플레이한 스테이지 뜻이 화면마다 달라지지 않게 (§3.17 「fun QA — 묶음 · 결과 요약 · 구획」)
  const 셈 = r === null ? null : 펀QA셈(r.stages, r.items);
  return (
    <section className="dash-panel dash-rise" style={떠오름(차례)} aria-label={재료.name}>
      <div className="dash-h2">
        <h2>{재료.name}</h2>
        {머리 === null ? null : <span className="dash-lab">{머리}</span>}
        {접두사 === undefined ? null : (
          <a className="dash-lab dash-r dash-fq-go" href={펀QA주소(접두사)} {...서비스를열며(서비스열기, 재료.serviceId)}>
            {t('fun QA 보기 →')}
          </a>
        )}
      </div>
      {r === null || 셈 === null ? (
        <p className="dash-calm">{t('fun QA 기록 없음')}</p>
      ) : 곡선있음(r.stages) ? (
        // 시뮬 리포트는 난이도 곡선 한 장이다 (2026-12-08 사용자 "이 차트 하나면 되겠다"). SVG 안 글은 난이도곡선 이 escape 한다
        <>
          <div className="dash-lab">{t(근거글[r.basis])}</div>
          <div className="dash-lab dash-fq-cap">
            {t('난이도 곡선 (Difficulty Curve)')} · {셈.curve}
          </div>
          <div className="dash-fq-curve" dangerouslySetInnerHTML={{ __html: 난이도곡선(r.stages) }} />
          {r.summary === '' ? null : (
            <p className="dash-lab dash-fq-sum">
              <b>{t('AI 요약')}</b> · {r.summary}
            </p>
          )}
        </>
      ) : (
        <>
          <div className="dash-k4">
            <div>
              <div className="dash-lab">{t('클리어한 스테이지')}</div>
              <div className="v num">
                {셈.cleared}
                <span className="dash-fq-unit"> / {셈.stages}</span>
              </div>
            </div>
            <div>
              <div className="dash-lab">{t('플레이한 스테이지')}</div>
              <div className="v num">
                {t('{수}개', { 수: 셈.stages - 셈.unplayed })}
              </div>
            </div>
            <div>
              <div className="dash-lab">{t('플레이 횟수')}</div>
              <div className="v num">
                {t('{수}회', { 수: 셈.plays })}
              </div>
            </div>
            <div>
              <div className="dash-lab">{t('측정한 지표')}</div>
              <div className="v num">
                {t('{수}개', { 수: 셈.items })}
              </div>
            </div>
          </div>
          {r.stages.length === 0 ? null : (
            <>
              <div className="dash-lab dash-fq-cap">{t('스테이지별 클리어 / 플레이 횟수')}</div>
              <div className="dash-kv dash-fq-grid">
                {r.stages.map((s, i) => (
                  <div key={`${String(i)}:${s.name}`} className={s.plays === 0 ? 'off' : undefined}>
                    <div className="dash-lab dash-cut" title={s.name}>{s.name}</div>
                    <div className="v num">{s.plays === 0 ? '—' : `${String(s.cleared)} / ${String(s.plays)}`}</div>
                  </div>
                ))}
              </div>
            </>
          )}
          {r.summary === '' ? null : (
            <p className="dash-lab dash-fq-sum">
              <b>{t('AI 요약')}</b> · {r.summary}
            </p>
          )}
        </>
      )}
    </section>
  );
}

/** 게임 애플리케이션(작성 read)이 없으면 칸이 없다 */
export function 펀QA칸({ 프로젝트, 서비스열기 }: { 프로젝트: 프로젝트; 서비스열기: (id: number) => void }) {
  const t = use말();
  if (프로젝트.funQa.length === 0) return null;
  const 접두사 = new Map(프로젝트.apps.map((a) => [a.serviceId, a.prefix]));
  return (
    <>
      <div className="dash-sec dash-rise" style={떠오름(15)}>
        <h2>{t('fun QA')}</h2>
        <span className="dash-lab">{t('게임마다 가장 최근 fun QA 리포트')}</span>
      </div>
      {프로젝트.funQa.map((재료, i) => (
        <카드 key={재료.serviceId} 재료={재료} 접두사={접두사.get(재료.serviceId)} 서비스열기={서비스열기} 차례={16 + i} />
      ))}
    </>
  );
}
