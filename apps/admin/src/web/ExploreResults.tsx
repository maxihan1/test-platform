// [탐색적 테스트] › [결과]. 탐색 하나의 결함 의심을 판정하고 목표마다의 기록을 본다. 아래는 탐색 기록 표다 (도메인/탐색적테스트 §8.22 "[결과]")

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

import { 다시읽기 } from './Explore.js';
import { exploreApi, type 탐색목록, type 탐색상세 } from './exploreApi.js';
import { 목표별기록탭, 재현안됨탭 } from './ExploreRecords.js';
import { 물음창, 부제, 판정띠, type 물음 } from './ExploreResultParts.js';
import { 다음미판정, 맞나, 재현된, 재현안된, 최근종료, type 필터 } from './exploreResultView.js';
import { 결함의심탭 } from './ExploreReview.js';
import { 탐색결과주소, 탐색기록 } from './ExploreRuns.js';
import { 탐색오류글 } from './exploreView.js';
import { Head } from './Head.js';
import { use말, use언어 } from './i18n.js';
import { 주소고치기 } from './leaveGuard.js';
import { Failed, Loading, useAsync, 월일 } from './ui.js';

type 탭 = 'found' | 'goals' | 'lost';
const 탭순서: 탭[] = ['found', 'goals', 'lost'];

interface 자료 {
  목록: 탐색목록;
  run: 탐색상세 | null;
}
async function 읽는다(service: string, id: number | undefined): Promise<자료> {
  if (id !== undefined) {
    const [목록, run] = await Promise.all([exploreApi.list(service), exploreApi.run(id)]);
    return { 목록, run };
  }
  const 목록 = await exploreApi.list(service);
  const 최근 = 최근종료(목록.runs);
  return { 목록, run: 최근 === undefined ? null : await exploreApi.run(최근) };
}

/** 실행 중이거나 이슈를 등록하는 중이면 곧 변경된다 */
const 바뀔것인가 = (run: 탐색상세): boolean =>
  run.status === 'PENDING' || run.status === 'RUNNING' || run.findings.some((f) => f.issue !== null && 'state' in f.issue && f.issue.state === 'PENDING');

interface 입력 {
  service: string;
  /** 없으면 가장 최근에 종료된 탐색 */
  id?: number;
  /** 주소의 `finding`. 이슈 본문의 링크가 싣는다 */
  finding?: number;
  쓰나: boolean;
}

/** 탐색마다 다시 그린다. 앞 탐색에서 보던 결함 의심 · 필터 · 탭이 남지 않게 한다 */
export function ExploreResults(p: 입력) {
  return <결과 key={p.id ?? 0} {...p} />;
}

function 결과({ service, id, finding, 쓰나 }: 입력) {
  const t = use말();
  // 번호 없이 열었으면 처음 찾은 탐색을 계속 본다. 다시 읽을 때마다 찾으면 판정하는 중에 다른 탐색이 종료되었을 때 화면이 넘어간다
  const 볼것 = useRef(id);
  const { data, error, reload } = useAsync(async () => {
    const 답 = await 읽는다(service, 볼것.current);
    볼것.current ??= 답.run?.id;
    return 답;
  }, [service, id]);
  const 간격 = error !== null || (data?.run != null && 바뀔것인가(data.run)) ? 다시읽기.탐색ms : null;
  // 앞 응답이 온 뒤에 다음을 부른다 ([탐색] 화면과 같다)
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
  if (data.run !== null) return <탐색결과 key={data.run.id} run={data.run} 목록={data.목록} service={service} finding={finding} 쓰나={쓰나} 읽기오류={error} reload={reload} />;
  return (
    <>
      <Head 제목={t('결과§탐색적 테스트')} 위치={t('탐색적 테스트')} />
      <div className="screen fq xt">
        <탐색기록 runs={data.목록.runs} service={service} />
      </div>
    </>
  );
}

function 탐색결과({ run, 목록, service, finding, 쓰나, 읽기오류, reload }: { run: 탐색상세; 목록: 탐색목록; service: string; finding?: number; 쓰나: boolean; 읽기오류: string | null; reload: () => Promise<boolean> }) {
  const t = use말();
  const 언어 = use언어();
  const 의심들 = 재현된(run);
  const 안된 = 재현안된(run);
  const 처음 = (): number | null => (의심들.find((f) => f.id === finding) ?? 의심들.find((f) => f.verdict === null) ?? 의심들[0])?.id ?? null;
  const [선택, set선택] = useState(처음);
  const [필터, set필터] = useState<필터>('all');
  const [탭, set탭] = useState<탭>(() => (안된.some((f) => f.id === finding) ? 'lost' : 'found'));
  const [펼칠, set펼칠] = useState<number | null>(null);
  const [물음, set물음] = useState<물음 | null>(null);
  const [오류, set오류] = useState<string | null>(null);
  const [보내는중, set보내는중] = useState(false);
  const 보냄 = useRef(false);
  const 보던것 = useRef(선택);
  보던것.current = 선택;
  const 오류줄 = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (오류 !== null) 오류줄.current?.scrollIntoView?.({ block: 'nearest' });
  }, [오류]);
  // 실행 중에 열어 둔 화면에 첫 결함 의심이 재현되면 그때 선택한다
  useEffect(() => {
    if (선택 === null && 필터 === 'all' && 의심들.length > 0) set선택(처음());
  });
  // 같은 탐색을 연 채로 다른 결함 의심의 링크를 누른 때다
  const 앞링크 = useRef(finding);
  useEffect(() => {
    if (앞링크.current === finding) return;
    앞링크.current = finding;
    if (의심들.some((f) => f.id === finding)) {
      set선택(finding ?? null);
      set탭('found');
    } else if (안된.some((f) => f.id === finding)) set탭('lost');
  }, [finding]);

  // 주소에 남겨 새로고침하거나 다른 화면에 갔다 와도 보던 것이 열린다. 방문 기록은 쌓지 않는다
  const 고른다 = (id: number): void => {
    set선택(id);
    주소고치기(`${탐색결과주소(run.id, service)}&finding=${String(id)}`);
  };
  const 맵에서열기 = (id: number): void => {
    set필터('all');
    set탭('found');
    고른다(id);
  };
  const 필터고르기 = (새: 필터): void => {
    set필터(새);
    const 맞는 = 의심들.filter((f) => 맞나(f, 새));
    if (맞는.some((f) => f.id === 선택)) return;
    if (맞는[0] === undefined) set선택(null);
    else 고른다(맞는[0].id);
  };

  /** 서버에 한 번만 보낸다. 상태는 다음 그리기에야 변경되므로 빠른 두 번째 누름은 ref 가 막는다 */
  const 보낸다 = async (것: 물음): Promise<void> => {
    if (보냄.current) return;
    보냄.current = true;
    set물음(null);
    set보내는중(true);
    set오류(null);
    const 새판정 = 것.일 === 'VERDICT' ? (것.f.verdict === 것.v ? null : 것.v) : null;
    const 그때 = 선택;
    let 못한이유: string | null = null;
    try {
      if (것.일 === 'VERDICT') await exploreApi.verdict(것.f.id, 새판정);
      else await exploreApi.issue(것.f.id);
    } catch (err) {
      못한이유 = 탐색오류글(err, 언어);
    }
    // 거절도 다시 읽는다. 다른 사람이 먼저 판정했거나 등록한 화면이라 거절된 때가 많다
    await reload();
    보냄.current = false;
    set보내는중(false);
    set오류(못한이유);
    // 보내는 사이에 다른 결함 의심으로 이동했으면 그대로 둔다
    if (못한이유 !== null || 새판정 === null || 보던것.current !== 그때) return;
    const 갈 = 다음미판정(의심들.filter((f) => 맞나(f, 필터) || f.id === 것.f.id), 것.f.id);
    if (갈 !== null) 고른다(갈);
  };

  const 탭누름 = (e: KeyboardEvent): void => {
    const 방향 = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (방향 === 0) return;
    e.preventDefault();
    const 갈 = 탭순서[(탭순서.indexOf(탭) + 방향 + 탭순서.length) % 탭순서.length]!;
    set탭(갈);
    document.getElementById(`xt-tab-${갈}`)?.focus();
  };
  const 탭글: Record<탭, [string, number]> = { found: [t('결함 의심'), 의심들.length], goals: [t('목표별 기록'), run.goals.length], lost: [t('재현 안 됨'), 안된.length] };
  const 다른탐색 = 목록.runs.filter((r) => r.status !== 'PENDING');

  return (
    <>
      <Head
        제목={t('탐색 #{번호} 결과', { 번호: run.id })}
        위치={t('탐색적 테스트')}
        부제={부제(run, 언어)}
        행동={
          <select className="xt-select" aria-label={t('다른 탐색 결과')} value={run.id} onChange={(e) => (window.location.hash = 탐색결과주소(Number(e.target.value), service))}>
            {다른탐색.some((r) => r.id === run.id) ? null : <option value={run.id}>{t('탐색 #{번호}', { 번호: run.id })}</option>}
            {다른탐색.map((r) => (
              <option key={r.id} value={r.id}>
                {[t('탐색 #{번호}', { 번호: r.id }), r.startedAt === null ? null : 월일(r.startedAt, 언어)].filter(Boolean).join(' · ')}
              </option>
            ))}
          </select>
        }
      />
      <div className="screen fq xt xt-result">
        {오류 === null ? null : (
          <p className="fq-caveat xt-err" role="alert" ref={오류줄}>
            {오류}
          </p>
        )}
        {읽기오류 === null ? null : (
          <p className="fq-caveat xt-err" role="alert">
            {읽기오류}
          </p>
        )}
        {run.status === 'FAILED' ? <p className="fq-caveat xt-err xt-why">{run.error === null || run.error === '' ? t('탐색이 실패했습니다') : t('탐색이 실패했습니다 · {이유}', { 이유: run.error })}</p> : null}
        <판정띠 run={run} />
        <div role="tablist" className="scn-tabs xt-tabs" aria-label={t('결과§탐색적 테스트')}>
          {탭순서.map((것) => (
            <button key={것} type="button" role="tab" id={`xt-tab-${것}`} className="scn-tab" aria-selected={것 === 탭} aria-controls="xt-tabpanel" tabIndex={것 === 탭 ? 0 : -1} onClick={() => set탭(것)} onKeyDown={탭누름}>
              {탭글[것][0]}
              <span className="n">{탭글[것][1]}</span>
            </button>
          ))}
        </div>
        <div role="tabpanel" id="xt-tabpanel" className="xt-panel" aria-labelledby={`xt-tab-${탭}`}>
          {탭 === 'found' ? (
            <결함의심탭
              run={run}
              의심들={의심들}
              선택={선택}
              필터={필터}
              쓰나={쓰나}
              잠금={보내는중}
              on선택={고른다}
              on필터={필터고르기}
              on판정={(f, v) => set물음({ 일: 'VERDICT', f, v })}
              on등록={(f) => set물음({ 일: 'ISSUE', f })}
              on맵={(seq) => {
                set펼칠(seq);
                set탭('goals');
              }}
              on기록={() => set탭('goals')}
            />
          ) : 탭 === 'goals' ? (
            <목표별기록탭 run={run} 펼칠={펼칠} on열기={맵에서열기} />
          ) : (
            <재현안됨탭 run={run} 지금={finding ?? null} />
          )}
        </div>
        <탐색기록 runs={목록.runs} service={service} 지금={run.id} />
      </div>
      {물음 === null ? null : <물음창 물음={물음} btsLinked={run.btsLinked} onClose={() => set물음(null)} on확인={() => void 보낸다(물음)} />}
    </>
  );
}
