// 시험 실행과 정식 실행이 같이 쓰는 실행 중 화면. 왼쪽 위 요약 · 케이스 목록, 왼쪽 아래 지금 케이스의 단계, 오른쪽 장면 (2026-12-07 사용자 "시험실행과 정식실행 둘다 동일 UI")
// 두 창은 무엇을 받아 오는지만 다르다. 받아 온 것을 줄 · 단계 · 장면으로 옮기는 일은 각 창(RunPickTrialRun · RunProgressModal)이 한다

import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';

import type { DoneCase } from '@platform/kit/types';

import { use말, use언어 } from './i18n.js';
import { 셈알약, 막힌덧 } from './RunLiveLeft.js';
import { 걸린글, 째글, type 도는단계줄 } from './trialView.js';

export type 줄상태 = 'run' | 'wait' | 'pass' | 'fail' | 'na' | 'blocked';

/** 프로시저가 끝나기 전에 테스트 실행기가 먼저 알린 케이스 판정의 줄 색 — 정식 실행 · 시험 실행이 같이 쓴다 (2026-12-09 사용자) */
export const 먼저온판정 = (d: DoneCase): 줄상태 => (d.status === 'PASS' ? 'pass' : d.status === 'FAIL' ? 'fail' : d.blocked === true ? 'blocked' : 'na');

export interface 진행줄 {
  키: string;
  tcId: string;
  이름: string;
  procId: string | null;
  procName: string | null;
  상태: 줄상태;
  /** 디바이스 이름. 목록에 디바이스가 둘 이상일 때만 줄마다 적는다 */
  디바이스: string;
}

export interface 진행요약 {
  전체: number;
  pass: number;
  fail: number;
  /** Blocked 를 포함한 Not tested 수 */
  na: number;
  blocked: number;
  /** 정식 실행만. 서버가 잰 남은 시간 글 */
  남은글?: string;
  /** 판정 중 미확정이 있으면 "그중 미확정 N건". 없으면 빈 글 */
  미확정글?: string;
}

export interface 장면 {
  키: string;
  /** 크게 보기 단추를 받아 장면 머리 끝에 단다 */
  그린다: (크게단추: ReactNode) => ReactNode;
}

interface 덩어리 {
  키: string;
  procId: string | null;
  procName: string | null;
  줄들: 진행줄[];
}

/** 같은 프로시저의 줄을 처음 나온 자리에 모은다. 옛 형태 케이스는 줄 하나가 덩어리 하나다 */
export function 덩어리로(줄들: 진행줄[]): 덩어리[] {
  const 결과: 덩어리[] = [];
  for (const 줄 of 줄들) {
    const 앞 = 줄.procId === null ? undefined : 결과.find((d) => d.procId === 줄.procId);
    if (앞 === undefined) 결과.push({ 키: 줄.procId ?? 줄.키, procId: 줄.procId, procName: 줄.procName, 줄들: [줄] });
    else 앞.줄들.push(줄);
  }
  return 결과;
}

// 줄이 이보다 많으면 지금 도는 프로시저만 펼친다. 184건 실행이 끝없이 이어지지 않게
const 다펼칠최대 = 40;

function 알약({ 상태 }: { 상태: 줄상태 }) {
  const t = use말();
  const 글 = { run: t('진행 중'), wait: t('대기'), pass: 'Pass', fail: 'Fail', na: 'Not tested', blocked: 'Blocked' }[상태];
  return <span className={`pill ${상태 === 'blocked' ? 'na' : 상태}`}>{글}</span>;
}

const 셈 = (줄들: 진행줄[], ...상태들: 줄상태[]): number => 줄들.filter((줄) => 상태들.includes(줄.상태)).length;

function 프로시저머리({ d, 열림, on펼침 }: { d: 덩어리; 열림: boolean; on펼침: () => void }) {
  const t = use말();
  const 수 = (
    [
      ['Pass', 셈(d.줄들, 'pass')],
      ['Fail', 셈(d.줄들, 'fail')],
      ['Not tested', 셈(d.줄들, 'na', 'blocked')],
    ] as const
  ).filter(([, n]) => n !== 0);
  return (
    <button type="button" className="lv-proc" aria-expanded={열림} onClick={on펼침}>
      <span className="lv-caret" aria-hidden="true">
        {열림 ? '▾' : '▸'}
      </span>
      <span className="lv-proc-t">
        <span className="lv-proc-name">{d.procName}</span>
        <span className="lv-sub">
          <span className="mono">{d.procId}</span> · {t('케이스 {건수}건', { 건수: d.줄들.length })}
          {수.map(([이름, n]) => ` · ${이름} ${String(n)}`).join('')}
        </span>
      </span>
    </button>
  );
}

function 케이스줄({ 줄, 차례, 디바이스보임, 지금 }: { 줄: 진행줄; 차례: number | null; 디바이스보임: boolean; 지금?: Ref<HTMLLIElement> }) {
  return (
    <li className={줄.상태 === 'run' ? 'lv-case cur' : 줄.상태 === 'wait' ? 'lv-case wait' : 'lv-case'} ref={지금}>
      <span className="lv-seq num">{차례 ?? ''}</span>
      <span className="lv-case-t">
        <span className="lv-name">{줄.이름}</span>
        <span className="lv-sub">
          <span className="mono">{줄.tcId}</span>
          {디바이스보임 ? ` · ${줄.디바이스}` : null}
        </span>
      </span>
      <알약 상태={줄.상태} />
    </li>
  );
}

// 5000건짜리 실행도 2초마다 다시 그린다. 줄이 이보다 많으면 지금 실행 중인 덩어리 앞뒤만 그리고 나머지는 건수로 적는다
const 줄최대 = 200;
const 앞덩어리 = 20;
const 그릴덩어리 = 100;

const 건수 = (ds: 덩어리[]) => ds.reduce((n, d) => n + d.줄들.length, 0);

/** 펼친 덩어리 하나가 줄최대를 넘으면 그 안에서도 지금 줄 앞뒤만 그린다 — 케이스 2000건짜리 프로시저 하나면 덩어리 자르기가 듣지 않는다 */
export function 덩어리안자리(줄들: 진행줄[]): { 시작: number; 끝: number } {
  if (줄들.length <= 줄최대) return { 시작: 0, 끝: 줄들.length };
  const 찾기 = (상태: 줄상태) => 줄들.findIndex((줄) => 줄.상태 === 상태);
  const 기준 = [찾기('run'), 찾기('wait')].find((i) => i >= 0) ?? 줄들.length - 1;
  const 시작 = Math.max(0, Math.min(기준 - 앞덩어리, 줄들.length - 그릴덩어리));
  return { 시작, 끝: 시작 + 그릴덩어리 };
}

/** 그릴 덩어리와 앞뒤로 접은 건수. 실행 중인 덩어리가 없으면 첫 대기, 그것도 없으면(다 완료) 끝에서 앞으로 센다 */
export function 보일자리(덩어리들: 덩어리[], 줄수: number): { 보일: 덩어리[]; 앞남은: number; 뒤남은: number } {
  if (줄수 <= 줄최대) return { 보일: 덩어리들, 앞남은: 0, 뒤남은: 0 };
  const 찾기 = (상태: 줄상태) => 덩어리들.findIndex((d) => d.줄들.some((줄) => 줄.상태 === 상태));
  const 기준 = [찾기('run'), 찾기('wait')].find((i) => i >= 0) ?? 덩어리들.length - 1;
  const 시작 = Math.max(0, Math.min(기준 - 앞덩어리, 덩어리들.length - 그릴덩어리));
  const 끝 = 시작 + 그릴덩어리;
  return { 보일: 덩어리들.slice(시작, 끝), 앞남은: 건수(덩어리들.slice(0, 시작)), 뒤남은: 건수(덩어리들.slice(끝)) };
}

function 케이스목록({ 줄들 }: { 줄들: 진행줄[] }) {
  const t = use말();
  const 덩어리들 = 덩어리로(줄들);
  const 디바이스보임 = new Set(줄들.map((줄) => 줄.디바이스)).size > 1;
  // 사람이 누른 것만 기억한다. 누르지 않은 프로시저는 줄이 적으면 다 펼치고 많으면 도는 것만 펼친다
  const [누름, set누름] = useState<Record<string, boolean>>({});
  const 목록 = useRef<HTMLDivElement>(null);
  const 지금줄 = useRef<HTMLLIElement>(null);
  const 지금키 = 줄들.find((줄) => 줄.상태 === 'run')?.키;

  useEffect(() => {
    const 칸 = 목록.current;
    const li = 지금줄.current;
    if (칸 === null || li === null) return;
    // 칸의 scrollTop 만 옮긴다. scrollIntoView 는 창 바깥 칸까지 굴린다.
    // 프로시저 헤더가 같이 보이게 덩어리 맨 위로 맞추고, 그러면 지금 줄이 칸 밖이면 지금 줄을 1/3 자리에 둔다
    // 옛 형태 케이스는 헤더가 없다. 그때는 방금 판정 난 줄도 보이게 지금 줄을 1/3 자리에 둔다
    const 덩어리 = li.closest('section');
    const 위 = 덩어리?.querySelector('.lv-proc') == null || !(덩어리 instanceof HTMLElement) ? null : 덩어리.offsetTop;
    칸.scrollTop = 위 !== null && li.offsetTop + li.offsetHeight - 위 <= 칸.clientHeight ? 위 : Math.max(0, li.offsetTop - 칸.clientHeight / 3);
  }, [지금키]);

  const { 보일, 앞남은, 뒤남은 } = 보일자리(덩어리들, 줄들.length);

  return (
    <div className="lv-list" ref={목록}>
      {앞남은 === 0 ? null : <p className="hint lv-more">{t('외 {건수}건', { 건수: 앞남은 })}</p>}
      {보일.map((d) => {
        const 도는 = d.줄들.some((줄) => 줄.상태 === 'run');
        const 열림 = d.procId === null || (누름[d.키] ?? (도는 || 줄들.length <= 다펼칠최대));
        return (
          <section key={d.키} className={도는 ? 'lv-group on' : 'lv-group'}>
            {d.procId === null ? null : <프로시저머리 d={d} 열림={열림} on펼침={() => set누름((앞) => ({ ...앞, [d.키]: !열림 }))} />}
            {!열림 ? null : (
              <ul>
                {d.줄들.slice(덩어리안자리(d.줄들).시작, 덩어리안자리(d.줄들).끝).map((줄, n) => {
                  const i = 덩어리안자리(d.줄들).시작 + n;
                  return (
                  <케이스줄 key={줄.키} 줄={줄} 차례={d.procId === null ? null : i + 1} 디바이스보임={디바이스보임} {...(줄.키 === 지금키 && { 지금: 지금줄 })} />
                  );
                })}
              </ul>
            )}
            {!열림 || d.줄들.length <= 줄최대 ? null : (
              <p className="hint lv-more">{t('그중 {건수}건만 보입니다', { 건수: 그릴덩어리 })}</p>
            )}
          </section>
        );
      })}
      {뒤남은 === 0 ? null : <p className="hint lv-more">{t('외 {건수}건', { 건수: 뒤남은 })}</p>}
    </div>
  );
}

/** 지금 케이스의 단계. 제목을 알면 처음부터 다 보이고 남은 단계는 흐리다. 지금 줄이 칸 아래 끝에 닿게 따라 구른다 */
function 단계목록({ 줄들, 끝남 }: { 줄들: 도는단계줄[]; 끝남: boolean }) {
  const t = use말();
  const 언어 = use언어();
  const 목록 = useRef<HTMLOListElement>(null);
  const 볼줄 = useRef<HTMLLIElement>(null);
  const 지금seq = 줄들.find((줄) => 줄.상태 === 'now')?.seq;

  useEffect(() => {
    const 칸 = 목록.current;
    const li = 볼줄.current;
    if (칸 === null || li === null) return;
    칸.scrollTop = Math.max(0, li.offsetTop + li.offsetHeight - 칸.clientHeight);
  }, [지금seq]);

  if (줄들.length === 0) return <p className="trial-now-none">{t('첫 단계를 기다리는 중')}</p>;
  return (
    <ol className="trial-now-steps" ref={목록}>
      {줄들.map((줄) => {
        // 끝난 뒤 결과를 받기 전 마지막 단계도 지금 단계로 두면 멈춘 시계처럼 보인다
        const 상태 = 끝남 && 줄.상태 === 'now' ? 'done' : 줄.상태;
        return (
          <li key={줄.seq} ref={줄.seq === 지금seq ? 볼줄 : undefined} className={상태} aria-current={상태 === 'now' ? 'step' : undefined}>
            <span className="no">{줄.seq}</span>
            <span>{줄.title}</span>
            <span className="t">{줄.ms === undefined || 상태 === 'wait' ? '' : 상태 === 'now' ? 째글(줄.ms, 언어) : 걸린글(줄.ms, 언어)}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function 실행중화면({
  요약,
  줄들,
  단계,
  장면들,
}: {
  요약: 진행요약;
  줄들: 진행줄[];
  /** 지금 케이스의 단계. 아직 도는 케이스가 없으면 null. 시간은 정식 실행의 경과 / 제한 */
  단계: { 줄들: 도는단계줄[]; 끝남: boolean; 시간?: string | null; /** 저장한 단계 제목을 아는가. 모르면 받은 단계만 쌓여 줄 수가 전체가 아니다 */ 제목앎?: boolean } | null;
  장면들: 장면[];
}) {
  const t = use말();
  const [크게, set크게] = useState<string | null>(null);
  // 휴대폰은 장면 아래 칸이 좁아 단계와 케이스 목록을 탭으로 하나씩 보인다. PC 는 탭을 숨기고 둘 다 보인다
  const [케이스봄, set케이스봄] = useState(false);
  // 크게 보던 장면이 끝나면 저절로 돌아온다
  const 큰것 = 장면들.find((장) => 장.키 === 크게);
  // 크게 보던 장면이 사라지면 기억도 비운다. 같은 키의 장면이 다음에 오면 누르지 않았는데 크게 열렸다
  useEffect(() => {
    if (크게 !== null && 큰것 === undefined) set크게(null);
  }, [크게, 큰것]);
  const 그릴것 = 큰것 === undefined ? 장면들 : [큰것];
  const 지금단계 = 단계?.줄들.find((줄) => 줄.상태 === 'now')?.seq;

  return (
    <div className={큰것 === undefined ? 'lv' : 'lv big'}>
      {큰것 !== undefined ? null : (
        <div className={케이스봄 ? 'lv-left on-cases' : 'lv-left'}>
          <div className="lv-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={!케이스봄} onClick={() => set케이스봄(false)}>
              {t('단계')}
            </button>
            <button type="button" role="tab" aria-selected={케이스봄} onClick={() => set케이스봄(true)}>
              {t('케이스 목록')}
            </button>
          </div>
          <div className="lv-sum">
            <div className="rl-row">
              <span>{t('{끝난} / {전체} 완료', { 끝난: 요약.pass + 요약.fail + 요약.na, 전체: 요약.전체 })}</span>
              {요약.남은글 === undefined ? null : <span className="hint">{요약.남은글}</span>}
            </div>
            <div className="rl-pills">
              <셈알약 종류="pass" 이름="Pass" 수={요약.pass} />
              <셈알약 종류="fail" 이름="Fail" 수={요약.fail} />
              <셈알약 종류="na" 이름="Not tested" 수={요약.na} 덧={막힌덧(요약)} />
            </div>
            {요약.미확정글 === undefined || 요약.미확정글 === '' ? null : <p className="hint">{요약.미확정글}</p>}
          </div>
          <케이스목록 줄들={줄들} />
          <div className="lv-steps">
            <div className="lv-steps-h">
              <span>{지금단계 === undefined || 단계 === null ? t('단계') : 단계.제목앎 === false ? t('{번호}단계', { 번호: 지금단계 }) : t('단계 {번호} / {전체}', { 번호: 지금단계, 전체: 단계.줄들.length })}</span>
              {단계?.시간 == null ? null : <span className="hint">{단계.시간}</span>}
            </div>
            <단계목록 줄들={단계?.줄들 ?? []} 끝남={단계?.끝남 ?? false} />
          </div>
        </div>
      )}
      <div className={그릴것.length > 1 ? 'lv-right two' : 'lv-right'}>
        {그릴것.map((장) => (
          // 장면 칸 크기 규칙(trialRunning.css · trialLive.css 의 .trial-colR)을 그대로 쓴다
          <div key={장.키} className="lv-scene trial-colR">
            {장.그린다(
              <button type="button" className="btn small ghost lc-zoom" onClick={() => set크게(큰것 === undefined ? 장.키 : null)} aria-pressed={큰것 !== undefined}>
                {큰것 === undefined ? t('크게 보기') : t('작게 보기')}
              </button>,
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 맨 위 띠. 실행 번호나 기록 안내 대신 무엇을 어디서 실행하는지 적는다 (2026-12-07 사용자 "Run 이런거 안나오게, 그 위치에 테스트 정보").
 * 정식(대표색)과 시험(회색)은 색과 첫 글자로만 가른다
 */
export function 실행정보띠({ 정식, 정보, 늦춤 = false }: { 정식: boolean; 정보: string[]; 늦춤?: boolean }) {
  const t = use말();
  return (
    <p className={정식 ? 'start-band rec lv-band' : 'trial-band lv-band'}>
      <b>{정식 ? t('정식 실행') : t('시험 실행')}</b> <span>{정보.filter((글) => 글 !== '').join(' · ')}</span>
      {늦춤 ? <span className="r">{t('동작마다 1초씩 천천히 실행')}</span> : null}
    </p>
  );
}
