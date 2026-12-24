// 호환성 결과의 판정 화면 — 왼쪽은 의심 카드 목록, 오른쪽은 고른 카드 하나를 크게 보이고 판정하면 다음 미판정 카드로 넘어간다 (도메인/호환성 §8.17 ④ · 2026-12-08 CUX)

import { useEffect, useState } from 'react';

import type { CompatCard, CompatRunDevice } from './compatApi.js';
import { CompatShot } from './CompatShot.js';
import { 확인창 } from './ConfirmBox.js';
import { type 카드묶음, 의심글자, 짝시각글, 찍은때 } from './compatRunView.js';
import { os글, type 호환성플랫폼 } from './compatView.js';
import { use말, use언어 } from './i18n.js';
import { 글쇠 } from './shortcutKey.js';
import { when } from './ui.js';

type 판정 = CompatCard['verdict'];

/** 카드 하나의 키 — 한 칸(화면 × 상태)에 같은 화면이 여러 번 찍히면 카드가 여럿이라 그림 번호까지 붙인다 */
export const 카드키 = (c: Pick<CompatCard, 'key' | 'seq' | 'screenId'>) => `${c.key}#${String(c.seq)}#${String(c.screenId)}`;

const 판정글: Record<'CONFIRMED' | 'NOT_DEFECT', string> = {
  CONFIRMED: '결함 확정',
  NOT_DEFECT: '결함 아님',
};

/** 입력 칸에서 친 글자는 단축키로 받지 않는다 */
const 입력중 = (e: KeyboardEvent) => e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);

/**
 * @param 고른 고른 카드 키 — 없거나 목록에 없으면 첫 카드다. 표 칸을 누르면 부모가 바꾼다
 * @param 쓰나 실행 write — 판정 단추 · 단축키가 선다
 */
export function CompatReview({
  runId,
  플랫폼,
  묶음들,
  devices,
  고른,
  on고름,
  쓰나,
  누르는중,
  on판정,
}: {
  runId: number;
  플랫폼: 호환성플랫폼;
  묶음들: 카드묶음[];
  devices: readonly CompatRunDevice[];
  고른: string | null;
  on고름: (키: string) => void;
  쓰나: boolean;
  누르는중: string | null;
  /** 저장되면 true — 그때만 다음 카드로 넘어간다 */
  on판정: (c: CompatCard, v: 판정) => Promise<boolean>;
}) {
  const t = use말();
  const 언어 = use언어();
  const [물음, set물음] = useState<{
    c: CompatCard;
    v: 판정;
    이름: string;
  } | null>(null);
  const [짝보기, set짝보기] = useState(false);
  const 상태 = new Map(devices.map((d) => [d.seq, d]));
  const 줄 = 묶음들.flatMap((m) => m.cards.map((c) => ({ c, 이름: m.name })));
  const 자리 = Math.max(
    0,
    줄.findIndex((x) => 카드키(x.c) === 고른),
  );
  const 지금 = 줄[자리];

  const 가기 = (n: number) => {
    const x = 줄[n];
    if (x === undefined) return;
    on고름(카드키(x.c));
    set짝보기(false);
  };
  const 칸 = (x: Pick<CompatCard, 'key' | 'seq'>) => `${x.key}#${String(x.seq)}`;
  // 이미 누른 판정을 다시 누르면 미판정으로 되돌린다 (§3.13 "판정은 칸마다 하나다"). 그 칸을 판정하는 중이면 단추처럼 단축키도 막는다
  const 묻기 = (v: NonNullable<판정>) => {
    if (지금 !== undefined && 누르는중 !== 칸(지금.c))
      set물음({
        c: 지금.c,
        v: 지금.c.verdict === v ? null : v,
        이름: 지금.이름,
      });
  };

  // ← → 로 넘기고 C · N 으로 판정한다. 확인 창이 떠 있으면 창이 키를 받는다
  useEffect(() => {
    const 키 = (e: KeyboardEvent) => {
      // 다른 창(실행 중 창 등)이 위에 떠 있으면 뒤 화면을 움직이지 않는다
      if (물음 !== null || 입력중(e) || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('[aria-modal="true"]') !== null) return;
      if (e.key === 'ArrowRight') 가기(자리 + 1);
      else if (e.key === 'ArrowLeft') 가기(자리 - 1);
      else if (쓰나 && 글쇠(e) === 'C') 묻기('CONFIRMED');
      else if (쓰나 && 글쇠(e) === 'N') 묻기('NOT_DEFECT');
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', 키);
    return () => window.removeEventListener('keydown', 키);
  });

  if (지금 === undefined) return <p className="compat-faint cr-none">{t('보일 카드가 없습니다')}</p>;
  const c = 지금.c;
  const d = 상태.get(c.seq);
  // 기종명이 모델과 같으면(PC 이름) 한 번만 적는다
  const 디바이스 = [d?.model, d?.name === d?.model ? null : d?.name, d?.os == null ? null : os글(플랫폼, d.os)].filter(Boolean).join(' · ');
  const 짝 = c.second ?? null;
  const 그림 = (둘째: boolean) => (
    <CompatShot
      key={`${카드키(c)}-${둘째 ? 'b' : 'a'}`}
      runId={runId}
      screenId={c.screenId}
      issues={둘째 ? [] : c.issues}
      이름={[d?.model, 지금.이름, 둘째 && 짝 !== null ? 짝시각글(짝.ms, t) : null].filter(Boolean).join(' · ')}
      둘째={둘째}
      위글={짝 === null || 플랫폼 === 'windows' ? undefined : 둘째 ? 짝시각글(짝.ms, t) : t('기준 그림')}
    />
  );

  return (
    <div className="rv" id="cr-review">
      <nav className="rv-list" aria-label={t('결함 의심 카드')}>
        {묶음들.map((m) => (
          <div key={m.key} className="rv-group">
            <h3 title={m.key}>
              {m.name} <span className="mono">{m.cards.length}</span>
            </h3>
            <ul>
              {m.cards.map((x) => {
                const 키 = 카드키(x);
                // 디바이스가 1대면 줄마다 같은 이름이라 뺀다
                const 기기 = 상태.get(x.seq);
                return (
                  <li key={키}>
                    <button type="button" aria-current={키 === 카드키(c) ? 'true' : undefined} onClick={() => 가기(줄.findIndex((y) => 카드키(y.c) === 키))}>
                      <span className={`rv-dot ${x.verdict === null ? '' : x.verdict.toLowerCase()}`} aria-hidden="true" />
                      <span className="rv-item">
                        <b>{t(의심글자[x.issues[0]?.kind ?? ''] ?? x.issues[0]?.kind ?? '')}</b>
                        <span className="compat-faint">
                          {[
                            devices.length < 2 ? null : 기기?.model,
                            x.step === null
                              ? x.tcId
                              : t('{번호} {단계}단계', {
                                  번호: x.tcId,
                                  단계: x.step,
                                }),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </span>
                      <span className="rv-state">{x.verdict === null ? t('미판정') : t(판정글[x.verdict])}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <section className="compat-panel rv-detail" aria-label={지금.이름}>
        <div className="rv-head">
          <h2 title={c.key}>{지금.이름}</h2>
          <span className="mono compat-faint">
            {자리 + 1} / {줄.length}
          </span>
          <div className="rv-nav">
            <button type="button" className="btn small ghost" disabled={자리 === 0} onClick={() => 가기(자리 - 1)}>
              ← {t('이전')}
            </button>
            <button type="button" className="btn small ghost" disabled={자리 === 줄.length - 1} onClick={() => 가기(자리 + 1)}>
              {t('다음')} →
            </button>
          </div>
        </div>

        {/* PC 화면은 가로가 길어 두 장을 나란히 두면 작아진다 — 한 장을 크게 두고 짝과 넘겨 본다. 폰 화면은 나란히 둔다 (§8.17 ④ "두 장 카드") */}
        {짝 !== null && 플랫폼 === 'windows' ? (
          <div className="chip-group rv-flip" role="group" aria-label={t('그림 선택')}>
            <button type="button" className="chip" aria-pressed={!짝보기} onClick={() => set짝보기(false)}>
              {t('기준 그림')}
            </button>
            <button type="button" className="chip" aria-pressed={짝보기} onClick={() => set짝보기(true)}>
              {짝시각글(짝.ms, t)}
            </button>
          </div>
        ) : null}
        <div className={플랫폼 === 'windows' ? 'rv-shots wide' : 'rv-shots'}>
          {플랫폼 === 'windows' ? 그림(짝 !== null && 짝보기) : 짝 === null ? 그림(false) : 짝.ms < 0 ? [그림(true), 그림(false)] : [그림(false), 그림(true)]}
          <div className="rv-body">
            <span className="compat-faint">{디바이스}</span>
            {c.issues.map((i, n) => (
              <p key={n} className="cr-issue">
                <span className="cr-kind">{t(의심글자[i.kind] ?? i.kind)}</span> {i.note}
              </p>
            ))}
            <span className="compat-faint">{찍은때(c, t)}</span>
            {c.verdict === null ? null : (
              <span>
                <span className={c.verdict === 'CONFIRMED' ? 'compat-bad' : 'compat-tag'}>{t(판정글[c.verdict])}</span>{' '}
                <span className="compat-faint">
                  {c.judgedBy} · {c.judgedAt === null ? '' : when(c.judgedAt, 언어)}
                </span>
              </span>
            )}
            {쓰나 ? (
              <div className="cr-verdicts">
                {(['CONFIRMED', 'NOT_DEFECT'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    className="btn ghost"
                    aria-pressed={c.verdict === v}
                    aria-keyshortcuts={v === 'CONFIRMED' ? 'C' : 'N'}
                    disabled={누르는중 === 칸(c)}
                    onClick={() => 묻기(v)}
                  >
                    {t(판정글[v])}
                  </button>
                ))}
              </div>
            ) : null}
            <span className="compat-faint rv-keys">{쓰나 ? t('← → 로 카드를 넘기고 C · N 으로 판정합니다') : t('← → 로 카드를 넘깁니다')}</span>
          </div>
        </div>
      </section>

      {물음 === null ? null : (
        <확인창
          제목={
            물음.v === null
              ? t('{이름} 화면을 미판정으로 변경할까요?', { 이름: 물음.이름 })
              : 물음.v === 'CONFIRMED'
                ? t('{이름} 화면을 결함 확정으로 판정할까요?', {
                    이름: 물음.이름,
                  })
                : t('{이름} 화면을 결함 아님으로 판정할까요?', {
                    이름: 물음.이름,
                  })
          }
          확인={물음.v === null ? t('미판정으로 변경') : 물음.v === 'CONFIRMED' ? t('결함 확정') : t('결함 아님')}
          onClose={() => set물음(null)}
          on확인={() => {
            const { c: 판정한, v } = 물음;
            set물음(null);
            void on판정(판정한, v).then((됐나) => {
              // 판정이 저장됐을 때만 다음 미판정 카드로 넘어간다 — 열 장을 판정하는 동안 목록으로 손이 가지 않게 한다.
              // 판정은 칸(화면 × 디바이스)마다 하나라 같은 칸의 다른 카드도 같이 판정됐다. 그 카드는 건너뛴다
              if (!됐나 || v === null) return;
              const 남은 = (x: { c: CompatCard }, n: number) => x.c.verdict === null && 칸(x.c) !== 칸(판정한) && n !== 자리;
              const 다음 = 줄.findIndex((x, n) => n > 자리 && 남은(x, n));
              const 앞 = 줄.findIndex((x, n) => n < 자리 && 남은(x, n));
              if (다음 >= 0) 가기(다음);
              else if (앞 >= 0) 가기(앞);
            });
          }}
        >
          <p>
            {물음.v === null
              ? t('이 디바이스에서 찍힌 이 화면의 카드를 모두 미판정으로 저장합니다')
              : 물음.v === 'CONFIRMED'
                ? t('이 디바이스에서 찍힌 이 화면의 카드를 모두 결함 확정으로 저장하고 판정한 사람과 시각을 함께 남깁니다. 같은 단추를 다시 누르면 미판정으로 돌아갑니다')
                : t('이 디바이스에서 찍힌 이 화면의 카드를 모두 결함 아님으로 저장하고 판정한 사람과 시각을 함께 남깁니다. 같은 단추를 다시 누르면 미판정으로 돌아갑니다')}
          </p>
        </확인창>
      )}
    </div>
  );
}
