// 요구 하나의 출처 목록 — 자료(파일)마다 상자 하나, 그 안에 위치 · 원문 (도메인/작성 §3.6 「사람이 고칠 때」)
// 2026-11-27 사용자 — 이전 버전은 줄마다 「자료: 파일 이름 · 위치: … 원문: …」을 되풀이해 길게 늘어졌다

import { useEffect, useState } from 'react';

import type { PrdBasis } from '@platform/kit';

import { 직접작성, 화면에서 } from '../prd/rules.js';
import { 아이콘 } from './icons.js';
import { use말 } from './i18n.js';

/** 게임 화면 근거 — 창 주소가 `game:` 로 시작하는 화면 근거만 화면마다 상자로 보인다 (도메인/작성 §3.6 「상세 창」 출처 · 2026-11-30 시안 A안) */
export const 게임근거인가 = (b: PrdBasis): b is PrdBasis & { ref: string } => b.from === 화면에서 && (b.ref ?? '').startsWith('game:');

/** 게임 화면 근거가 가리키는 화면 수 — 「출처」 제목 옆 `게임 화면 N곳` */
export const 게임화면수 = (basis: PrdBasis[]): number => new Set(basis.filter(게임근거인가).map((b) => b.ref)).size;

/** 화면 이름이 없는 옛 근거는 창 주소에서 장면과 마지막 이름만 뽑는다 — 중간의 구조 이름(`MainMenu UI Canvas`)은 사람에게 뜻이 없다 */
export function 화면경로(b: PrdBasis & { ref: string }): string[] {
  const 이름 = (b.place ?? '').split('›').map((x) => x.trim()).filter((x) => x !== '');
  if (이름.length > 0) return 이름;
  const 조각 = b.ref.slice('game:'.length).split('/').filter((x) => x !== '');
  // 주소에 장면도 없으면 주소 그대로 둔다 — 머리가 비면 어느 화면인지 알 길이 없다
  if (조각.length === 0) return [b.ref];
  return 조각.length === 1 ? 조각 : [조각[0]!, 조각[조각.length - 1]!];
}

// 배운 줄을 옮긴 근거는 원문 끝에 「(N번 · 빌드 X)」를 붙인다(tpx-author prd-game.md §3 「근거」) — 화면에 보인 글과 갈라 보인다
const 플레이꼬리 = /\s*\((\d+)번 · 빌드 ([^)]+)\)\s*$/;
export function 원문나누기(quote: string): { 글: string; 플레이?: { 횟수: number; 빌드: string } } {
  const m = 플레이꼬리.exec(quote);
  // 꼬리만 있는 원문은 떼면 본문이 비어서 그대로 둔다
  if (m === null || m.index === 0) return { 글: quote };
  return { 글: quote.slice(0, m.index), 플레이: { 횟수: Number(m[1]), 빌드: m[2]!.trim() } };
}

export function 근거목록({ basis }: { basis: PrdBasis[] }) {
  const t = use말();
  // 값은 그대로 두고 표시만 푼다. 자료 이름(문서 파일명 등)은 사람이 적은 그대로 보인다
  const 풀이: Record<string, string> = { [화면에서]: t('실제 화면에서 본 것'), [직접작성]: t('사람이 직접 적은 것') };
  if (basis.length === 0) return <p className="prd-none">{t('출처가 없습니다')}</p>;
  // 상자 차례는 처음 나온 차례 그대로다 — 워드 내보내기도 적은 차례를 따른다. 게임 화면은 창마다, 그 밖은 자료마다 묶는다
  const 상자들 = new Map<string, { 게임: true; 주소: string; 줄들: (PrdBasis & { ref: string })[] } | { 게임: false; 자료: string; 줄들: PrdBasis[] }>();
  for (const b of basis) {
    if (게임근거인가(b)) {
      const 상자 = 상자들.get(`g:${b.ref}`);
      if (상자?.게임 === true) 상자.줄들.push(b);
      else 상자들.set(`g:${b.ref}`, { 게임: true, 주소: b.ref, 줄들: [b] });
    } else {
      const 상자 = 상자들.get(`d:${b.from}`);
      if (상자?.게임 === false) 상자.줄들.push(b);
      else 상자들.set(`d:${b.from}`, { 게임: false, 자료: b.from, 줄들: [b] });
    }
  }
  return (
    <div className="prd-src">
      {[...상자들].map(([열쇠, 상자]) =>
        상자.게임 ? (
          <게임화면상자 key={열쇠} 주소={상자.주소} 줄들={상자.줄들} />
        ) : (
          <자료상자 key={열쇠} 이름={풀이[상자.자료] ?? 상자.자료} 줄들={상자.줄들} />
        ),
      )}
    </div>
  );
}

function 자료상자({ 이름, 줄들 }: { 이름: string; 줄들: PrdBasis[] }) {
  const t = use말();
  return (
    <div className="prd-src-box">
      <div className="prd-src-file">
        <span>{이름}</span>
        <small>{t('{건수}곳', { 건수: 줄들.length })}</small>
      </div>
      <ul>
        {/* 위치가 없는 출처(직접 적은 것 등)는 원문이 줄을 다 쓴다 — 빈 위치 칸이 원문 앞에 남았다 */}
        {줄들.map((b, i) => (
          <li key={i} className={b.ref ? undefined : 'no-ref'}>
            {b.ref ? <span className="prd-id">{b.ref}</span> : null}
            <span>{b.quote}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// 머리에 화면 이름, 몸에 종류 · 원문, 바닥에 창 주소 한 줄 — 코드명이 사람 눈에 먼저 띄지 않게 한다
function 게임화면상자({ 주소, 줄들 }: { 주소: string; 줄들: (PrdBasis & { ref: string })[] }) {
  const t = use말();
  const [복사, set복사] = useState<'ok' | 'fail' | null>(null);
  // 알림은 2초 뒤 지운다 — 상세 창 머리의 주소 복사와 같다(DetailModal.tsx)
  useEffect(() => {
    if (복사 === null) return;
    const 타이머 = setTimeout(() => set복사(null), 2000);
    return () => clearTimeout(타이머);
  }, [복사]);
  // 클립보드는 https 에서만 열린다 — Promise 안에서 불러 실패로 처리한다(DetailModal.tsx 와 같다)
  function 복사하기() {
    void Promise.resolve()
      .then(() => navigator.clipboard.writeText(주소))
      .then(
        () => set복사('ok'),
        () => set복사('fail'),
      );
  }
  const 경로 = 화면경로(줄들.find((b) => b.place !== undefined) ?? 줄들[0]!);
  return (
    <div className="prd-gsrc-box">
      <div className="prd-gsrc-head">
        <아이콘 이름="game" />
        <span className="prd-gsrc-path">
          {경로.map((조각, i) => (
            <span key={i}>
              {i > 0 ? <i aria-hidden="true">›</i> : null}
              {조각}
            </span>
          ))}
        </span>
      </div>
      {줄들.map((b, i) => {
        const { 글, 플레이 } = 원문나누기(b.quote);
        return (
          <div className="prd-gsrc-body" key={i}>
            <span className="prd-gsrc-kind">{플레이 === undefined ? t('화면 문구') : t('플레이 결과')}</span>
            <span className="prd-gsrc-text">{글}</span>
            {플레이 === undefined ? null : (
              <span className="prd-gsrc-meta">
                <span>{t('{횟수}회 확인', { 횟수: 플레이.횟수 })}</span>
                <span>{t('빌드 {빌드}', { 빌드: 플레이.빌드 })}</span>
              </span>
            )}
          </div>
        );
      })}
      <div className="prd-gsrc-foot">
        <code title={주소}>{주소}</code>
        <span className="prd-gsrc-note" role="status">
          {복사 === 'ok' ? t('주소를 복사했습니다§창 주소') : 복사 === 'fail' ? t('주소를 복사하지 못했습니다§창 주소') : null}
        </span>
        <button type="button" className="prd-gsrc-copy" onClick={복사하기}>
          {t('주소 복사§창 주소')}
        </button>
      </div>
    </div>
  );
}
