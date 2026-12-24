// [탐색적 테스트] › [결과]의 [결함 의심] 탭. 왼쪽은 목표마다 묶은 목록, 오른쪽은 선택한 결함 의심의 영상 · 근거 · 재현 절차와 판정이다 (도메인/탐색적테스트 §8.22 · 호환성 판정 화면과 같은 동작)

import { useEffect, useRef } from 'react';

import { BTS이름 } from './btsName.js';
import type { 탐색상세 } from './exploreApi.js';
import { 근거이름, 등록됐나, 맞나, 판정들, 판정이름, 판정키, type 결함의심, type 판정, type 필터 } from './exploreResultView.js';
import { 장면 } from './ExploreScene.js';
import { use말, use언어 } from './i18n.js';
import { when } from './ui.js';

const 필터글: [필터, string][] = [['all', '전체'], ['open', '미판정'], ['confirmed', '결함 확정']];

/** 글을 적는 중이면 어떤 단축키도 받지 않는다. 영상에 초점이 있으면 ← → 는 영상의 것이다 */
const 글쓰는중 = (e: KeyboardEvent): boolean => e.target instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable);
/** 한글 입력 상태에서는 e.key 가 자음으로 온다. 그때는 자판 자리로 읽는다 */
const 글쇠 = (e: KeyboardEvent): string => (/^[a-z]$/i.test(e.key) ? e.key.toUpperCase() : /^Key[A-Z]$/.test(e.code) ? e.code.slice(3) : e.key);

/** 판정 버튼 옆의 글. 판정한 사람과 시각, 이슈가 어디까지 갔나 */
function 판정결과({ f, btsLinked, 쓰나, 잠금, on등록 }: { f: 결함의심; btsLinked: boolean; 쓰나: boolean; 잠금: boolean; on등록: () => void }) {
  const t = use말();
  const 언어 = use언어();
  if (f.verdict === null) return null;
  const { issue } = f;
  const 포기 = issue !== null && 'state' in issue && issue.state === 'GAVE_UP' ? issue : null;
  const 이슈글 =
    issue !== null && 'key' in issue ? (
      issue.url === null ? (
        <span className="mono">{`${BTS이름} ${issue.key}`}</span>
      ) : (
        <a href={issue.url} target="_blank" rel="noreferrer">
          {`${BTS이름} ${issue.key}`} ↗
        </a>
      )
    ) : 포기 !== null ? (
      <span className="xt-gave">{t('{bts} 등록 실패 · {이유}', { bts: BTS이름, 이유: 포기.reason ?? '' })}</span>
    ) : issue !== null ? (
      <span>{t('{bts}에 등록하는 중', { bts: BTS이름 })}</span>
    ) : f.verdict === 'CONFIRMED' && !btsLinked ? (
      <span>{t('{bts}를 연결하면 이슈를 등록할 수 있습니다', { bts: BTS이름 })}</span>
    ) : null;
  return (
    <div className="xt-done">
      <span>
        {쓰나 ? null : <b>{판정이름(f.verdict, 언어)} · </b>}
        {[f.judgedBy, f.judgedAt === null ? null : when(f.judgedAt, 언어)].filter(Boolean).join(' · ')}
      </span>
      {이슈글}
      {쓰나 && btsLinked && f.verdict === 'CONFIRMED' && !등록됐나(f) ? (
        <button type="button" className="btn small ghost" disabled={잠금} onClick={on등록}>
          {t('{bts} 등록', { bts: BTS이름 })}
        </button>
      ) : null}
    </div>
  );
}

function 상세칸({ f, 녹화한때, on맵 }: { f: 결함의심; 녹화한때: string; on맵: (() => void) | null }) {
  const t = use말();
  const 언어 = use언어();
  const { seen } = f.repro;
  return (
    <>
      <div className="xt-top">
        <장면 key={f.id} f={f} 녹화한때={녹화한때} />
        <dl className="xt-facts">
          <div>
            <dt>{t('기대 결과')}</dt>
            <dd>{f.expected}</dd>
          </div>
          <div>
            <dt>{t('실제 결과')}</dt>
            <dd className="real">{f.actual}</dd>
          </div>
          <div>
            <dt>{t('판단 근거')}</dt>
            <dd>
              <span className="xt-kind">{근거이름(f.basis, 언어)}</span> {f.basisText}
            </dd>
          </div>
          <div>
            <dt>{t('재현')}</dt>
            <dd>
              {t('탐색 중 {전체}회 중 {수}회', { 전체: f.tries, 수: f.hits })}
              {seen.length === 0 ? null : <> · {t('재현 확인 {전체}회 중 {수}회', { 전체: seen.length, 수: seen.filter((s) => s.same === true).length })}</>}
              {seen.length === 0 ? null : (
                <ol className="xt-seen">
                  {seen.map((s, i) => (
                    <li key={i}>
                      <span className="xt-kind">{t(s.same === null ? '확인하지 못함' : s.same ? '재현됨' : '재현 안 됨')}</span> {s.text}
                    </li>
                  ))}
                </ol>
              )}
            </dd>
          </div>
          <div>
            <dt>{t('게임 오류')}</dt>
            <dd>{f.errors === null || f.errors === '' ? t('없음') : <pre className="xt-error" tabIndex={0}>{f.errors}</pre>}</dd>
          </div>
        </dl>
      </div>
      <div className="xt-low">
        <div>
          <h4>{t('재현 절차')}</h4>
          <ol className="xt-ol xt-proc">
            {f.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </div>
        <div>
          {f.values.length === 0 ? null : (
            <>
              <h4>{t('값 변화')}</h4>
              <dl className="xt-vals">
                {f.values.map((v, i) => (
                  <div key={i}>
                    <dt className="mono">{v.at}</dt>
                    <dd>{v.text}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          {on맵 === null ? null : (
            <button type="button" className="rv-link xt-tomap" onClick={on맵}>
              {t('맵에서 위치 보기')}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

export function 결함의심탭({
  run,
  의심들,
  선택,
  필터,
  쓰나,
  잠금,
  on선택,
  on필터,
  on판정,
  on등록,
  on맵,
  on기록,
}: {
  run: 탐색상세;
  의심들: 결함의심[];
  선택: number | null;
  필터: 필터;
  /** 실행 write. 아니면 판정 버튼도 단축키도 없다 */
  쓰나: boolean;
  /** 요청을 보내는 중 */
  잠금: boolean;
  on선택: (id: number) => void;
  on필터: (필터: 필터) => void;
  on판정: (f: 결함의심, v: 판정) => void;
  on등록: (f: 결함의심) => void;
  on맵: (goalSeq: number) => void;
  on기록: () => void;
}) {
  const t = use말();
  const 언어 = use언어();
  const 제목줄 = useRef<HTMLDivElement>(null);
  const 고른줄 = useRef<HTMLButtonElement>(null);
  // 보던 것은 다른 사람이 판정해 필터에서 벗어나도 그대로 둔다. 15초마다 다시 읽을 때 보던 화면이 넘어가지 않게 한다
  const 보일 = 의심들.filter((f) => 맞나(f, 필터) || f.id === 선택);
  const 자리 = Math.max(0, 보일.findIndex((f) => f.id === 선택));
  const f = 보일[자리];
  const 못바꿈 = 잠금 || f === undefined || 등록됐나(f);
  const 가기 = (n: number): void => {
    const 갈 = 보일[n];
    if (갈 !== undefined) on선택(갈.id);
  };

  // 긴 절차의 아래쪽에서 판정하고 넘어오면 다음 것의 위부터 보인다. 처음 열 때는 움직이지 않는다
  const 앞 = useRef(f?.id);
  useEffect(() => {
    if (앞.current === f?.id) return;
    앞.current = f?.id;
    고른줄.current?.scrollIntoView?.({ block: 'nearest' });
    제목줄.current?.scrollIntoView?.({ block: 'nearest' });
  }, [f?.id]);

  useEffect(() => {
    const 키 = (e: KeyboardEvent): void => {
      // 탭 줄이 이미 쓴 화살표와, 위에 떠 있는 창이 받을 키는 건드리지 않는다
      if (e.defaultPrevented || 글쓰는중(e) || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('[aria-modal="true"]') !== null) return;
      const 화살표 = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (화살표 !== 0) {
        if (e.target instanceof HTMLVideoElement) return;
        가기(자리 + 화살표);
      } else {
        const v = 판정들.find((x) => 판정키[x] === 글쇠(e));
        if (v === undefined || !쓰나 || 못바꿈) return;
        on판정(f, v);
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', 키);
    return () => window.removeEventListener('keydown', 키);
  });

  if (의심들.length === 0)
    return (
      <section className="compat-panel xt-none">
        <p>{t('재현된 결함 의심이 없습니다')}</p>
        <button type="button" className="rv-link" onClick={on기록}>
          {t('목표별 기록')}
        </button>
      </section>
    );

  const 목표 = run.goals.find((g) => g.seq === f?.goalSeq);
  return (
    <div className="rv">
      <div className="xt-left">
        <div className="chip-group" role="group" aria-label={t('필터')}>
          {필터글.map(([값, 글]) => (
            <button key={값} type="button" className="chip" aria-pressed={필터 === 값} onClick={() => on필터(값)}>
              {t(글)} <span className="mono">{의심들.filter((x) => 맞나(x, 값)).length}</span>
            </button>
          ))}
        </div>
        {f === undefined ? (
          <p className="compat-faint">{t('표시할 결함 의심이 없습니다')}</p>
        ) : (
          <nav className="rv-list" aria-label={t('결함 의심 목록')}>
            {run.goals.map((g) => {
              const 줄들 = 보일.filter((x) => x.goalSeq === g.seq);
              return 줄들.length === 0 ? null : (
                <div key={g.seq} className="rv-group">
                  <h3>{g.title}</h3>
                  <ul>
                    {줄들.map((x) => (
                      <li key={x.id}>
                        <button type="button" ref={x === f ? 고른줄 : undefined} aria-current={x === f ? 'true' : undefined} onClick={() => on선택(x.id)}>
                          <span className={`rv-dot ${x.verdict?.toLowerCase() ?? ''}`} aria-hidden="true" />
                          <span className="rv-item">
                            <b>{x.title}</b>
                            <span className="compat-faint">{근거이름(x.basis, 언어)}</span>
                          </span>
                          <span className="rv-state">{판정이름(x.verdict, 언어)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </nav>
        )}
      </div>
      {f === undefined ? null : (
        <section className="compat-panel rv-detail" aria-label={f.title}>
          <div className="rv-head" ref={제목줄}>
            <h2>{f.title}</h2>
            <span className="mono compat-faint">
              {자리 + 1} / {보일.length}
            </span>
            <div className="rv-nav">
              <button type="button" className="btn small ghost" disabled={자리 === 0} onClick={() => 가기(자리 - 1)}>
                ← {t('이전')}
              </button>
              <button type="button" className="btn small ghost" disabled={자리 === 보일.length - 1} onClick={() => 가기(자리 + 1)}>
                {t('다음')} →
              </button>
            </div>
          </div>
          <상세칸 f={f} 녹화한때={목표?.finishedAt ?? run.finishedAt ?? run.createdAt} on맵={f.pos === null || 목표?.map == null ? null : () => on맵(f.goalSeq)} />
          {쓰나 || f.verdict !== null ? (
            <div className="xt-verdict">
              {쓰나 ? (
                <div className="xt-judge" role="group" aria-label={t('판정')}>
                  <strong>{t('판정')}</strong>
                  {판정들.map((v) => (
                    <button key={v} type="button" className="btn ghost" aria-pressed={f.verdict === v} aria-keyshortcuts={판정키[v]} disabled={못바꿈} onClick={() => on판정(f, v)}>
                      {판정이름(v, 언어)}
                    </button>
                  ))}
                </div>
              ) : null}
              <판정결과 f={f} btsLinked={run.btsLinked} 쓰나={쓰나} 잠금={잠금} on등록={() => on등록(f)} />
              {쓰나 && f.verdict === null ? <span className="xt-hint">{t('← → 로 이동하고 C · N · P 로 판정합니다')}</span> : null}
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}
