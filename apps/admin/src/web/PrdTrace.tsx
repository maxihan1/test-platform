// 「PRD 관리」 요구 줄의 테스트 쪽 — 줄 끝 추적표 칸(연결된 케이스 수 고리 · 마지막 결과 · 보류 · 미작성)과 편 줄의 「테스트」 · 「설계 미리보기」 구획
// (도메인/작성 §3.6 「메뉴가 곧 요구사항 추적표다」 · 2026-10-11 시안 A). 셈은 prd/trace.ts 가 한다 — 추적표 엑셀과 같은 함수라 화면과 엑셀 숫자가 갈리지 않는다

import { useMemo } from 'react';

import { 설계하기 } from '../../../../scripts/authoring-design.js';
import type { 줄보류 } from '../prd/heldText.js';
import { 요구판정, type 추적 } from '../prd/trace.js';
import { use기법말 } from './CaseDetail.js';
import { use말 } from './i18n.js';
import type { 성능칸 } from './prdApi.js';

/** 케이스 목록이 그 요구로 걸러 열린다 (도메인/카탈로그 §8.1 검색 조건 8) */
const 케이스주소 = (kind: 'fn' | 'ui', reqId: string) => `#/cases/${kind}/req/${reqId}`;

const 판정형태 = { PASS: 'v-pass', FAIL: 'v-fail', NA: 'v-na' } as const;

// 줄 버튼 밖에 둔다 — 버튼 안에는 고리를 넣을 수 없다
/** 이 요구를 근거로 든 성능 목표 수와 최근 판정 (도메인/성능 §3.9 「추적표」). 목표가 없으면 칸이 비어 있다 */
function 성능줄({ 성능 }: { 성능: 성능칸 | undefined }) {
  const t = use말();
  if (성능 === undefined) return null;
  const 판정 = 성능.verdict;
  const 글 = 판정 === null ? t('Not tested') : 판정 === 'PASS' ? t('Pass') : t('Fail');
  const 형태 = `verdict ${판정형태[판정 ?? 'NA']}`;
  return (
    <span className="prd-perf">
      {t('성능 목표 {수}개', { 수: 성능.targets })}
      {판정 === null || 성능.runId === null ? (
        <span className={형태}>{글}</span>
      ) : (
        <a className={형태} href={`#/perf/runs/${String(성능.runId)}`}>
          {글}
        </a>
      )}
    </span>
  );
}

/** 계정 · 준비 경로 때문에 테스트를 못 쓴 요구의 줄 글 — 추적칸과 목록 줄이 같이 쓴다. 사람이 아직 할 일이 남은 쪽을 먼저 적는다 */
export function 보류글(t: ReturnType<typeof use말>, 보류: 줄보류): string {
  if (보류.미등록.length > 0) return t('보류 — {역할} 계정 미등록', { 역할: 보류.미등록.join(' · ') });
  if (보류.준비 !== undefined && !보류.준비.가이드저장) return t('보류 — 준비 경로 없음');
  if (보류.등록됨.length > 0) return t('보류 — {역할} 계정 등록됨 · 이어 작성 전', { 역할: 보류.등록됨.join(' · ') });
  return t('보류 — 가이드 저장됨 · 이어 작성 전');
}

export function 추적칸({ reqId, 추적, 보류, 성능, 케이스보나 }: { reqId: string; 추적: 추적; 보류: 줄보류 | null; 성능?: 성능칸 | undefined; 케이스보나: boolean }) {
  const t = use말();
  const 전체 = 추적.기능.length + 추적.UI.length;
  if (전체 === 0) {
    return (
      <span className="prd-trace">
        <span className="case-tag prd-uncovered">
          {보류 === null ? t('미작성') : 보류글(t, 보류)}
        </span>
        <성능줄 성능={성능} />
      </span>
    );
  }
  const 셈 = 추적.결과;
  const 판정 = 셈 === null ? null : 요구판정(셈);
  const 종류 = [
    { kind: 'fn' as const, 글: t('기능 {건수}건', { 건수: 추적.기능.length }), 수: 추적.기능.length },
    { kind: 'ui' as const, 글: t('UI {건수}건', { 건수: 추적.UI.length }), 수: 추적.UI.length },
  ].filter((g) => g.수 > 0);
  return (
    <span className="prd-trace">
      {/* 케이스 read 가 없으면 목록이 안 열린다 — 글자만 둔다 */}
      {종류.map((g) =>
        케이스보나 ? (
          <a key={g.kind} href={케이스주소(g.kind, reqId)}>
            {g.글}
          </a>
        ) : (
          <span key={g.kind}>{g.글}</span>
        ),
      )}
      {셈 === null || 판정 === null ? null : 판정 === 'FAIL' && 케이스보나 ? (
        // 실패한 케이스만 거른 목록으로 간다 (점검 8.7). 기능 · UI 양쪽에 실패가 있으면 UI 쪽 고리를 하나 더 단다
        <>
          <a className={`verdict ${판정형태[판정]}`} href={`${케이스주소(추적.실패갈래.기능 > 0 ? 'fn' : 'ui', reqId)}?last=FAIL`}>
            {t('Fail {건수} / {전체}', { 건수: 셈.실패, 전체 })}
          </a>
          {추적.실패갈래.기능 > 0 && 추적.실패갈래.UI > 0 ? (
            <a href={`${케이스주소('ui', reqId)}?last=FAIL`}>{t('UI Fail {건수}건 보기', { 건수: 추적.실패갈래.UI })}</a>
          ) : null}
        </>
      ) : 판정 === 'NA' && 셈.미실행 === 0 ? null : (
        // 못 읽음만으로 Not tested 가 된 요구사항은 아래 못 읽음 꼬리표 하나만 보인다 — "Not tested 0 / N" 이 나오지 않게
        <span className={`verdict ${판정형태[판정]}`}>
          {판정 === 'FAIL'
            ? t('Fail {건수} / {전체}', { 건수: 셈.실패, 전체 })
            : 판정 === 'PASS'
              ? t('Pass')
              : 셈.미실행 === 전체
                ? t('Not tested')
                : t('Not tested {건수} / {전체}', { 건수: 셈.미실행, 전체 })}
        </span>
      )}
      {셈 === null || 셈.못읽음 === 0 ? null : 판정 === null ? (
        <span className="case-tag prd-uncovered">{t('미커버(못 읽음)')}</span>
      ) : (
        <span className="verdict v-na">{t('못 읽음 {건수}', { 건수: 셈.못읽음 })}</span>
      )}
      <성능줄 성능={성능} />
    </span>
  );
}

/** 상세 창 「세부 사항」의 테스트 줄 값 — 종류 · 기법 숫자. 이름(「테스트」)은 줄이 단다. 테스트가 없는 요구는 줄 끝 글자로 끝나 안 그린다 */
export function 테스트구획({ 추적 }: { 추적: 추적 }) {
  const t = use말();
  const 기법말 = use기법말();
  if (추적.기능.length + 추적.UI.length === 0) return null;
  const 종류: [string, number][] = [
    [t('정상'), 추적.종류.정상],
    [t('경계'), 추적.종류.경계],
    [t('예외'), 추적.종류.예외],
    ['UI', 추적.종류.UI],
    // 게임 시나리오 줄은 게임에만 있다 — 다른 애플리케이션에 늘 0 을 그리지 않는다
    ...(추적.종류.미션 > 0 ? [[t('미션'), 추적.종류.미션] as [string, number]] : []),
  ];
  return (
    <>
      <div className="prd-kv">
        {종류.map(([이름, 수]) => (
          <span key={이름}>
            {이름} <b>{수}</b>
          </span>
        ))}
      </div>
      {추적.기법.length === 0 ? null : (
        <div className="prd-kv">
          {추적.기법.map(([기법, 수]) => (
            <span key={기법}>
              {기법말(기법)} <b>{수}</b>
            </span>
          ))}
        </div>
      )}
    </>
  );
}

// 저장하지 않고 작성 에이전트와 같은 판정 함수로 그때 계산한다 — 두 벌이면 미리보기와 실제 작성이 갈린다
export function 설계미리보기({ text }: { text: string }) {
  const t = use말();
  const 기법말 = use기법말();
  const 설계 = useMemo(() => 설계하기(text), [text]);
  if (설계.경계.length === 0 && 설계.예외.length === 0) return <p className="prd-none">{t('요구사항 문장에서 찾은 경계 · 예외가 없습니다')}</p>;
  return (
    <ul className="prd-design">
      {설계.경계.map((b, i) => (
        <li key={`b${i}`}>
          <span className="prd-tech">{기법말('경계값 분석')}</span>
          <span>「{b.근거}」</span>
          {b.값.map((값) => (
            <span className="prd-val" key={값}>
              {값}
            </span>
          ))}
        </li>
      ))}
      {설계.예외.map((e, i) => (
        <li key={`e${i}`}>
          <span className="prd-tech">{기법말(e.기법)}</span>
          <span>「{e.근거}」</span>
        </li>
      ))}
    </ul>
  );
}
