// [탐색적 테스트] › [탐색]. 목표를 선택해 탐색을 시작하고, 진행 중이면 진행 화면을 보인다. 아래는 늘 탐색 기록 표다 (도메인/탐색적테스트 §8.22)

import { useEffect, useRef, useState, type ReactNode } from 'react';

import { 확인창 } from './ConfirmBox.js';
import { exploreApi, type 탐색목록, type 탐색상세 } from './exploreApi.js';
import { 신규탐색, type 목표일 } from './ExploreGoals.js';
import { 탐색진행 } from './ExploreLive.js';
import { 탐색기록 } from './ExploreRuns.js';
import { 검토중인가, 목표최대, 자리읽기, 자리적기, 탐색오류글 } from './exploreView.js';
import { Head } from './Head.js';
import { use말, use언어 } from './i18n.js';
import { Failed, Loading, useAsync } from './ui.js';

/** 후보를 만들거나 목표를 검토하는 동안 · 탐색이 대기 중이거나 실행 중인 동안 다시 읽는 간격 (§8.22). 테스트가 줄인다 */
export const 다시읽기 = { AI일ms: 3_000, 탐색ms: 15_000 };

const 열린탐색 = (목록: 탐색목록) => 목록.runs.find((r) => r.status === 'PENDING' || r.status === 'RUNNING');

/** 목록과 진행 중인 탐색을 한 번에 읽는다. 따로 읽으면 둘의 때가 달라 진행 화면과 기록 표가 다른 말을 한다 */
async function 읽는다(service: string): Promise<{ 목록: 탐색목록; run: 탐색상세 | null }> {
  const 목록 = await exploreApi.list(service);
  const 열린 = 열린탐색(목록);
  return { 목록, run: 열린 === undefined ? null : await exploreApi.run(열린.id) };
}

interface 물음 {
  제목: string;
  확인: string;
  글: ReactNode;
  할일: () => Promise<void>;
}

/** 쓰나 — 실행 write 인가. 아니면 변경하는 버튼을 하나도 그리지 않는다 */
export function Explore({ service, 쓰나 }: { service: string; 쓰나: boolean }) {
  const t = use말();
  const 언어 = use언어();
  const [물음, set물음] = useState<물음 | null>(null);
  const [오류, set오류] = useState<string | null>(null);
  const [중단한, set중단한] = useState<number | null>(null);
  const 오류줄 = useRef<HTMLParagraphElement>(null);
  const 보냄 = useRef(false);
  const [보내는중, set보내는중] = useState(false);
  const [자리, 자리로] = useState(() => 자리읽기(service));
  const { data, error, reload } = useAsync(() => 읽는다(service), [service]);

  useEffect(() => 자리적기(service, 자리), [service, 자리]);
  // 아래쪽 버튼을 누른 사람에게도 이유가 보이게 한다
  useEffect(() => {
    if (오류 !== null) 오류줄.current?.scrollIntoView?.({ block: 'nearest' });
  }, [오류]);

  // 읽지 못했으면 될 때까지 다시 읽는다. 시작은 되었는데 바로 뒤의 읽기가 실패하면 진행 화면과 [탐색 중단]이 나오지 않는다
  const 간격 =
    data === null
      ? error === null ? null : 다시읽기.탐색ms
      : data.목록.suggest.status === 'QUEUED' || data.목록.suggest.status === 'RUNNING' || data.목록.goals.some(검토중인가)
        ? 다시읽기.AI일ms
        : data.run !== null || error !== null
          ? 다시읽기.탐색ms
          : null;
  // 앞 응답이 온 뒤에 다음을 부른다. 간격마다 부르면 응답이 간격보다 늦을 때 앞 응답이 계속 버려진다
  useEffect(() => {
    if (간격 === null) return;
    let 끝 = false;
    let 타이머: ReturnType<typeof setTimeout>;
    const 다음 = (): void => {
      타이머 = setTimeout(() => void reload().then(() => (끝 ? undefined : 다음())), 간격);
    };
    다음();
    return () => {
      끝 = true;
      clearTimeout(타이머);
    };
  }, [간격, reload]);

  if (data === null) return error === null ? <Loading /> : <Failed error={error} />;
  const { 목록, run } = data;

  /** 서버에 한 번만 보낸다. 상태는 다음 그리기에야 변경되므로 빠른 두 번째 누름은 ref 가 막는다 */
  const 보낸다 = async (일: () => Promise<void>): Promise<void> => {
    if (보냄.current) return;
    보냄.current = true;
    set물음(null);
    set보내는중(true);
    set오류(null);
    try {
      await 일();
    } catch (err) {
      set오류(탐색오류글(err, 언어));
    }
    // 거절도 다시 읽는다. 다른 사람이 먼저 변경한 화면이라 거절된 때가 많다
    await reload();
    보냄.current = false;
    set보내는중(false);
  };

  const 묻는다 = (일: 목표일): void => {
    if (일.kind === 'SUGGEST') {
      set물음({
        제목: t('목표 후보 제안을 요청할까요?'),
        확인: t('후보 제안'),
        글: (
          <>
            <p>{t('AI가 배운 데이터와 케이스를 보고 목표 후보를 만듭니다. 3분 남짓 걸리고, 다른 화면에 다녀와도 이어집니다')}</p>
            {목록.goals.some((g) => g.source === 'AI') ? <p>{t('지금 있는 AI 후보는 신규 후보로 변경되고, 직접 추가한 목표는 그대로 남습니다')}</p> : null}
          </>
        ),
        할일: async () => void (await exploreApi.suggest(service)),
      });
      return;
    }
    if (일.kind === 'REVIEW') {
      const { text, id } = 일;
      const 확정했나 = 목록.goals.some((g) => g.id === id && g.state === 'READY');
      set물음({
        제목: t('목표 검토를 요청할까요?'),
        확인: t('검토 요청'),
        글: (
          <>
            <p className="xt-quote">{text}</p>
            <p>{t('AI가 탐색 방법과 볼 것을 정리합니다. 검토 결과를 보고 확정하기 전에는 실행하지 않습니다')}</p>
            {확정했나 ? <p>{t('이미 확정한 목표입니다. 다시 검토하는 동안 선택이 풀리고, 다시 확정해야 선택할 수 있습니다')}</p> : null}
          </>
        ),
        할일: async () => {
          if (id === null) await exploreApi.addGoal(service, text);
          else await exploreApi.reviewGoal(id, text);
          // 실패한 검토를 같은 글로 다시 부를 때는 따로 적던 글이 있을 수 있다. 보낸 글만 닫는다
          자리로((앞) => (앞.수정?.글.trim() === text ? { ...앞, 수정: null } : 앞.수정 === null && 앞.추가?.trim() === text ? { ...앞, 추가: null } : 앞));
          // 번호를 남겨 두면 다른 사람이 확정했을 때 여기서도 저절로 선택된다
          자리로((앞) => ({ ...앞, 고른: 앞.고른.filter((x) => x !== id) }));
        },
      });
      return;
    }
    const { 목표 } = 일;
    const 확정 = 일.kind === 'CONFIRM';
    set물음({
      제목: 확정 ? t('목표를 확정할까요?') : t('목표를 삭제할까요?'),
      확인: 확정 ? t('확정') : t('삭제'),
      글: (
        <>
          <p className="xt-quote">{목표.title}</p>
          <p>{확정 ? t('확정하면 탐색에서 실행할 목표로 선택합니다') : t('삭제한 목표는 복원할 수 없습니다')}</p>
        </>
      ),
      할일: async () => {
        if (확정) await exploreApi.confirmGoal(목표.id);
        else await exploreApi.removeGoal(목표.id);
        자리로((앞) => ({
          고른: 확정 ? [...앞.고른.filter((x) => x !== 목표.id), 목표.id] : 앞.고른.filter((x) => x !== 목표.id),
          추가: 앞.추가,
          수정: 앞.수정?.id === 목표.id ? null : 앞.수정,
        }));
      },
    });
  };

  // 삭제되거나 교체된 목표의 번호가 남아 있을 수 있다. 지금 목록에 있는 것만 화면에 보이는 순서로 보낸다
  const 고른목표 = 목록.goals.filter((g) => g.state === 'READY' && 자리.고른.includes(g.id));
  const 안한 = 목록.goals.filter((g) => g.state !== 'READY').length;
  const 제안중 = 목록.suggest.status === 'QUEUED' || 목록.suggest.status === 'RUNNING';
  const 많다 = 고른목표.length > 목표최대;

  const 시작묻기 = (): void =>
    set물음({
      제목: t('탐색을 시작할까요?'),
      확인: t('탐색 시작'),
      글: (
        <>
          <p>{t('목표 {수}개를 Windows PC 1대에서 순차 실행합니다. 재현된 결함 의심은 완료되기 전에도 결과에 표시합니다', { 수: 고른목표.length })}</p>
          <ol className="xt-ol">
            {고른목표.map((g) => (
              <li key={g.id}>{g.title}</li>
            ))}
          </ol>
          <p>{t('목표마다 최대 60분 플레이하고, 결함 의심이 있으면 재현 확인에 최대 60분을 더 씁니다')}</p>
          {안한 === 0 ? null : <p>{t('확정하지 않은 목표 {수}개는 실행하지 않습니다', { 수: 안한 })}</p>}
        </>
      ),
      할일: async () => {
        await exploreApi.start(service, 고른목표.map((g) => g.id));
        자리로((앞) => ({ ...앞, 고른: [] }));
      },
    });
  const 중단묻기 = (id: number): void =>
    set물음({
      제목: t('탐색을 중단할까요?'),
      확인: t('탐색 중단'),
      글: <p>{t('완료된 목표의 결과는 남고, 남은 목표는 목록에 그대로 있습니다')}</p>,
      할일: async () => {
        await exploreApi.stop(id);
        set중단한(id);
      },
    });

  return (
    <>
      <Head 제목={t('탐색')} 위치={t('탐색적 테스트')} />
      <div className="screen fq xt">
        {오류 === null ? null : (
          <p className="fq-caveat xt-err" role="alert" ref={오류줄}>
            {오류}
          </p>
        )}
        {/* 다시 읽기가 실패해도 적던 글과 화면을 지키고 한 줄로만 알린다 */}
        {error === null ? null : (
          <p className="fq-caveat xt-err" role="alert">
            {error}
          </p>
        )}
        {run === null ? (
          <신규탐색 목록={목록} 쓰나={쓰나} 잠금={보내는중} 자리={자리} set자리={자리로} on일={묻는다} />
        ) : (
          <탐색진행 run={run} 쓰나={쓰나} 중단중={보내는중 || 중단한 === run.id} on중단={() => 중단묻기(run.id)} />
        )}
        <탐색기록 runs={목록.runs} service={service} />
        {run !== null || !쓰나 || !목록.learned || !목록.goals.some((g) => g.state === 'READY') ? null : (
          <div className="pick-bar xt-foot" role="toolbar" aria-label={t('선택한 목표')} data-empty={고른목표.length === 0 || undefined}>
            <b>{많다 ? t('목표 {수}개 선택 · 한 번에 10개까지 실행합니다', { 수: 고른목표.length }) : t('목표 {수}개 선택', { 수: 고른목표.length })}</b>
            <button type="button" className="btn" disabled={고른목표.length === 0 || 많다 || 제안중 || 보내는중} onClick={시작묻기}>
              {t('탐색 시작')}
            </button>
          </div>
        )}
      </div>
      {물음 === null ? null : (
        <확인창 제목={물음.제목} 확인={물음.확인} onClose={() => set물음(null)} on확인={() => void 보낸다(물음.할일)}>
          {물음.글}
        </확인창>
      )}
    </>
  );
}

/** [탐색적 테스트] › [결과] 자리. 판정 화면은 EXP-F4-02 가 만든다. 그때까지는 최근 탐색 표를 보인다 */
export function ExploreResults({ service, id }: { service: string; id?: number }) {
  const t = use말();
  const { data, error } = useAsync(() => exploreApi.list(service), [service]);
  if (data === null) return error === null ? <Loading /> : <Failed error={error} />;
  return (
    <>
      <Head 제목={t('결과§탐색적 테스트')} 위치={t('탐색적 테스트')} />
      <div className="screen fq xt">
        <탐색기록 runs={data.runs} service={service} 지금={id} />
      </div>
    </>
  );
}
