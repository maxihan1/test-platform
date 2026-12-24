// [탐색적 테스트] › [결과]의 [목표별 기록] · [재현 안 됨] 탭 (도메인/탐색적테스트 §8.22)

import { useEffect, useRef, useState, type ReactNode } from 'react';

import { 의심그림주소, type 탐색상세 } from './exploreApi.js';
import { 맵그림 } from './ExploreMap.js';
import { 재현된, 재현안된, 종료이유, type 결함의심, type 실행목표 } from './exploreResultView.js';
import { 목표상태 } from './exploreView.js';
import { use말, use언어 } from './i18n.js';

function 목록칸({ 제목, 줄들 }: { 제목: string; 줄들: ReactNode[] }) {
  const t = use말();
  return (
    <div>
      <h4>{제목}</h4>
      {줄들.length === 0 ? (
        <p className="none">{t('없음')}</p>
      ) : (
        <ul>
          {줄들.map((줄, i) => (
            <li key={i}>{줄}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function 목표기록({ g, run, 펼침, on열기 }: { g: 실행목표; run: 탐색상세; 펼침: boolean; on열기: (id: number) => void }) {
  const t = use말();
  const 언어 = use언어();
  const [열림, set열림] = useState(펼침);
  const 칸 = useRef<HTMLDetailsElement>(null);
  const 의심들 = 재현된(run).filter((f) => f.goalSeq === g.seq);
  const 수 = (글: string, n: number) => (
    <span>
      {글} <b>{n}</b>
    </span>
  );
  // 결함 의심에서 [맵에서 위치 보기]로 왔을 때 그 목표가 보이게 한다
  useEffect(() => {
    if (펼침 && g.seq !== run.goals[0]?.seq) 칸.current?.scrollIntoView?.({ block: 'start' });
  }, []);
  return (
    <details ref={칸} open={열림} onToggle={(e) => set열림(e.currentTarget.open)}>
      <summary>
        <strong>{g.title}</strong>
        {수(t('결함 의심'), 의심들.length)}
        {수(t('재현 안 됨'), 재현안된(run).filter((f) => f.goalSeq === g.seq).length)}
        {수(t('못 해 본 것'), g.notTried.length)}
      </summary>
      {/* 접힌 목표의 맵은 그리지 않는다 */}
      {!열림 ? null : (
        <>
          <p className="xt-note xt-end">{[목표상태(g, run.findings, 언어), 종료이유(g.endReason, 언어), g.device].filter(Boolean).join(' · ')}</p>
          <div className="xt-sheet">
            <목록칸
              제목={t('해 본 것')}
              줄들={g.tried.map((x) => (
                <>
                  {x.text}
                  <small>{t('{수}회', { 수: x.count })}</small>
                </>
              ))}
            />
            <목록칸
              제목={t('못 해 본 것')}
              줄들={g.notTried.map((x) => (
                <>
                  {x.text}
                  <small>{x.why}</small>
                </>
              ))}
            />
            <목록칸 제목={t('기획 질문')} 줄들={g.questions} />
          </div>
          {g.map === null ? null : <맵그림 map={g.map} 제목={g.title} 의심들={의심들} on열기={on열기} />}
        </>
      )}
    </details>
  );
}

/** 펼칠 — 처음에 펴 둘 목표 번호 */
export function 목표별기록탭({ run, 펼칠, on열기 }: { run: 탐색상세; 펼칠: number | null; on열기: (id: number) => void }) {
  const t = use말();
  const 처음 = 펼칠 ?? run.goals[0]?.seq;
  return (
    <>
      <section className="compat-panel xt-sheets" aria-label={t('목표별 기록')}>
        {run.goals.map((g) => (
          <목표기록 key={g.seq} g={g} run={run} 펼침={g.seq === 처음} on열기={on열기} />
        ))}
      </section>
      <p className="xt-note">{t('못 해 본 것은 다음 탐색의 목표 후보로 제안합니다')}</p>
    </>
  );
}

function 안된이유({ f }: { f: 결함의심 }) {
  const t = use말();
  const { state, seen, why } = f.repro;
  return (
    <>
      <span>{state === 'NOT_CHECKED' ? t('확인하지 못함') : t('재현 확인 {수}회 모두 나오지 않음', { 수: seen.length })}</span>
      {why === null || why === '' ? null : <small>{why}</small>}
      {seen.map((s, i) => (
        <small key={i}>{s.text}</small>
      ))}
    </>
  );
}

export function 재현안됨탭({ run, 지금 }: { run: 탐색상세; 지금: number | null }) {
  const t = use말();
  const 줄들 = 재현안된(run);
  const [없는그림, set없는그림] = useState<number[]>([]);
  if (줄들.length === 0) return <section className="compat-panel xt-none"><p>{t('재현되지 않은 결함 의심이 없습니다')}</p></section>;
  return (
    <section className="compat-panel" aria-label={t('재현 안 됨')}>
      <p className="xt-note">{t('한 번은 보였지만 다시 확인할 때 나오지 않았거나 다시 확인하지 못한 것입니다. 판정하지 않고 기록으로만 남깁니다')}</p>
      <table className="perf-table xt-lost">
        <thead>
          <tr>
            <th>{t('화면')}</th>
            <th>{t('확인한 내용')}</th>
            <th>{t('목표')}</th>
            <th>{t('재현 확인')}</th>
          </tr>
        </thead>
        <tbody>
          {줄들.map((f) => (
            <tr key={f.id} aria-current={f.id === 지금 ? 'true' : undefined}>
              <td>
                {(f.image || f.repro.image) && !없는그림.includes(f.id) ? (
                  <img className="xt-thumb" src={의심그림주소(f.id, f.image ? 'explore' : 'repro')} alt="" loading="lazy" onError={() => set없는그림((앞) => [...앞, f.id])} />
                ) : (
                  '—'
                )}
              </td>
              <td data-label={t('확인한 내용')}>{f.title}</td>
              <td data-label={t('목표')}>{run.goals.find((g) => g.seq === f.goalSeq)?.title}</td>
              <td data-label={t('재현 확인')}>
                <div>
                  <안된이유 f={f} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
