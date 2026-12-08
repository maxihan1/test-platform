// 실행 기록 › 호환성 › 실행 하나의 결과 — 판정 진행 띠 · 판정 화면(목록 + 큰 그림) · 「화면 × 디바이스」 표 · 미점검 · 미커버 (도메인/호환성 §8.17 ④)

import { useEffect, useState } from 'react';

import { compatApi, type CompatCard } from './compatApi.js';
import { 미점검구획, 판정띠, 화면표 } from './CompatResultParts.js';
import { CompatReview, 카드키 } from './CompatReview.js';
import { CompatRunWindow } from './CompatRunWindow.js';
import { type 거르개, 카드묶기 } from './compatRunView.js';
import { 세트주소 } from './CompatSets.js';
import { Head } from './Head.js';
import { use말, use언어 } from './i18n.js';
import { Failed, Loading, message, useAsync, when } from './ui.js';

const 거르개들: 거르개[] = ['미판정 먼저', '결함 확정', '전체'];

/** 그 자리로 부드럽게 내려간다. 고른 카드가 그려질 때까지 한 프레임 기다린다 */
const 내려가기 = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));

/**
 * @param service 띠의 애플리케이션 접두사 — 「세트 보기」 · 실행 기록 링크가 들고 간다
 * @param 쓰나 실행 write — 판정 단추가 선다
 */
export function CompatResult({ runId, service, 쓰나 }: { runId: number; service: string; 쓰나: boolean }) {
  const t = use말();
  const 언어 = use언어();
  const res = useAsync(() => compatApi.run(runId), [runId]);
  const [거름, set거름] = useState<거르개>('미판정 먼저');
  const [고른, set고른] = useState<string | null>(null);
  const [열었나, set열었나] = useState(false);
  const [누르는중, set누르는중] = useState<string | null>(null);
  const [오류, set오류] = useState<string | null>(null);
  // 도는 실행을 열면 실행 창을 같이 띄운다 — 결과는 도는 동안 비어 있다 (§7 「결과」 「돌거나 점검 중인 칸은 cells 에 없다」)
  const [창, set창] = useState(false);
  const data = res.data;
  const 도는중 = data?.run.state === 'RUNNING';
  const reload = res.reload;

  // 도는 동안은 창을 닫아도 칸이 채워지게 다시 읽는다 — 창이 떠 있으면 창이 읽고 닫힐 때 한 번 읽는다
  useEffect(() => {
    if (!도는중 || 창) return;
    const 타이머 = setInterval(() => void reload(), 5000);
    return () => clearInterval(타이머);
  }, [도는중, 창, reload]);

  useEffect(() => {
    if (data === null || 열었나) return;
    set열었나(true);
    if (data.run.state === 'RUNNING') set창(true);
  }, [data, 열었나]);

  if (res.error !== null) return <Failed error={res.error} />;
  if (data === null) return <Loading />;

  const 묶음들 = 카드묶기(data.rows, data.cards, 거름);
  // 칩 옆 장 수 — 칸 수(화면 × 디바이스)가 아니라 판정할 카드 수다(실행 21265 는 칸 4 · 카드 10)
  const 카드수: Record<거르개, number> = {
    '미판정 먼저': data.cards.filter((c) => c.verdict === null).length,
    '결함 확정': data.cards.filter((c) => c.verdict === 'CONFIRMED').length,
    전체: data.cards.length,
  };
  const 케이스수 = Math.max(0, ...data.devices.map((d) => d.cases.total));
  const 기록주소 = `#/runs/compat?service=${encodeURIComponent(service)}`;

  async function 판정(c: CompatCard, v: CompatCard['verdict']): Promise<boolean> {
    const 열쇠 = `${c.key}#${String(c.seq)}`;
    set누르는중(열쇠);
    set오류(null);
    try {
      await compatApi.verdict(runId, c.key, c.seq, v);
      await res.reload();
      return true;
    } catch (err) {
      set오류(message(err, 언어));
      return false;
    } finally {
      set누르는중(null);
    }
  }

  return (
    <>
      <Head
        위치={t('실행 기록 › 호환성')}
        제목={t('{세트} · 호환성 결과', { 세트: data.run.title })}
        부제={[
          when(data.run.startedAt, 언어),
          ...(data.run.buildNo == null ? [] : [t('빌드 {번호}', { 번호: data.run.buildNo })]),
          t('디바이스 {수}대', { 수: data.counts.devices }),
          t('케이스 {수}건', { 수: 케이스수 }),
          t('실행자 {이름}', { 이름: data.run.startedBy }),
        ].join(' · ')}
        행동={
          data.run.state === 'RUNNING' ? (
            <button type="button" className="btn" onClick={() => set창(true)}>
              {t('실행 창 열기')}
            </button>
          ) : undefined
        }
      />
      <div className="screen compat-result">
        <p className="compat-back">
          <a href={기록주소}>{t('실행 기록 › 호환성')}</a> › <span className="mono">RUN {runId}</span>
        </p>
        {data.run.state === 'RUNNING' ? <p className="compat-faint">{t('실행 중입니다 · 실행 중이거나 점검 중인 디바이스의 칸은 완료되면 채워집니다')}</p> : null}
        {오류 === null ? null : (
          <p className="compat-err" role="alert">
            {오류}
          </p>
        )}
        <판정띠 data={data} on미점검={() => 내려가기('cr-unchecked')} />
        {data.cards.length === 0 ? null : (
          <>
            <div className="chip-group cr-filters" role="group" aria-label={t('카드 필터')}>
              {거르개들.map((g) => (
                <button key={g} type="button" className="chip" aria-pressed={거름 === g} onClick={() => set거름(g)}>
                  {t(g)} <span className="mono">{카드수[g]}</span>
                </button>
              ))}
            </div>
            <CompatReview
              runId={runId}
              플랫폼={data.run.platform}
              묶음들={묶음들}
              devices={data.devices}
              고른={고른}
              on고름={set고른}
              쓰나={쓰나}
              누르는중={누르는중}
              on판정={판정}
            />
          </>
        )}
        {/* 디바이스가 1대면 표가 왼쪽 목록과 같은 말을 한다 — 여러 대일 때만 화면마다 어느 디바이스에서 났는지 보는 표가 선다 */}
        {data.devices.length < 2 ? null : (
          <화면표
            data={data}
            칸누름={(key, seq, 미점검) => {
              if (미점검) return 내려가기('cr-unchecked');
              // 확정만 보는 중이면 미판정 카드가 숨어 있다 — 전체로 돌려 보이게 한다
              if (거름 === '결함 확정') set거름('전체');
              // 목록에 보이는 차례(미판정 먼저)의 첫 카드를 연다 — 표의 미판정 칸을 눌렀는데 판정한 카드가 열리지 않게
            const 첫 = 카드묶기(data.rows, data.cards, 거름 === '결함 확정' ? '전체' : 거름)
              .flatMap((m) => m.cards)
              .find((c) => c.key === key && c.seq === seq);
              if (첫 !== undefined) set고른(카드키(첫));
              내려가기('cr-review');
            }}
          />
        )}
        <미점검구획 data={data} 세트주소={세트주소(data.run.setId, service)} />
      </div>
      {창 ? (
        <CompatRunWindow
          runId={runId}
          service={service}
          닫기={() => {
            set창(false);
            void res.reload();
          }}
        />
      ) : null}
    </>
  );
}
