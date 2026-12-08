// fun QA 시뮬 화면의 "시뮬 예측 vs 실제 플레이" 구획. 1P 로 클리어한 맵마다 최선 작전을 실제로 한 번 플레이한 결과를 시뮬 값 옆에 보인다 (도메인/게임-플레이 "fun QA 작성" "실제 플레이")

import type { 펀QA리포트 } from '../authoring/funQa.js';
import type { 시뮬상세, 시뮬실제, 시뮬칸 } from '../authoring/funQaSim.js';
import { 선색 } from '../reporting/difficultyCurve.js';

import { use말 } from './i18n.js';

const 예측색 = 선색[0] ?? 'currentColor';
const 실제색 = 'var(--chart-2)';

function 두선({ 칸, 실제, baseHp }: { 칸: 시뮬칸; 실제: 시뮬실제; baseHp: number }) {
  const t = use말();
  const [W, H, L, R, T, B] = [400, 170, 36, 12, 12, 28];
  const n = Math.max(1, 칸.waves);
  const x = (i: number): number => L + (n > 1 ? (i / (n - 1)) * (W - L - R) : 0);
  const y = (v: number): number => T + (1 - Math.max(0, Math.min(baseHp, v)) / baseHp) * (H - T - B);
  const 선 = (hp: number[], 색: string, 점선: boolean, 이름: string) => (
    <g>
      <path d={hp.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')} fill="none" stroke={색} strokeWidth="2" strokeDasharray={점선 ? '5 4' : undefined} />
      {hp.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r={v <= 0 ? 5 : 3.5} fill={v <= 0 ? 'var(--panel)' : 색} stroke={색} strokeWidth="2">
          <title>{t('{이름} · {웨이브}웨이브 · 거점 HP {체력}', { 이름, 웨이브: i + 1, 체력: v })}</title>
        </circle>
      ))}
    </g>
  );
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={t('웨이브별 거점 HP, 시뮬 예측과 실제 플레이')} fill="currentColor" className="fqs-svg">
      {[0, baseHp / 2, baseHp].map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity="0.12" />
          <text x={L - 6} y={y(v) + 4} fontSize="11" textAnchor="end">{Math.round(v)}</text>
        </g>
      ))}
      {Array.from({ length: n }, (_, i) => (
        <text key={i} x={x(i)} y={H - 10} fontSize="11" textAnchor="middle">{i + 1}</text>
      ))}
      {선(칸.hp, 예측색, false, t('시뮬 예측'))}
      {선(실제.hp, 실제색, true, t('실제 플레이'))}
    </svg>
  );
}

function 한맵({ 이름, 칸, 실제, baseHp }: { 이름: string; 칸: 시뮬칸; 실제: 시뮬실제; baseHp: number }) {
  const t = use말();
  const 캐릭터 = 칸.actions[0]?.name ?? '';
  const 시간 = 실제.sec < 60 ? t('{초}초', { 초: Math.round(실제.sec) }) : t('{분}분 {초}초', { 분: Math.floor(실제.sec / 60), 초: Math.round(실제.sec % 60) });
  const 예측 = t('클리어 · {넘김}/{웨이브} 웨이브 · 마지막 거점 HP {체력}', { 넘김: 칸.reached, 웨이브: 칸.waves, 체력: 칸.hp.at(-1) ?? 0 });
  const 결과 =
    실제.result === 'none'
      ? t('플레이하지 못했습니다')
      : 실제.result === 'clear'
        ? t('클리어 · {넘김}/{웨이브} 웨이브 · 마지막 거점 HP {체력} · {시간}', { 넘김: 실제.reached, 웨이브: 칸.waves, 체력: 실제.hp.at(-1) ?? 0, 시간 })
        : t('{넘김}/{웨이브} 웨이브까지 버팀 · {시간}', { 넘김: 실제.reached, 웨이브: 칸.waves, 시간 });
  // 이 구획의 칸은 시뮬이 클리어한 칸이다. 실제도 클리어했으면 예측과 같다
  const 같음 = 실제.result === 'clear';
  return (
    <div className="fqs-vs">
      <h4>
        {`${이름} · ${캐릭터}`}
        {실제.result === 'none' ? null : <span className={같음 ? 'fqs-badge ok' : 'fqs-badge bad'}>{같음 ? t('예측과 같음') : t('예측과 다름')}</span>}
      </h4>
      <dl className="fqs-vs-list">
        <dt>
          <i style={{ background: 예측색 }} />
          {t('시뮬 예측')}
        </dt>
        <dd>{예측}</dd>
        <dt>
          <i style={{ background: 실제색 }} />
          {t('실제 플레이')}
        </dt>
        <dd>{결과}</dd>
        {실제.why === null ? null : (
          <>
            <dt>{t('이유')}</dt>
            <dd>{실제.why}</dd>
          </>
        )}
      </dl>
      {실제.result === 'none' ? null : <두선 칸={칸} 실제={실제} baseHp={baseHp} />}
    </div>
  );
}

export function 예측과실제({ 리포트, sim }: { 리포트: 펀QA리포트; sim: 시뮬상세 }) {
  const t = use말();
  const 이름 = t('시뮬 예측 vs 실제 플레이 (Sim vs Actual)');
  const 줄 = sim.cells.flatMap((c) => (c.actual === undefined ? [] : [{ 칸: c, 실제: c.actual, 맵: sim.maps.find((m) => c.stage.startsWith(`${m.key}@`)) }]));
  return (
    <section className="fqs-card" aria-label={이름}>
      <h3>{이름}</h3>
      <p className="fqs-sub">{t('혼자(1P) 클리어한 맵마다 시뮬이 찾은 최선 작전을 Windows PC 에서 한 번 플레이했습니다. 실선은 시뮬 예측, 점선은 실제 플레이의 웨이브별 거점 HP 입니다')}</p>
      {줄.length === 0 ? (
        <p className="fqs-note">{t('실제로 플레이한 맵이 없습니다. 혼자(1P) 클리어한 맵만 실제로 플레이합니다')}</p>
      ) : (
        <div className="fqs-two">
          {줄.map((r) => (
            <한맵 key={r.칸.stage} 이름={리포트.stages.find((s) => s.key === r.칸.stage)?.name.replace(/\s*\d+P$/, '') ?? r.칸.stage} 칸={r.칸} 실제={r.실제} baseHp={r.맵?.baseHp ?? 1} />
          ))}
        </div>
      )}
    </section>
  );
}
