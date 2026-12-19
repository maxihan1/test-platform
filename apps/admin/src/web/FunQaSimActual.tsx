// fun QA 리포트의 [실제 플레이] 탭. 칸(맵 × 인원)마다 최선 작전을 실제로 한 번 플레이한 결과를 시뮬 값 옆에 보이고, 미플레이 칸은 여기서 플레이를 시작한다 (도메인/게임-플레이 "fun QA 작성" "화면")

import { useState } from 'react';

import type { 펀QA리포트 } from '../authoring/funQa.js';
import { type 시뮬상세, type 시뮬실제, type 시뮬칸, 설치물없음 } from '../authoring/funQaSim.js';
import { 선색 } from '../reporting/difficultyCurve.js';

import { 요청오류말 } from './authoringNewText.js';
import { 확인창 } from './ConfirmBox.js';
import { 측정걸기 } from './FunQaRun.js';
import { 칸영상 } from './FunQaVideo.js';
import { use말, use언어 } from './i18n.js';
import { 기다림글자 } from './ui.js';

const 예측색 = 선색[0] ?? 'currentColor';
const 실제색 = 'var(--chart-2)';

// 설치물이 없는 게임(보스전처럼 캐릭터가 쓰러지면 지는 게임)은 지킬 거점이 없어 팀 HP 로 부른다(2026-12-20 사용자 · WORDS fun QA 표)
const HP말 = {
  거점: {
    점: '{이름} · {웨이브}웨이브 · 거점 HP {체력}',
    그림: '웨이브별 거점 HP, 시뮬 예측과 실제 플레이',
    예측: '클리어 · {넘김}/{웨이브} 웨이브 · 마지막 거점 HP {체력}',
    실제: '클리어 · {넘김}/{웨이브} 웨이브 · 마지막 거점 HP {체력} · {시간}',
    설명: '칸(맵 × 인원)마다 최선 작전을 Windows PC 에서 한 번 플레이합니다. 시뮬레이션이 클리어하지 못한 칸은 실패할 때까지 플레이해 버틴 웨이브를 비교합니다. 2P 이상은 가상 패드로 캐릭터마다 조작합니다. 실선은 시뮬 예측, 점선은 실제 플레이의 웨이브별 거점 HP 입니다',
  },
  팀: {
    점: '{이름} · {웨이브}웨이브 · 팀 HP {체력}',
    그림: '웨이브별 팀 HP, 시뮬 예측과 실제 플레이',
    예측: '클리어 · {넘김}/{웨이브} 웨이브 · 마지막 팀 HP {체력}',
    실제: '클리어 · {넘김}/{웨이브} 웨이브 · 마지막 팀 HP {체력} · {시간}',
    설명: '칸(맵 × 인원)마다 최선 작전을 Windows PC 에서 한 번 플레이합니다. 시뮬레이션이 클리어하지 못한 칸은 실패할 때까지 플레이해 버틴 웨이브를 비교합니다. 2P 이상은 가상 패드로 캐릭터마다 조작합니다. 실선은 시뮬 예측, 점선은 실제 플레이의 웨이브별 팀 HP 입니다',
  },
};
type HP글 = typeof HP말.거점;

function 두선({ 칸, 실제, baseHp, 말 }: { 칸: 시뮬칸; 실제: 시뮬실제; baseHp: number; 말: HP글 }) {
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
          <title>{t(말.점, { 이름, 웨이브: i + 1, 체력: v })}</title>
        </circle>
      ))}
    </g>
  );
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={t(말.그림)} fill="currentColor" className="fqs-svg">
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

/** 시뮬 최선이 클리어했나 — 진 작전은 넘긴 웨이브만 reached 에 든다 */
const 시뮬클리어 = (칸: 시뮬칸): boolean => 칸.reached >= 칸.waves;

function 예측글(칸: 시뮬칸, t: ReturnType<typeof use말>, 말: HP글): string {
  return 시뮬클리어(칸)
    ? t(말.예측, { 넘김: 칸.reached, 웨이브: 칸.waves, 체력: 칸.hp.at(-1) ?? 0 })
    : t('클리어하지 못함 · {넘김}/{웨이브} 웨이브까지 버팀', { 넘김: 칸.reached, 웨이브: 칸.waves });
}

function 한맵({ 이름, 칸, 실제, baseHp, 말 }: { 이름: string; 칸: 시뮬칸; 실제: 시뮬실제; baseHp: number; 말: HP글 }) {
  const t = use말();
  const 캐릭터 = 칸.actions.map((a) => a.name).join(' + ');
  const 초 = Math.round(실제.sec);
  const 시간 = 초 < 60 ? t('{초}초', { 초 }) : t('{분}분 {초}초', { 분: Math.floor(초 / 60), 초: 초 % 60 });
  const 예측 = 예측글(칸, t, 말);
  const 결과 =
    실제.result === 'none'
      ? t('플레이하지 못했습니다')
      : 실제.result === 'clear'
        ? t(말.실제, { 넘김: 실제.reached, 웨이브: 칸.waves, 체력: 실제.hp.at(-1) ?? 0, 시간 })
        : t('{넘김}/{웨이브} 웨이브까지 버티고 실패했습니다 · {시간}', { 넘김: 실제.reached, 웨이브: 칸.waves, 시간 });
  // 시뮬이 클리어한 칸은 실제도 클리어하면, 클리어하지 못한 칸은 같은 웨이브까지 버티고 실패하면 예측과 같다(LEFT-F1-75)
  const 같음 = 시뮬클리어(칸) ? 실제.result === 'clear' : 실제.result === 'fail' && 실제.reached === 칸.reached;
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
      {실제.result === 'none' ? null : <두선 칸={칸} 실제={실제} baseHp={baseHp} 말={말} />}
    </div>
  );
}

/** 맵 키 — stages key `<맵>@<n>P` 의 앞. 실제 플레이만 하는 측정의 maps 가 이 키다 */
const 맵키 = (stage: string): string => stage.replace(/@\d+P$/, '');
const 인원읽기 = (stage: string): number => Number(/@(\d+)P$/.exec(stage)?.[1] ?? 0);

/**
 * [실제 플레이] 탭 — 위에 인원 버튼(1P~4P), 아래는 그 인원의 칸마다 카드 하나(시뮬이 클리어한 칸 먼저). 플레이했으면 시뮬 예측과 나란히, 아직이면 시뮬 예측과 [실제 플레이] 버튼.
 * 버튼은 그 리포트의 최선 작전으로 그 칸만 플레이하는 측정을 건다(작전이 저장된 칸만 · plans 는 칸 키). 미플레이는 actual 이 없거나 none 인 칸이다 (2026-12-09 · 2026-12-13 사용자).
 * 시뮬이 클리어하지 못한 칸도 작전을 저장해 플레이한다(2026-12-14 LEFT-F1-75). 그 전 리포트는 그 칸 작전이 없어 카드 대신 아래 안내 한 줄로 센다
 */
export function 실제플레이탭({ service, 번호, 리포트, sim, plans }: { service: string; 번호: number; 리포트: 펀QA리포트; sim: 시뮬상세; plans: readonly string[] }) {
  const t = use말();
  const 언어 = use언어();
  const [묻는맵, set묻는맵] = useState<string[] | null>(null);
  const [보내는중, set보내는중] = useState(false);
  const [오류, set오류] = useState<string | null>(null);
  const [영상, set영상] = useState<{ 키: string; 이름: string; 시작초: number; 끝초: number } | null>(null);
  const 칸찾기 = (key: string) => sim.cells.find((c) => c.stage === key);
  const 말 = 설치물없음(sim) ? HP말.팀 : HP말.거점;
  // 몬테카를로 칸은 cleared 가 1000회 중 이긴 수라 최선 작전이 이겨 실제로 플레이했거나 작전을 저장한 칸도 0 일 수 있다. 그런 칸도 카드로 남긴다(결정 48)
  const 카드 = (s: (typeof 리포트.stages)[number]): boolean => s.cleared > 0 || 칸찾기(s.key)?.actual !== undefined || plans.includes(s.key);
  const 클리어먼저 = (s: (typeof 리포트.stages)[number]): number => { const c = 칸찾기(s.key); return c === undefined || 시뮬클리어(c) ? 0 : 1; };
  const 인원들 = [...new Set(리포트.stages.map((s) => 인원읽기(s.key)).filter((n) => n > 0))].sort((a, b) => a - b);
  const [고른인원, set고른인원] = useState<number>(() => 인원들.find((n) => 리포트.stages.some((s) => 인원읽기(s.key) === n && 카드(s))) ?? 인원들[0] ?? 1);
  const 이인원 = 리포트.stages.filter((s) => 인원읽기(s.key) === 고른인원);
  const 대상 = 이인원.filter(카드).sort((a, b) => 클리어먼저(a) - 클리어먼저(b));
  const 작전없음 = 이인원.length - 대상.length;
  const 미플레이 = 대상.filter((s) => { const a = 칸찾기(s.key)?.actual; return a === undefined || a.result === 'none'; }).filter((s) => plans.includes(s.key)).map((s) => 맵키(s.key));
  const 이름 = t('시뮬 예측 vs 실제 플레이 (Sim vs Actual)');
  const 맵이름 = (m: string): string => 대상.find((s) => 맵키(s.key) === m)?.name.replace(/\s*\d+P$/, '') ?? m;
  const 건다 = async (맵들: string[]) => {
    set보내는중(true);
    set오류(null);
    try {
      await 측정걸기(service, { funQa: true, replayOf: 번호, maps: 맵들, players: [고른인원] });
      window.location.hash = '#/funqa/run';
    } catch (err) {
      set오류(요청오류말(err, false, false, t, 언어));
      set보내는중(false);
    }
  };
  const 버튼 = (키: string, 글: string, 모양: string) => (
    <button type="button" className={모양} disabled={보내는중 || !plans.includes(키)} onClick={() => set묻는맵([맵키(키)])}>
      {글}
    </button>
  );
  return (
    <section className="fqs-card" aria-label={이름}>
      <div className="fqs-play-head">
        <div>
          <h3>{이름}</h3>
          <p className="fqs-sub">{t(말.설명)}</p>
        </div>
        {미플레이.length === 0 ? null : (
          <div className="fqs-play-act">
            <button type="button" className="btn" disabled={보내는중} onClick={() => set묻는맵(미플레이)}>
              <기다림글자 중={보내는중} 평소={t('{인원}P 미플레이 맵 {수}곳 실제 플레이', { 인원: 고른인원, 수: 미플레이.length })} 기다림={t('측정을 시작하는 중')} />
            </button>
            <small className="wiz-new-hint">{t('Windows PC 를 할당해 빌드를 설치하고 최선 작전대로 게임을 플레이합니다 · 한 번에 최대 {분}분', { 분: Math.min(240, Math.max(60, 15 * 미플레이.length)) })}</small>
          </div>
        )}
      </div>
      {인원들.length < 2 ? null : (
        <div className="fqs-players" role="group" aria-label={t('인원')}>
          {인원들.map((n) => (
            <button key={n} type="button" className={n === 고른인원 ? 'btn' : 'btn ghost'} aria-pressed={n === 고른인원} onClick={() => set고른인원(n)}>
              {`${n}P`}
            </button>
          ))}
        </div>
      )}
      {오류 === null ? null : <p className="fq-caveat" role="alert">{오류}</p>}
      {대상.length > 0 && !대상.some((s) => plans.includes(s.key)) ? <p className="fqs-note">{t('저장된 최선 작전이 없어 여기서 실제 플레이를 시작할 수 없습니다. 실제 플레이는 Windows PC 게임에서 최선 작전을 저장한 측정만 할 수 있습니다')}</p> : null}
      {대상.length === 0 ? <p className="fqs-note">{t('{인원}P 로 실제로 플레이할 맵이 없습니다', { 인원: 고른인원 })}</p> : null}
      <div className="fqs-two">
        {대상.map((s) => {
          const 칸 = 칸찾기(s.key);
          if (칸 === undefined) return null;
          const 맵 = sim.maps.find((m) => s.key.startsWith(`${m.key}@`));
          const 이름 = s.name.replace(/\s*\d+P$/, '');
          const 실제 = 칸.actual;
          const 녹화 = 실제?.video;
          return 실제 === undefined ? (
            <div className="fqs-vs" key={s.key}>
              <h4>
                {`${이름} · ${칸.actions.map((a) => a.name).join(' + ')}`}
                <span className="fqs-badge bad">{t('미플레이')}</span>
              </h4>
              <dl className="fqs-vs-list">
                <dt>
                  <i style={{ background: 예측색 }} />
                  {t('시뮬 예측')}
                </dt>
                <dd>{예측글(칸, t, 말)}</dd>
              </dl>
              <div>
                {버튼(s.key, t('실제 플레이'), 'btn')}
                <small className="wiz-new-hint"> {t('최선 작전으로 이 맵만 플레이합니다 · 최대 60분')}</small>
              </div>
            </div>
          ) : (
            <div key={s.key} className="fqs-vs-wrap">
              <한맵 이름={이름} 칸={칸} 실제={실제} baseHp={맵?.baseHp ?? 1} 말={말} />
              <div className="fqs-vs-btns">
                {녹화 === undefined ? null : (
                  <button type="button" className="btn" onClick={() => set영상({ 키: s.key, 이름: s.name, 시작초: 녹화.from, 끝초: 녹화.to })}>
                    {t('영상 보기')}
                  </button>
                )}
                {실제.result === 'none' ? 버튼(s.key, t('실제 플레이'), 'btn') : 버튼(s.key, t('다시 플레이'), 'btn ghost')}
              </div>
            </div>
          );
        })}
      </div>
      {작전없음 === 0 ? null : <p className="fqs-note">{t('{인원}P 맵 {수}곳은 저장된 최선 작전이 없어 실제 플레이 대상이 아닙니다', { 인원: 고른인원, 수: 작전없음 })}</p>}
      {영상 === null ? null : <칸영상 service={service} 번호={번호} {...영상} onClose={() => set영상(null)} />}
      {묻는맵 === null ? null : (
        <확인창
          제목={t('실제 플레이를 시작할까요?')}
          확인={t('실제 플레이')}
          onClose={() => set묻는맵(null)}
          on확인={() => {
            const 맵들 = 묻는맵;
            set묻는맵(null);
            void 건다(맵들);
          }}
        >
          <p>{t('{맵} · {인원}P · 이 리포트의 최선 작전으로 Windows PC 에서 플레이합니다. 결과는 이 리포트에 덧붙습니다', { 맵: 묻는맵.map(맵이름).join(' · '), 인원: 고른인원 })}</p>
        </확인창>
      )}
    </section>
  );
}
