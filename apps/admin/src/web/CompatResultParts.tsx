// 호환성 결과 화면 조각 — 머리 숫자 띠 · 「화면 × 디바이스」 표 · 미점검 화면 · 미커버 화면 (도메인/호환성 §8.17 ④). 판정 화면은 CompatReview.tsx

import { useState } from 'react';

import type { CompatRow, CompatRunDevice, CompatRunResult } from './compatApi.js';
import { 발생글, 미점검들, 한도줄들, 접힘글자, 칸글자, 표줄가르기 } from './compatRunView.js';
import { os글, type 호환성플랫폼 } from './compatView.js';
import { use말 } from './i18n.js';

/**
 * 결과 화면 맨 위 — 판정할 카드가 몇 장 남았는지가 이 화면에서 할 일이다. 점검 화면 · 디바이스 · 미점검 수는 오른쪽에 작게 둔다.
 * 실행 중 창의 완료 단계는 지금처럼 숫자 띠(요약띠)를 쓴다 (2026-12-08 CUX)
 */
export function 판정띠({ data, on미점검 }: { data: CompatRunResult; on미점검: () => void }) {
  const t = use말();
  const 전체 = data.cards.length;
  const 확정 = data.cards.filter((c) => c.verdict === 'CONFIRMED').length;
  const 아님 = data.cards.filter((c) => c.verdict === 'NOT_DEFECT').length;
  const 남은 = 전체 - 확정 - 아님;
  return (
    <section className="compat-panel rv-sum" aria-label={t('요약')}>
      <div className="rv-sum-main">
        <b>{전체 === 0 ? t('결함 의심 화면이 없습니다') : 남은 === 0 ? t('판정을 마쳤습니다') : t('판정할 카드 {수}장', { 수: 남은 })}</b>
        {전체 === 0 ? null : (
          <>
            <div className="cr-bar" aria-hidden="true">
              <i
                style={{
                  width: `${String(Math.round(((전체 - 남은) * 100) / 전체))}%`,
                }}
              />
            </div>
            <span>
              {t('결함 확정 {확정} · 결함 아님 {아님} · 전체 {전체}장', {
                확정,
                아님,
                전체,
              })}
            </span>
          </>
        )}
      </div>
      <dl className="rv-sum-side">
        <div>
          <dt>{t('점검 화면')}</dt>
          <dd className="mono">{data.counts.screens}</dd>
        </div>
        <div>
          <dt>{t('디바이스 · 점검 상태 {수}', { 수: data.counts.states })}</dt>
          <dd className="mono">{data.counts.devices}</dd>
        </div>
        <div>
          <dt>{t('미점검 화면')}</dt>
          <dd>
            {data.counts.unchecked === 0 ? (
              <span className="mono">0</span>
            ) : (
              <button type="button" className="rv-link mono" onClick={on미점검}>
                {data.counts.unchecked}
              </button>
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function 요약띠({ counts }: { counts: CompatRunResult['counts'] }) {
  const t = use말();
  const 칸 = (수: number, 글: string, 강조?: string) => (
    <div className={강조 === undefined ? 'cr-sum' : `cr-sum ${강조}`}>
      <b className="mono">{수}</b>
      <span>{글}</span>
    </div>
  );
  return (
    <section className="compat-panel cr-sums" aria-label={t('요약')}>
      {칸(counts.screens, t('점검 화면'))}
      {칸(counts.devices, t('디바이스 · 점검 상태 {수}', { 수: counts.states }))}
      {칸(counts.confirmed, t('결함 확정'), counts.confirmed > 0 ? 'bad' : undefined)}
      {칸(counts.pending, t('미판정'))}
      {칸(counts.notDefect, t('결함 아님'))}
      {칸(counts.unchecked, t('미점검 화면'))}
    </section>
  );
}

/** 열 머리 — 기종명, 아래에 폴더블 상태나 OS 버전(`A14` · `Windows 10.0.26100`) */
function 열머리({ d, 플랫폼 }: { d: CompatRunDevice; 플랫폼: 호환성플랫폼 }) {
  const t = use말();
  const 아래 = 접힘글자(d, t) ?? (d.os === null ? '' : os글(플랫폼, d.os, true));
  return (
    <th scope="col" title={d.model}>
      <div>{d.name}</div>
      <div className="mono compat-faint">{아래}</div>
    </th>
  );
}

/** 의심 · 미점검이 있는 화면만. 칸을 누르면 그 카드(미점검이면 미점검 구획)로 내려간다.
 * 의심이 있는 줄이 먼저 서고 미점검만 있는 줄은 [미점검만 있는 화면 N개 보기]로 편다 (2026-12-08 CUX) */
export function 화면표({ data, 칸누름 }: { data: CompatRunResult; 칸누름: (key: string, seq: number, 미점검: boolean) => void }) {
  const t = use말();
  const [다보기, set다보기] = useState(false);
  const { 의심, 미점검만 } = 표줄가르기(data.rows);
  // 의심 줄이 없으면 접을 이유가 없다 — 미점검 줄만으로 표를 채운다
  const 보일줄 = 다보기 || 의심.length === 0 ? [...의심, ...미점검만] : 의심;
  const 줄 = (r: CompatRow) => (
    <tr key={r.key}>
      <th scope="row" className="l" title={r.key}>
        {r.name}
      </th>
      {data.devices.map((d) => {
        const c = r.cells.find((x) => x.seq === d.seq);
        // 그 상태가 지나지 않았거나 아직 돌거나 점검 중인 칸은 비운다
        if (c === undefined) return <td key={d.seq} />;
        const 글 = t(칸글자[c.value]);
        return (
          <td key={d.seq}>
            {c.value === 'OK' ? (
              <span className="cr-c ok">{글}</span>
            ) : (
              <button type="button" className={`cr-c ${c.value.toLowerCase()}`} title={c.reason} onClick={() => 칸누름(r.key, d.seq, c.value === 'UNCHECKED')}>
                {글}
              </button>
            )}
          </td>
        );
      })}
      <td className="l mono">{발생글(r, data.devices.length, t)}</td>
    </tr>
  );
  return (
    <section className="compat-panel" aria-labelledby="cr-mx">
      <div className="cr-head">
        <h2 id="cr-mx">{t('화면 × 디바이스')}</h2>
        <span className="compat-faint">
          {t('결함 의심 · 미점검이 있는 화면만 · 이상 없는 화면 {수}개 숨김', {
            수: data.hiddenOk,
          })}
        </span>
      </div>
      {data.rows.length === 0 ? (
        <p className="compat-faint">{t('결함 의심이나 미점검이 있는 화면이 없습니다')}</p>
      ) : (
        // 휴대폰에서는 첫 열(화면)을 고정하고 가로로 민다 (§8.17 「휴대폰」)
        <div className="cr-mx-wrap">
          <table className="cr-mx">
            <thead>
              <tr>
                <th scope="col" className="l">
                  {t('화면')}
                </th>
                {data.devices.map((d) => (
                  <열머리 key={d.seq} d={d} 플랫폼={data.run.platform} />
                ))}
                <th scope="col" className="l">
                  {t('발생')}
                </th>
              </tr>
            </thead>
            <tbody>{보일줄.map(줄)}</tbody>
          </table>
        </div>
      )}
      {의심.length === 0 || 미점검만.length === 0 ? null : (
        <button type="button" className="btn small ghost cr-more" aria-expanded={다보기} onClick={() => set다보기((x) => !x)}>
          {다보기 ? t('미점검만 있는 화면 접기') : t('미점검만 있는 화면 {수}개 보기', { 수: 미점검만.length })}
        </button>
      )}
    </section>
  );
}

/** 미점검 줄을 (이유 · 디바이스) 가 같은 것끼리 모은다. 처음 나온 차례를 지킨다 */
/**
 * 같은 이유 · 같은 디바이스로 못 본 화면이 셋 이상이면 한 줄로 모은다 — 실행 21265 는 18줄이 모두 같은 이유였다 (2026-12-08 CUX).
 * 모으지 않은 이유는 지금처럼 화면마다 한 줄에 그 화면의 이유를 다 적는다. 한 화면이 여러 줄로 갈라지지 않게 한다
 */
function 모으기(줄들: ReturnType<typeof 미점검들>) {
  const 열쇠 = (x: { 까닭: string; 디바이스: string[] }) => `${x.까닭}|${x.디바이스.join(',')}`;
  const m = new Map<string, { 열쇠: string; 까닭: string; 디바이스: string[]; 화면들: string[] }>();
  for (const 줄 of 줄들)
    for (const x of 줄.까닭들) {
      const 앞 = m.get(열쇠(x)) ?? { 열쇠: 열쇠(x), 까닭: x.까닭, 디바이스: x.디바이스, 화면들: [] };
      앞.화면들.push(줄.name);
      m.set(열쇠(x), 앞);
    }
  const 모음 = [...m.values()].filter((x) => x.화면들.length >= 3);
  const 모은 = new Set(모음.map((x) => x.열쇠));
  const 남은 = 줄들.map((줄) => ({ ...줄, 까닭들: 줄.까닭들.filter((x) => !모은.has(열쇠(x))) })).filter((줄) => 줄.까닭들.length > 0);
  return { 모음, 남은 };
}

export function 미점검구획({ data, 세트주소 }: { data: CompatRunResult; 세트주소: string }) {
  const t = use말();
  const 줄들 = 미점검들(data.rows, data.devices, t);
  const 묶음 = 모으기(줄들);
  return (
    <section className="compat-panel" id="cr-unchecked" aria-labelledby="cr-un">
      <div className="cr-head">
        <h2 id="cr-un">
          {t('미점검 화면')} <span className="mono">{줄들.length}</span>
        </h2>
        <span className="compat-faint">{t('점검하지 못한 화면은 UI 결함 여부를 알 수 없습니다')}</span>
      </div>
      {한도줄들(data.devices, t).map((줄) => (
        <div key={줄.열쇠} className="cr-line">
          <b>{줄.디바이스}</b>
          <span>{줄.글}</span>
        </div>
      ))}
      {묶음.모음.map((x) => (
        <div key={x.열쇠} className="cr-line">
          <b>{t('화면 {수}개', { 수: x.화면들.length })}</b>
          <span>
            <span className="cr-why">
              {t('{수}대 미점검', { 수: x.디바이스.length })} — {x.까닭} <span className="compat-faint">({x.디바이스.join(' · ')})</span>
            </span>
            <span className="compat-faint cr-names">{x.화면들.join(' · ')}</span>
          </span>
        </div>
      ))}
      {묶음.남은.map((줄) => (
        <div key={줄.key} className="cr-line">
          <b>{줄.name}</b>
          <span>
            {줄.까닭들.map((x) => (
              <span key={x.까닭} className="cr-why">
                {t('{수}대 미점검', { 수: x.디바이스.length })} — {x.까닭} <span className="compat-faint">({x.디바이스.join(' · ')})</span>
              </span>
            ))}
          </span>
        </div>
      ))}
      <div className="cr-line">
        <b>{t('참고 · 미커버 화면 {수}', { 수: data.uncovered.length })}</b>
        <span>
          {data.uncovered.length === 0
            ? t('모든 화면을 지나는 케이스가 있었습니다')
            : `${data.uncovered.map((u) => u.name).join(' · ')} — ${t('이 화면을 지나는 케이스가 없어 실행 대상에서 빠졌습니다')}`}
        </span>
        <a href={세트주소}>{t('세트 보기')}</a>
      </div>
    </section>
  );
}
