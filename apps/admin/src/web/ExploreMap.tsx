// 맵 점검 목표의 맵 그림. 칸 상태 · 결함 의심 핀 · 범례 · 결함 의심 위치 목록 (도메인/탐색적테스트 §7 `map` · §8.22)

import { useId, useMemo } from 'react';

import { 맵묶기, 판정이름, 핀자리, type 결과맵, type 결함의심 } from './exploreResultView.js';
import { use말, use언어 } from './i18n.js';

/** 긴 쪽이 이보다 길면 한 칸이 6px 보다 작다. 칸 사이의 선과 빗금이 옆 칸의 색을 가려서 그리지 않는다 */
const 선한도 = 110;

export function 맵그림({ map, 제목, 의심들, on열기 }: { map: 결과맵; 제목: string; 의심들: 결함의심[]; on열기: (id: number) => void }) {
  const t = use말();
  const 언어 = use언어();
  const 무늬 = useId().replace(/\W/g, '');
  // 15초마다 다시 읽어도 칸이 그대로면 다시 묶지 않는다
  const 칸 = useMemo(() => 맵묶기(map), [map.cells, map.size[0], map.size[1]]);
  const [가로, 세로] = map.size;
  const 촘촘 = Math.max(가로, 세로) > 선한도;
  const 못걸은 = 촘촘 ? 'miss dense' : 'miss';
  const 크기 = Math.max(가로, 세로) / 39;
  const 핀들 = 의심들.flatMap((f) => (f.pos === null ? [] : [{ f, pos: f.pos, 자리: 핀자리(map, f.pos) }]));
  const 범례 = [
    ['walk', t('걸어 본 칸'), 칸[1].수],
    ['wall', t('갈 수 없는 칸'), 칸[2].수],
    [못걸은, t('걷지 못한 칸'), 칸[3].수],
    ['none', t('확인하지 않은 칸'), 칸[0].수],
    ['spot', t('결함 의심'), 핀들.length],
  ] as const;
  return (
    <div className="xt-map">
      <div>
        <svg viewBox={`0 0 ${String(가로)} ${String(세로)}`} role="img" aria-label={t('{목표} 결과 맵', { 목표: 제목 })}>
          <defs>
            <pattern id={`${무늬}h`} width="0.5" height="0.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <path className="hatch" d="M0 0v.5" />
            </pattern>
            <pattern id={`${무늬}g`} width="1" height="1" patternUnits="userSpaceOnUse">
              <path className="grid" d="M0 0h1M0 0v1" />
            </pattern>
          </defs>
          <path className="wall" d={칸[2].d} />
          <path className="walk" d={칸[1].d} />
          {촘촘 ? null : <path d={칸[1].d} fill={`url(#${무늬}g)`} />}
          <path className={못걸은} d={칸[3].d} />
          {촘촘 ? null : <path d={칸[3].d} fill={`url(#${무늬}h)`} />}
          {/* 같은 일을 하는 버튼이 옆 목록에 있어 화면 읽기에는 목록만 읽힌다 */}
          {핀들.map(({ f, 자리: [x, y] }, i) => (
            <g key={f.id} className="pin" transform={`translate(${String(x)} ${String(y)}) scale(${String(크기)})`} onClick={() => on열기(f.id)}>
              <circle r="1" />
              <text>{i + 1}</text>
            </g>
          ))}
        </svg>
        <ul className="xt-legend">
          {범례.map(([모양, 글, 수]) =>
            수 === 0 ? null : (
              <li key={모양}>
                <i className={모양} aria-hidden="true" />
                {글} {수.toLocaleString()}
                {모양 !== 못걸은 || 칸.닿지못함 === 0 ? null : <> {t('(세 번 걸어도 닿지 못함 {수})', { 수: 칸.닿지못함.toLocaleString() })}</>}
              </li>
            ),
          )}
        </ul>
      </div>
      {핀들.length === 0 ? null : (
        <div>
          <h4>{t('결함 의심 위치')}</h4>
          <ul className="xt-spots">
            {핀들.map(({ f, pos }, i) => (
              <li key={f.id}>
                <button type="button" onClick={() => on열기(f.id)}>
                  <span className="p" aria-hidden="true">{i + 1}</span>
                  <span>
                    {f.title}
                    <small>
                      {t('가로 {가로} · 세로 {세로}', { 가로: Math.round(pos[0] * 10) / 10, 세로: Math.round(pos[1] * 10) / 10 })} · {판정이름(f.verdict, 언어)}
                    </small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
