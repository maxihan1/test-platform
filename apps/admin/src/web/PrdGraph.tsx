// [PRD 관리 › 기능 그래프] 화면 — 기능 묶음 · 요구사항 · 케이스의 관계와 마지막 판정을 스스로 자리 잡는 그래프로 본다 (도메인/작성 §3.6 "기능 그래프")
// 읽기만 한다. 수정 · 확정은 [요구사항] 화면에서 한다 — 요구사항 마디를 누르면 그 줄로, 케이스 마디를 누르면 그 케이스로 간다

import { useMemo, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react';

import { 읽은결과, type 결과읽기 } from '../prd/trace.js';
import { api, type CaseRow } from './api.js';
import { Head } from './Head.js';
import { use말 } from './i18n.js';
import { prdApi } from './prdApi.js';
import { 글폭 } from './prdGraphForce.js';
import { use그래프움직임 } from './prdGraphMotion.js';
import { 그래프셈, 긴이름, 나무세우기, 덩이놓기, 반지름, 보이는마디들, 케이스라벨, type 마디판정, type 묶음마디 } from './prdGraphView.js';
import { PRD항목주소, 케이스주소 } from './route.js';
import { Failed, Loading, useAsync } from './ui.js';

const 판정클래스 = (판정: 마디판정): string => (판정 === 'PASS' ? 'v-pass' : 판정 === 'FAIL' ? 'v-fail' : 판정 === 'NA' ? 'v-na' : 판정 === 'NONE' ? 'v-none' : 'v-unknown');
const 판정글 = (판정: 마디판정): string => (판정 === 'PASS' ? 'Pass' : 판정 === 'FAIL' ? 'Fail' : 판정 === 'NA' ? 'Not tested' : '');

/** Fail 은 네모다 — 색만으로 말하지 않는다 (DESIGN.md "접근성 기준") */
function 모양({ 판정, r }: { 판정: 마디판정; r: number }) {
  return 판정 === 'FAIL' ? <rect x={-r} y={-r} width={r * 2} height={r * 2} rx={1.5} /> : <circle r={r} />;
}

interface 그림 {
  라벨: string;
  폭: number;
  설명: string;
  판정?: 마디판정;
  고리?: string;
  묶음?: 묶음마디;
}

const 라벨길이 = { app: 9, feature: 18, req: 26, case: 30 } as const;
const 글크기 = { feature: 12, req: 11, case: 11 } as const;

/**
 * 케이스 이름과 기대 결과는 요구사항 표에 없다 — 케이스 목록이 쓰는 통로로 전부 읽는다. 한 번에 50건이라 페이지를 이어 받는다.
 * 활성 케이스만 읽는다 — 지도 ① 도 활성 케이스만 싣는다(prd/store.ts)
 */
async function 케이스전부(service: string): Promise<Map<string, CaseRow>> {
  const 첫 = await api.cases({ service });
  const 페이지들 = [첫];
  const 페이지수 = Math.ceil(첫.total / 첫.pageSize);
  // 네 페이지씩 부른다 — 케이스가 천 건을 넘는 애플리케이션에서 수십 건을 한꺼번에 부르지 않는다
  for (let 시작 = 2; 시작 <= 페이지수; 시작 += 4) {
    페이지들.push(...(await Promise.all(Array.from({ length: Math.min(4, 페이지수 - 시작 + 1) }, (_, i) => api.cases({ service, page: 시작 + i })))));
  }
  return new Map(페이지들.flatMap((p) => p.items).map((c) => [c.tcId, c]));
}

// 결과보나 · 케이스보나 — 실행 · 케이스 칸이 none 이면 마지막 결과 · 케이스 이름을 안 부르고 케이스 마디에 고리를 안 단다. 부르면 서버가 403 을 낸다 (Prd.tsx 와 같은 규칙)
export function PrdGraph({ service, 결과보나 = false, 케이스보나 = false }: { service: string; 결과보나?: boolean; 케이스보나?: boolean }) {
  const t = use말();
  const 판 = useAsync(() => prdApi.now(service), [service]);
  const last = useAsync(() => (결과보나 ? api.lastByCase() : Promise.resolve(null)), [결과보나]);
  const 결과 = useMemo((): 결과읽기 | null => {
    if (last.data === null) return null;
    const 표 = new Map(last.data.items.map((l) => [`${l.tcId}:${l.platform}`, 읽은결과(l)]));
    return (tcId, platform) => 표.get(`${tcId}:${platform}`);
  }, [last.data]);
  const 묶음들 = useMemo(() => (판.data === null ? [] : 나무세우기(판.data.items, 판.data.cases, 결과)), [판.data, 결과]);
  const [펼친, set펼친] = useState<ReadonlySet<string>>(new Set());
  // 처음 펼칠 때 읽는다 — 접힌 그림에는 케이스 마디가 없다
  const [펼친적, set펼친적] = useState(false);
  const 케이스들 = useAsync(() => (케이스보나 && 펼친적 ? 케이스전부(service) : Promise.resolve(null)), [service, 케이스보나, 펼친적]);
  const [가리킴, set가리킴] = useState<string | null>(null);

  const 마디들 = useMemo(() => 보이는마디들(묶음들, 펼친), [묶음들, 펼친]);
  const 그림들 = useMemo(() => {
    const 표 = new Map<string, 그림>([['app', { 라벨: 긴이름(service, 라벨길이.app), 폭: 0, 설명: service }]]);
    for (const f of 묶음들) {
      const 이름 = 긴이름(f.이름, 라벨길이.feature);
      // 굵은 글씨라 어림보다 조금 넓다
      const 폭 = 글폭(f.실패 > 0 ? `${이름} Fail ${String(f.실패)}` : 이름, 글크기.feature) * 1.06;
      표.set(`f:${f.이름}`, { 라벨: 이름, 폭, 설명: t('{묶음} · 요구사항 {건수}건', { 묶음: f.이름, 건수: f.요구.length }), 묶음: f });
      if (!펼친.has(f.이름)) continue;
      for (const r of f.요구) {
        const 상태 = 판정글(r.판정) || (r.판정 === 'NONE' ? (r.케이스.length === 0 ? t('미작성') : t('미커버(못 읽음)')) : '');
        const 글 = 긴이름(r.text, 라벨길이.req);
        표.set(r.reqId, { 라벨: 글, 폭: 글폭(글, 글크기.req), 설명: [r.reqId, 상태, r.text].filter((x) => x !== '').join(' · '), 판정: r.판정, 고리: PRD항목주소(r.reqId) });
        for (const c of r.케이스) {
          const 줄 = 케이스들.data?.get(c.tcId);
          const 라벨 = 긴이름(케이스라벨(c.축, 줄?.name, c.tcId), 라벨길이.case);
          const 기대 = 줄?.verifyStatements ?? [];
          const 설명 = [
            [c.tcId, 판정글(c.판정)].filter((x) => x !== '').join(' · '),
            ...(줄 === undefined ? [] : [줄.name]),
            ...(기대.length === 0 ? [] : [`${t('기대 결과')}: ${기대.join(' / ')}`]),
          ].join('\n');
          표.set(`${r.reqId}/${c.tcId}`, { 라벨, 폭: 글폭(라벨, 글크기.case), 설명, 판정: c.판정, 고리: 케이스보나 ? 케이스주소(c.tcId) : undefined });
        }
      }
    }
    return 표;
  }, [묶음들, 펼친, 케이스들.data, 케이스보나, service, t]);

  // 가리킨 마디와 이어진 것 — 아래로는 딸린 것 전부, 위로는 애플리케이션까지다
  const 이어진 = useMemo(() => {
    if (가리킴 === null) return null;
    const 켜진 = new Set([가리킴]);
    // 차례가 부모 먼저라 한 번 훑으면 딸린 것이 다 들어온다
    for (const m of 마디들) if (m.부모 !== null && 켜진.has(m.부모)) 켜진.add(m.id);
    const 부모 = new Map(마디들.map((m) => [m.id, m.부모]));
    for (let id = 부모.get(가리킴); id !== null && id !== undefined; id = 부모.get(id)) 켜진.add(id);
    return 켜진;
  }, [가리킴, 마디들]);

  // 펼친 묶음마다 딸린 요구사항 · 케이스가 설 자리
  const 덩이들 = useMemo(
    () => new Map(묶음들.filter((f) => 펼친.has(f.이름)).map((f) => [`f:${f.이름}`, 덩이놓기(f, (id) => 그림들.get(id)?.폭 ?? 0)])),
    [묶음들, 펼친, 그림들],
  );

  const 묶음폭 = useMemo(() => 묶음들.map((f) => ({ id: `f:${f.이름}`, 라벨폭: 그림들.get(`f:${f.이름}`)?.폭 ?? 0 })), [묶음들, 그림들]);
  const { 그림판, 뿌리, 확대, 다시맞추기, 초점두기, 누름, 움직임, 끈뒤누름막기 } = use그래프움직임({ 준비: 판.data !== null, 마디들, 묶음폭, 덩이들 });

  if (판.error !== null) return <Failed error={판.error} />;
  if (판.data === null) return <Loading />;

  const 셈 = 그래프셈(묶음들);
  const 다펼침 = 묶음들.length > 0 && 묶음들.every((f) => 펼친.has(f.이름));
  const 펼치기 = (다음: ReadonlySet<string>, 본것: string | null) => {
    초점두기(본것);
    if (다음.size > 0) set펼친적(true);
    set펼친(다음);
  };
  const 여닫기 = (이름: string) => {
    const 다음 = new Set(펼친);
    if (다음.delete(이름)) 펼치기(다음, null);
    else 펼치기(다음.add(이름), `f:${이름}`);
  };
  const 키로여닫기 = (e: KeyboardEvent, 이름: string) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    여닫기(이름);
  };
  // 요구사항 · 케이스는 고리(a)가 마디를 감싼다 — 초점은 고리에 오니 안쪽에서도 마디를 찾는다
  const 가리키기 = (e: PointerEvent | FocusEvent) => {
    const 것 = e.target as Element;
    set가리킴((것.closest('[data-id]') ?? (것.tagName.toLowerCase() === 'a' ? 것.querySelector('[data-id]') : null))?.getAttribute('data-id') ?? null);
  };
  // 키보드로 옮긴 초점만 강조한다 — 마우스로 누른 마디는 초점이 남아 마우스를 떼도 강조가 안 풀린다
  const 초점강조 = (e: FocusEvent) => {
    if ((e.target as Element).matches(':focus-visible')) 가리키기(e);
  };
  const 켬 = (id: string): string => (이어진?.has(id) === true ? ' on' : '');

  return (
    <>
      <Head
        위치={t('PRD 관리')}
        제목={t('기능 그래프')}
        부제={판.data.version === 0 ? t('아직 PRD 가 없습니다') : t('기능 묶음 {묶음}건 · 요구사항 {건수}건 · 케이스 {케이스}건', { 묶음: 셈.묶음, 건수: 셈.요구, 케이스: 셈.케이스 })}
      />
      {last.error === null ? null : <p className="prd-note bad">{t('마지막 결과를 못 읽었습니다 — {까닭}', { 까닭: last.error })}</p>}
      {케이스들.error === null ? null : <p className="prd-note bad">{t('케이스 이름을 못 읽었습니다 — {까닭}', { 까닭: 케이스들.error })}</p>}
      {판.data.version === 0 ? (
        <div className="screen">
          <div className="empty">{t('아직 PRD 가 없습니다')}</div>
        </div>
      ) : (
        <div className="pg-panel">
          <div className="pg-legend">
            <span><i className="pg-dot app" />{t('애플리케이션§마디')}</span>
            <span><i className="pg-dot feature" />{t('기능 묶음')}</span>
            <span><i className="pg-dot req" />{t('요구사항§마디')}</span>
            <span><i className="pg-dot case" />{t('케이스')}</span>
            <i className="pg-sep" />
            <span><i className="pg-dot v-pass" />Pass</span>
            <span><i className="pg-dot v-fail" />Fail</span>
            <span><i className="pg-dot v-na" />Not tested</span>
            <span><i className="pg-dot v-none" />{t('미작성')}</span>
            <i className="pg-sep" />
            <button className="pg-all" onClick={() => 펼치기(다펼침 ? new Set() : new Set(묶음들.map((f) => f.이름)), null)}>
              {다펼침 ? t('모두 접기') : t('모두 펼치기')}
            </button>
            <span className="pg-hint">{t('기능 묶음을 누르면 펼치거나 접습니다')}</span>
          </div>
          <span className="pg-tools">
            <button className="btn ghost small" aria-label={t('축소')} onClick={() => 확대(1 / 1.3)}>−</button>
            <button className="btn ghost small" aria-label={t('확대')} onClick={() => 확대(1.3)}>+</button>
            <button className="btn ghost small" onClick={다시맞추기}>{t('화면에 맞추기')}</button>
          </span>
          <span className="pg-hint pg-how">{t('드래그로 이동 · 스크롤로 확대 · 마우스를 가져가면 연결 강조')}</span>
          <svg ref={그림판} className="pg-svg" role="group" aria-label={t('기능 그래프')} onPointerDown={누름} onPointerMove={움직임} onClickCapture={끈뒤누름막기}>
            <g ref={뿌리} className={`pg-tree${이어진 === null ? '' : ' pg-hover'}`}>
              <g>
                {마디들.map((m) =>
                  m.부모 === null ? null : (
                    <line key={m.id} data-id={m.id} className={`pg-edge${m.종류 === 'case' ? ' dash' : ''}${이어진?.has(m.id) === true && 이어진.has(m.부모) ? ' on' : ''}`} />
                  ),
                )}
              </g>
              <g onPointerOver={가리키기} onPointerLeave={() => set가리킴(null)} onFocus={초점강조} onBlur={() => set가리킴(null)}>
                {마디들.map((m) => {
                  const 것 = 그림들.get(m.id);
                  if (것 === undefined) return null;
                  if (m.종류 === 'app') {
                    return (
                      <g key={m.id} data-id={m.id} className={`pg-node app${켬(m.id)}`}>
                        <title>{것.설명}</title>
                        <circle r={반지름.app} />
                        <text className="pg-in" dy="0.35em" textAnchor="middle">{것.라벨}</text>
                      </g>
                    );
                  }
                  if (것.묶음 !== undefined) {
                    const f = 것.묶음;
                    const 열림 = 펼친.has(f.이름);
                    return (
                      <g
                        key={m.id}
                        data-id={m.id}
                        className={`pg-node feature${켬(m.id)}`}
                        role="button"
                        tabIndex={0}
                        aria-expanded={열림}
                        aria-label={것.설명}
                        onClick={() => 여닫기(f.이름)}
                        onKeyDown={(e) => 키로여닫기(e, f.이름)}
                      >
                        <title>{f.이름}</title>
                        <circle r={반지름.feature} />
                        {/* 접힌 묶음에는 펼치면 나올 마디 수를, 펼친 묶음에는 접는 표시를 적는다 */}
                        <text className="pg-in" dy="0.35em" textAnchor="middle">{열림 ? '−' : `+${String(f.항목)}`}</text>
                        <text className="pg-label" dy="0.35em">
                          {것.라벨}
                          {f.실패 > 0 ? <tspan className="pg-fail"> Fail {f.실패}</tspan> : null}
                        </text>
                      </g>
                    );
                  }
                  const 판정 = 것.판정 ?? null;
                  // 클래스 · 자리는 안쪽 g 가 쥔다 — React 타입이 svg 안의 a 를 HTML 고리로 봐서 transform 을 못 단다
                  const 마디 = (
                    <g key={m.id} data-id={m.id} className={`pg-node ${m.종류} ${판정클래스(판정)}${켬(m.id)}`}>
                      <title>{것.설명}</title>
                      <모양 판정={판정} r={반지름[m.종류]} />
                      <text className="pg-label" dy="0.35em">{것.라벨}</text>
                    </g>
                  );
                  return 것.고리 === undefined ? 마디 : <a key={m.id} href={것.고리}>{마디}</a>;
                })}
              </g>
            </g>
          </svg>
        </div>
      )}
    </>
  );
}
