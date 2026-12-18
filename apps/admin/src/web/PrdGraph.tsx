// [PRD 관리 › 기능 그래프] 화면 — 기능 묶음 · 요구사항 · 케이스의 관계와 마지막 판정을 둥근 나무 그림으로 본다 (도메인/작성 §3.6 "기능 그래프")
// 읽기만 한다. 수정 · 확정은 [요구사항] 화면에서 한다 — 요구사항 마디를 누르면 그 줄로, 케이스 마디를 누르면 그 케이스로 간다

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';

import { 읽은결과, type 결과읽기 } from '../prd/trace.js';
import { api } from './api.js';
import { Head } from './Head.js';
import { use말 } from './i18n.js';
import { prdApi } from './prdApi.js';
import { 그래프셈, 나무세우기, 배치하기, type 마디판정, type 요구마디, type 자리 } from './prdGraphView.js';
import { PRD항목주소, 케이스주소 } from './route.js';
import { Failed, Loading, useAsync } from './ui.js';

const 판정클래스 = (판정: 마디판정): string => (판정 === 'PASS' ? 'v-pass' : 판정 === 'FAIL' ? 'v-fail' : 판정 === 'NA' ? 'v-na' : 판정 === 'NONE' ? 'v-none' : 'v-unknown');
const 판정글 = (판정: 마디판정): string => (판정 === 'PASS' ? 'Pass' : 판정 === 'FAIL' ? 'Fail' : 판정 === 'NA' ? 'Not tested' : '');

/** Fail 은 네모다 — 색만으로 말하지 않는다 (DESIGN.md "접근성 기준") */
function 모양({ 판정, r }: { 판정: 마디판정; r: number }) {
  return 판정 === 'FAIL' ? <rect x={-r} y={-r} width={r * 2} height={r * 2} rx={1.5} /> : <circle r={r} />;
}

/** 바깥으로 눕힌 라벨. 왼쪽 반은 뒤집혀 있어 끝을 마디에 맞춘다 */
function 라벨({ 자, 띄움, 올림 = false, children }: { 자: 자리; 띄움: number; 올림?: boolean; children: ReactNode }) {
  return (
    <text className="pg-label" transform={`rotate(${String(자.각)})`} x={자.왼쪽 ? -띄움 : 띄움} dy={올림 ? '-0.55em' : '0.35em'} textAnchor={자.왼쪽 ? 'end' : 'start'}>
      {children}
    </text>
  );
}

const 긴이름 = (글: string, 최대 = 18): string => (글.length > 최대 ? `${글.slice(0, 최대 - 1)}…` : 글);
const 여유 = 150;
const 봄제한 = (k: number): number => Math.min(3, Math.max(0.05, k));

// 결과보나 · 케이스보나 — 실행 · 케이스 칸이 none 이면 마지막 결과를 안 부르고 케이스 마디에 고리를 안 단다. 부르면 서버가 403 을 낸다 (Prd.tsx 와 같은 규칙)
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
  const 놓임 = useMemo(() => 배치하기(묶음들, 펼친), [묶음들, 펼친]);
  const [봄, set봄] = useState({ x: 0, y: 0, k: 1 });
  const 그림 = useRef<SVGSVGElement>(null);
  const 끌기 = useRef<{ x: number; y: number; 끌었나: boolean } | null>(null);

  const 맞추기 = () => {
    // jsdom 은 크기를 0 으로 준다 — 그때는 흔한 판 크기로 잡는다
    const 폭 = 그림.current?.clientWidth || 1000;
    const 높이 = 그림.current?.clientHeight || 620;
    set봄({ x: 폭 / 2, y: 높이 / 2, k: Math.min(1, Math.min(폭, 높이) / (2 * (놓임.반지름 + 여유))) });
  };
  // 펼치면 고리가 커져 마디가 판 밖으로 나간다 — 펼치거나 접을 때마다 전체가 보이게 다시 맞춘다(반지름이 그대로여도 자리는 변경된다). 처음에는 Loading 이라 svg 가 없어 판이 온 뒤에도 한 번 맞춘다
  useEffect(맞추기, [놓임, 판.data]);

  // 휠은 확대다. React 의 onWheel 은 passive 라 페이지 스크롤을 못 막는다
  useEffect(() => {
    const el = 그림.current;
    if (el === null) return undefined;
    const 굴림 = (e: WheelEvent) => {
      e.preventDefault();
      const 상자 = el.getBoundingClientRect();
      const [cx, cy] = [e.clientX - 상자.left, e.clientY - 상자.top];
      set봄((v) => {
        const k = 봄제한(v.k * Math.exp(-e.deltaY * 0.0015));
        return { k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k };
      });
    };
    el.addEventListener('wheel', 굴림, { passive: false });
    return () => el.removeEventListener('wheel', 굴림);
    // 처음에는 Loading 이라 svg 가 없다 — 판이 온 뒤에 건다
  }, [판.data]);

  if (판.error !== null) return <Failed error={판.error} />;
  if (판.data === null) return <Loading />;

  const 셈 = 그래프셈(묶음들);
  const 다펼침 = 묶음들.length > 0 && 묶음들.every((f) => 펼친.has(f.이름));
  const 여닫기 = (이름: string) => {
    const 다음 = new Set(펼친);
    if (!다음.delete(이름)) 다음.add(이름);
    set펼친(다음);
  };
  const 확대 = (배: number) => {
    const [cx, cy] = [(그림.current?.clientWidth || 1000) / 2, (그림.current?.clientHeight || 620) / 2];
    set봄((v) => {
      const k = 봄제한(v.k * 배);
      return { k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k };
    });
  };
  // 포인터를 svg 에 붙잡아 두면 누름이 마디가 아니라 svg 에 떨어진다 — 붙잡지 않고 끈 거리만 센다
  const 누름 = (e: PointerEvent<SVGSVGElement>) => {
    if (e.button === 0) 끌기.current = { x: e.clientX, y: e.clientY, 끌었나: false };
  };
  const 움직임 = (e: PointerEvent<SVGSVGElement>) => {
    const 앞 = 끌기.current;
    if (앞 === null || e.buttons === 0) return;
    const [dx, dy] = [e.clientX - 앞.x, e.clientY - 앞.y];
    if (!앞.끌었나 && Math.hypot(dx, dy) < 4) return;
    끌기.current = { x: e.clientX, y: e.clientY, 끌었나: true };
    set봄((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
  };
  // 끌다가 마디 위에서 손을 떼면 그 마디가 눌린다 — 끈 뒤의 누름은 삼킨다
  const 끈뒤누름막기 = (e: MouseEvent) => {
    if (끌기.current?.끌었나 !== true) return;
    e.preventDefault();
    e.stopPropagation();
    끌기.current = null;
  };
  const 키로여닫기 = (e: KeyboardEvent, 이름: string) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    여닫기(이름);
  };

  const 요구가지 = (r: 요구마디, 부모: 자리) => {
    const 자 = 놓임.자리.get(r.reqId);
    if (자 === undefined) return null;
    const 설명 = [r.reqId, 판정글(r.판정) || (r.판정 === 'NONE' ? (r.케이스.length === 0 ? t('미작성') : t('미커버(못 읽음)')) : ''), r.text].filter((글) => 글 !== '').join(' · ');
    return (
      <g key={r.reqId} className="pg-twig">
        <line className="pg-edge" x1={부모.x} y1={부모.y} x2={자.x} y2={자.y} />
        {r.케이스.map((c) => {
          const 끝 = 놓임.자리.get(`${r.reqId}/${c.tcId}`);
          if (끝 === undefined) return null;
          // 클래스 · 자리는 안쪽 g 가 쥔다 — React 타입이 svg 안의 a 를 HTML 고리로 봐서 transform 을 못 단다
          const 마디 = (
            <g className={`pg-node case ${판정클래스(c.판정)}`} transform={`translate(${String(끝.x)} ${String(끝.y)})`}>
              <title>{[c.tcId, 판정글(c.판정)].filter((글) => 글 !== '').join(' · ')}</title>
              <모양 판정={c.판정} r={4.5} />
              <라벨 자={끝} 띄움={9}>{c.tcId}</라벨>
            </g>
          );
          return (
            <g key={c.tcId}>
              <line className="pg-edge" x1={자.x} y1={자.y} x2={끝.x} y2={끝.y} />
              {케이스보나 ? <a href={케이스주소(c.tcId)}>{마디}</a> : 마디}
            </g>
          );
        })}
        <a href={PRD항목주소(r.reqId)}>
          <g className={`pg-node req ${판정클래스(r.판정)}`} transform={`translate(${String(자.x)} ${String(자.y)})`}>
            <title>{설명}</title>
            <모양 판정={r.판정} r={7} />
            {/* 케이스로 가는 선과 겹치지 않게 케이스가 있으면 선 위로 올린다 */}
            <라벨 자={자} 띄움={11} 올림={r.케이스.length > 0}>{r.reqId.replace(/^.*-REQ-/, 'REQ-')}</라벨>
          </g>
        </a>
      </g>
    );
  };

  return (
    <>
      <Head
        위치={t('PRD 관리')}
        제목={t('기능 그래프')}
        부제={판.data.version === 0 ? t('아직 PRD 가 없습니다') : t('기능 묶음 {묶음}건 · 요구사항 {건수}건 · 케이스 {케이스}건', { 묶음: 셈.묶음, 건수: 셈.요구, 케이스: 셈.케이스 })}
      />
      {last.error === null ? null : <p className="prd-note bad">{t('마지막 결과를 못 읽었습니다 — {까닭}', { 까닭: last.error })}</p>}
      {판.data.version === 0 ? (
        <div className="screen">
          <div className="empty">{t('아직 PRD 가 없습니다')}</div>
        </div>
      ) : (
        <div className="pg-panel">
          <div className="pg-bar">
            <span className="pg-legend">
              <span><svg width="14" height="14" className="pg-node feature" aria-hidden="true"><circle cx="7" cy="7" r="5.5" /></svg>{t('기능 묶음')}</span>
              <span><svg width="14" height="14" className="pg-node v-pass" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /></svg>Pass</span>
              <span><svg width="14" height="14" className="pg-node v-fail" aria-hidden="true"><rect x="2.5" y="2.5" width="9" height="9" rx="1.5" /></svg>Fail</span>
              <span><svg width="14" height="14" className="pg-node v-na" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /></svg>Not tested</span>
              <span><svg width="14" height="14" className="pg-node v-none" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /></svg>{t('미작성')}</span>
            </span>
            <span className="pg-hint">{t('드래그로 이동 · 스크롤로 확대 · 기능 묶음을 누르면 펼쳐집니다')}</span>
            <span className="pg-tools">
              <button className="btn ghost small" onClick={() => set펼친(다펼침 ? new Set() : new Set(묶음들.map((f) => f.이름)))}>
                {다펼침 ? t('모두 접기') : t('모두 펼치기')}
              </button>
              <button className="btn ghost small" aria-label={t('축소')} onClick={() => 확대(1 / 1.3)}>−</button>
              <button className="btn ghost small" aria-label={t('확대')} onClick={() => 확대(1.3)}>+</button>
              <button className="btn ghost small" onClick={맞추기}>{t('화면에 맞추기')}</button>
            </span>
          </div>
          <svg ref={그림} className="pg-svg" role="group" aria-label={t('기능 그래프')} onPointerDown={누름} onPointerMove={움직임} onClickCapture={끈뒤누름막기}>
            <g className="pg-tree" transform={`translate(${String(봄.x)} ${String(봄.y)}) scale(${String(봄.k)})`}>
              {묶음들.map((f) => {
                const 자 = 놓임.자리.get(`f:${f.이름}`);
                if (자 === undefined) return null;
                const 열림 = 펼친.has(f.이름);
                return (
                  <g key={f.이름} className="pg-branch">
                    <line className="pg-edge" x1={0} y1={0} x2={자.x} y2={자.y} />
                    {열림 ? f.요구.map((r) => 요구가지(r, 자)) : null}
                    <g
                      className="pg-node feature"
                      role="button"
                      tabIndex={0}
                      aria-expanded={열림}
                      aria-label={t('{묶음} · 요구사항 {건수}건', { 묶음: f.이름, 건수: f.요구.length })}
                      transform={`translate(${String(자.x)} ${String(자.y)})`}
                      onClick={() => 여닫기(f.이름)}
                      onKeyDown={(e) => 키로여닫기(e, f.이름)}
                    >
                      <title>{f.이름}</title>
                      <circle r={15} />
                      {열림 ? null : <text className="pg-count" dy="0.35em" textAnchor="middle">+{f.요구.length}</text>}
                      <라벨 자={자} 띄움={21} 올림={열림}>
                        {긴이름(f.이름)}
                        {f.실패 > 0 ? <tspan className="pg-fail"> Fail {f.실패}</tspan> : null}
                      </라벨>
                    </g>
                  </g>
                );
              })}
              <g className="pg-node app">
                <circle r={26} />
                <text dy="0.35em" textAnchor="middle">{service}</text>
              </g>
            </g>
          </svg>
        </div>
      )}
    </>
  );
}
