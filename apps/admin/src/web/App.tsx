// 앱 뿌리 — 로그인 여부를 먼저 가르고, 들어왔으면 띠 안에 화면 하나를 그린다. 검사가 그릴 수 있게 진입점(main.tsx)에서 떼어 냈다
// 로그인하지 않은 채로 다른 화면 주소를 열면 로그인으로 보낸다 (SPEC §8.6)

import { useCallback, useEffect, useRef, useState } from 'react';

import { api, type ServiceRow, type User, 나가는중이다, 돌아갈자리를꺼낸다, 돌아갈자리를지운다, 로그인으로가는길을정한다, 세션끊김을받는다 } from './api.js';
import { Authoring } from './Authoring.js';
import { API안내, ApiDocs } from './ApiDocs.js';
import { AuthoringDetail } from './AuthoringDetail.js';
import { CaseList } from './CaseList.js';
import { Dashboard } from './Dashboard.js';
import { 언어함, use말, type 언어 } from './i18n.js';
import { 종류키 } from './kind.js';
import { ItemDetail } from './ItemDetail.js';
import { use이동, 떠나기로했다, 떠나기막기, 버리기전, 주소고치기, 주소덮기 } from './leaveGuard.js';
import {
  고른서비스,
  대시보드재료,
  배정서비스접두사,
  배정프로젝트들,
  프로젝트물을까,
  고른서비스를읽는다,
  고른서비스를적는다,
  고른언어를읽는다,
  고른언어를적는다,
  지금자리,
} from './layout.js';
import { Login } from './Login.js';
import { PasswordChange } from './PasswordChange.js';
import { FlashNotice } from './FlashNotice.js';
import { ProjectPick } from './ProjectPick.js';
import { Explore } from './Explore.js';
import { ExploreResults } from './ExploreResults.js';
import { FunQa } from './FunQa.js';
import { FunQaRun } from './FunQaRun.js';
import { Guide } from './Guide.js';
import { Prd } from './Prd.js';
import { PrdGraph } from './PrdGraph.js';
import { 기능보나, 판정을만든다 } from './role.js';
import { route, 갈자리, 돌아갈자리, 집 } from './route.js';
import { 링크를못보나, 서비스바꾼주소, 설정자리채운주소, 주소의서비스 } from './routeService.js';
import { RunList } from './RunList.js';
import { RunResult } from './RunResult.js';
import { RunWindow } from './RunWindow.js';
import { PerfDevices } from './PerfDevices.js';
import { PerfPages } from './PerfPages.js';
import { Sched } from './Sched.js';
import { QaProjectReport } from './QaProjectReport.js';
import { QaReport } from './QaReport.js';
import { QaReports } from './QaReports.js';
import { Stability } from './Stability.js';
import { StabilityDetail } from './StabilityDetail.js';
import { PerfRun } from './PerfRun.js';
import { PerfRunList } from './PerfRunList.js';
import { PerfScenarioList } from './PerfScenarioList.js';
import { PerfWizard } from './PerfWizard.js';
import { ScenarioBuild } from './ScenarioBuild.js';
import { ScenarioWizard } from './ScenarioWizard.js';
import { ScenarioList } from './ScenarioList.js';
import { CompatResult } from './CompatResult.js';
import { CompatRunList } from './CompatRunList.js';
import { CompatSet } from './CompatSet.js';
import { CompatSets } from './CompatSets.js';
import { ScenarioRunList } from './ScenarioRunList.js';
import { Settings } from './Settings.js';
import { Shell } from './Shell.js';
import { Signup } from './Signup.js';
import { SSO로그아웃뒤, sso알림을단다, useSSO, 계정을기억한다, 로그아웃표시를뗀다, 막로그인표시를뗀다 } from './useSSO.js';
import { Loading } from './ui.js';

function Screen({
  hash,
  service,
  user,
  onMeChanged,
  on비밀번호바뀜,
  on서비스번호,
}: {
  hash: string;
  service: ServiceRow | null;
  user: User;
  onMeChanged: () => void;
  on비밀번호바뀜: (user: User) => void;
  on서비스번호: (serviceId: number) => void;
}) {
  const t = use말();
  const current = route(hash);
  // maxihan 계정 설치는 비밀번호를 Auth_platform 이 가진다. 주소로 변경 화면을 열어도 없는 주소로 친다 (SPEC §8.6)
  const sso = useSSO();
  // 띠가 서비스를 고르기 전에는 목록을 부르지 않는다. 빈 값으로 부르면 서버가 400 을 낸다
  const prefix = service?.prefix ?? '';
  // 케이스·작성·실행 칸은 고른 서비스의 것을 본다 (화면공통 §8)
  const 할수 = 판정을만든다(user, service?.prefix ?? null);

  switch (current.name) {
    case 'dashboard':
      return <Dashboard 서비스열기={on서비스번호} {...대시보드재료(user, service?.prefix ?? null)} />;
    case 'cases': {
      // 게임 미션 메뉴는 게임에만 있다 — 다른 종류에서 옛 링크 · 애플리케이션 바꾸기로 `#/cases/gs` 에 와도 기능 목록이다 (화면공통 §8 「자리 목록」)
      const kind = current.kind === 'GS' && 종류키(service?.kind) !== 'GAME' ? 'FN' : current.kind;
      // 종류마다 새로 그린다 — 고른 것 · 쪽 · 검색어가 남으면 UI 와 기능을 섞어 골라 실행이 MIXED_KIND 로 거절된다 (PR #132)
      return (
        <CaseList
          key={`${kind}:${current.req ?? ''}`}
          kind={kind}
          service={prefix}
          할수={할수}
          결과보나={기능보나(user, service?.prefix ?? null, 'runs')}
          요구보나={기능보나(user, service?.prefix ?? null, 'authoring')}
          요구={current.req}
          앱종류={service?.kind}
          한종류={service?.procedureMode === true}
        />
      );
    }
    case 'setup':
      // 옛 주소 — 한 건짜리 실행 설정 화면은 실행 창으로 합쳤다(2026-10-09). 북마크 · 지난 알림으로 와도 같은 창을 연다
      return <RunWindow tcIds={[current.tcId]} onClose={() => 주소덮기('#/cases')} on걸림={() => undefined} />;
    case 'prd':
      // 서비스마다 새로 그린다 — 앞 서비스에서 고른 확인 필요 · 펼친 줄 · 고치던 칸이 남으면 다른 서비스의 판에 보낸다
      return (
        <Prd
          key={`${prefix}:${current.reqId ?? ''}`}
          service={prefix}
          할수={할수}
          여기={current.reqId}
          결과보나={기능보나(user, service?.prefix ?? null, 'runs')}
          케이스보나={기능보나(user, service?.prefix ?? null, 'cases')}
        />
      );
    case 'funQaReport':
      return 종류키(service?.kind) === 'GAME' ? <FunQa key={`${prefix}-${current.id}`} service={prefix} 번호={current.id} /> : <div className="empty">{t('fun QA 는 게임 애플리케이션에만 있습니다')}</div>;
    case 'funQa':
      // 애플리케이션마다 새로 그린다 — 앞 애플리케이션에서 고른 스테이지가 남지 않게. 메뉴는 게임에만 있어 주소로 온 다른 종류는 안내만 한다
      return 종류키(service?.kind) === 'GAME' ? <FunQa key={prefix} service={prefix} /> : <div className="empty">{t('fun QA 는 게임 애플리케이션에만 있습니다')}</div>;
    case 'funQaRun':
      return 종류키(service?.kind) === 'GAME' ? <FunQaRun key={prefix} service={prefix} 윈도우={service?.gamePlatform === 'windows'} /> : <div className="empty">{t('fun QA 는 게임 애플리케이션에만 있습니다')}</div>;
    case 'explore':
    case 'exploreRuns':
    case 'exploreRun':
      // 메뉴는 Windows PC 게임에만 있어 주소로 온 다른 종류는 안내만 한다. 애플리케이션마다 다시 그려 앞 애플리케이션에서 선택한 목표가 남지 않게 한다
      if (service === null) return <div className="empty">{t('애플리케이션을 먼저 선택해 주세요')}</div>;
      if (종류키(service.kind) !== 'GAME' || service.gamePlatform !== 'windows') return <div className="empty">{t('탐색적 테스트는 Windows PC 게임에만 있습니다')}</div>;
      return current.name === 'explore' ? <Explore key={prefix} service={prefix} 쓰나={할수('실행')} /> : <ExploreResults key={prefix} service={prefix} 쓰나={할수('실행')} {...(current.name === 'exploreRun' ? { id: current.id, finding: current.finding } : {})} />;
    case 'prdGraph':
      // 애플리케이션마다 새로 그린다 — 앞 애플리케이션에서 펼친 기능 묶음이 남지 않게
      return <PrdGraph key={prefix} service={prefix} 결과보나={기능보나(user, service?.prefix ?? null, 'runs')} 케이스보나={기능보나(user, service?.prefix ?? null, 'cases')} />;
    case 'prdGuide':
      // 서비스마다 새로 그린다 — 앞 서비스에서 고치던 글이 남으면 다른 서비스의 가이드에 저장된다
      return <Guide key={prefix} service={prefix} 할수={할수} />;
    case 'apiDocs':
      // 애플리케이션마다 새로 그린다 — 앞 애플리케이션의 버전 기록 · 펼친 줄이 남지 않게
      return service === undefined || service === null ? <API안내 설정보나={할수('설정')} /> : <ApiDocs key={`${prefix}:${String(current.version ?? '')}`} service={service} 할수={할수} 버전={current.version} 설정보나={할수('설정')} />;
    case 'authoring':
      return (
        <Authoring
          service={prefix}
          serviceId={service?.id}
          envs={service?.envs ?? []}
          피그마토큰={service?.hasFigmaToken !== false}
          앱종류={service?.kind}
          한종류={service?.procedureMode === true}
          pc={service?.kind === 'GAME' && service.gamePlatform === 'windows' ? { 패드: service.gamePads ?? [], 빌드: service.latestBuildNo ?? null } : undefined}
          할수={할수}
        />
      );
    case 'authoringItem':
      // 번호마다 새로 그린다 — 요청 사이를 오갈 때(남은 요구 · 원본 고리) 앞 요청의 답과 버튼 상태가 남으면
      // 주소는 새 번호인데 앞 요청 화면이 보이고 다시 누를 수 있다 (2026-09-30 코드 검토)
      return (
        <AuthoringDetail key={current.id} service={prefix} id={current.id} 할수={할수} 서비스번호={service?.id} 배정번호들={user.services.map((s) => s.id)} on서비스번호={on서비스번호} 앱종류={service?.kind} 한종류={service?.procedureMode === true} />
      );
    case 'runs':
      // E2E 는 시나리오 실행만 모으는 별도 화면이다 — 줄 모양과 필터가 UI · 기능 목록과 다르다
      if (current.kind === 'E2E') return <ScenarioRunList key="E2E" service={prefix} />;
      return <RunList key={current.kind} kind={current.kind} service={prefix} envs={service?.envs ?? []} />;
    case 'compatSets':
      // 애플리케이션마다 새로 그린다 — 앞 애플리케이션의 세트 목록이 남지 않게. API 는 화면이 없어 메뉴도 없다 — 주소로 와도 안내만 한다
      if (service?.kind === 'API') return <div className="empty">{t('API 애플리케이션에는 호환성 점검이 없습니다')}</div>;
      return service === null ? (
        <div className="empty">{t('애플리케이션을 먼저 선택해 주세요')}</div>
      ) : (
        <CompatSets key={prefix} serviceId={service.id} service={service.prefix} envs={service.envs} 쓰나={할수('실행')} />
      );
    case 'compatSet':
      if (service?.kind === 'API') return <div className="empty">{t('API 애플리케이션에는 호환성 점검이 없습니다')}</div>;
      // 세트 주소는 `?service=` 로 그 세트의 애플리케이션을 띠에 올린다(routeService.ts). 번호 · 애플리케이션마다 새로 그려 고치던 값이 남지 않게
      return service === null ? (
        <div className="empty">{t('애플리케이션을 먼저 선택해 주세요')}</div>
      ) : (
        <CompatSet key={`${prefix}:${String(current.id)}`} id={current.id} serviceId={service.id} service={service.prefix} kind={service.kind} gamePlatform={service.gamePlatform ?? null} envs={service.envs} 쓰나={할수('실행')} />
      );
    case 'compatRuns':
      if (service?.kind === 'API') return <div className="empty">{t('API 애플리케이션에는 호환성 점검이 없습니다')}</div>;
      return service === null ? <div className="empty">{t('애플리케이션을 먼저 선택해 주세요')}</div> : <CompatRunList key={prefix} service={service.prefix} />;
    case 'compatRun':
      // 번호마다 새로 그린다 — 앞 실행의 펼친 묶음 · 필터가 남지 않게
      return <CompatResult key={current.runId} runId={current.runId} service={prefix} 쓰나={할수('실행')} />;
    case 'scenarios':
      // 서비스를 바꾸면 새로 그린다 — 고른 대상 서버와 앞 서비스의 실행 안내가 남으면 다른 서비스에 쏜다
      return <ScenarioList key={prefix} service={prefix} kind={service?.kind} envs={service?.envs ?? []} 할수={할수} />;
    case 'scenarioNew':
      // 마법사도 서비스로 key 를 걸지 않는다 — 열 때 고른 애플리케이션이 시나리오 서비스다
      return <ScenarioWizard key="new" 띠서비스={service} user={user} />;
    case 'scenarioNewBuild':
      // 서비스로 key 를 걸지 않는다 — 조립 중 띠를 바꿔도 초안이 그대로여야 한다. 서비스는 훅이 처음 받은 것으로 고정한다
      return <ScenarioBuild key="new" id={null} 띠서비스={service} user={user} />;
    case 'scenario':
      return <ScenarioBuild key={current.id} id={current.id} 띠서비스={service} user={user} />;
    case 'perfScenarios':
      return service === null ? <div className="empty">{t('애플리케이션을 먼저 선택해 주세요')}</div> : <PerfScenarioList key={prefix} serviceId={service.id} 할수={할수} />;
    case 'perfScenarioNew':
      return <PerfWizard key="new" id={null} 띠서비스={service} user={user} />;
    case 'perfScenario':
      return <PerfWizard key={current.id} id={current.id} 띠서비스={service} user={user} />;
    case 'perfPages':
      // 애플리케이션 · 실행마다 새로 그린다 — 앞 애플리케이션의 측정 조건 · 고른 페이지가 남아 다른 애플리케이션에 쏘지 않게
      return service === null ? <div className="empty">{t('애플리케이션을 먼저 선택해 주세요')}</div> : <PerfPages key={`${prefix}:${String(current.run ?? '')}`} service={service} run={current.run} 쓰나={할수('실행')} />;
    case 'perfDevices':
      // 페이지 성능과 같다 — 애플리케이션 · 실행마다 새로 그려 앞 애플리케이션의 고른 기기 · 케이스가 남지 않게
      return service === null ? <div className="empty">{t('애플리케이션을 먼저 선택해 주세요')}</div> : <PerfDevices key={`${prefix}:${String(current.run ?? '')}`} service={service} run={current.run} 쓰나={할수('실행')} />;
    case 'perfRuns':
      return service === null ? <div className="empty">{t('애플리케이션을 먼저 선택해 주세요')}</div> : <PerfRunList key={prefix} serviceId={service.id} />;
    case 'perfRun':
      // 번호마다 새로 그린다 — 다시 실행으로 새 번호 주소로 오면 앞 실행의 숫자가 남지 않게
      return <PerfRun key={current.runId} runId={current.runId} 판정하기={(접두사) => 판정을만든다(user, 접두사)} />;
    case 'sched':
      // 프로젝트 공통이라 띠의 애플리케이션은 프로젝트를 고르는 데만 쓴다. 프로젝트마다 새로 그려 앞 프로젝트의 고른 세트가 남지 않게 (도메인/정기실행 §8.20)
      // 알림 서랍 줄은 프로젝트 · 날짜를 싣는다 — 띠는 routeService 주소의서비스 가 그 프로젝트로 먼저 옮기고, 날짜로 달력을 연다
      return service === null ? (
        <div className="empty">{t('애플리케이션을 먼저 선택해 주세요')}</div>
      ) : (
        <Sched key={`${service.projectId}:${current.on ?? ''}`} service={service} 앱들={user.services.filter((s) => s.projectId === service.projectId)} 쓰나={할수('실행')} 처음날={current.on} />
      );
    case 'qaReports':
      // 애플리케이션마다 새로 그린다 — 앞 애플리케이션의 대상 서버 필터 · 쪽이 남지 않게 (도메인/리포팅 §8.21)
      return service === null ? <div className="empty">{t('애플리케이션을 먼저 선택해 주세요')}</div> : <QaReports key={`${prefix}:${current.tab}`} service={service} tab={current.tab} 쓰나={할수('실행')} />;
    case 'qaReport':
      // 리포트는 제 애플리케이션을 안다 — 사이드바 애플리케이션과 달라도 연다. 권한은 서버가 리포트의 애플리케이션으로 본다
      return <QaReport key={current.id} id={current.id} user={user} />;
    case 'qaProjectReport':
      // 프로젝트 리포트는 제 프로젝트를 안다 — 권한은 서버가 리포트의 프로젝트로 본다
      return <QaProjectReport key={current.id} id={current.id} user={user} />;
    case 'stability':
      // API 는 메뉴가 없다 — 주소로 와도 안내만 한다 (도메인/안정화 §8.19 「자리」). 애플리케이션 · 주소의 날 · 창마다 새로 그린다 — 메뉴를 다시 누르면(`#/stability`) 가장 최근 날로 돌아가야 한다
      if (service?.kind === 'API') return <div className="empty">{t('API 애플리케이션은 안정화 지표를 집계하지 않습니다')}</div>;
      return service === null ? <div className="empty">{t('애플리케이션을 먼저 선택해 주세요')}</div> : <Stability key={`${prefix}:${String(current.run ?? '')}:${String(current.days ?? 7)}`} service={service} run={current.run} days={current.days ?? 7} />;
    case 'stabilityError':
      // 번호 · 고른 날마다 새로 그린다 — 앞 오류의 견본 쪽 · 보내는 중 표시가 남지 않게. 버튼은 띠 애플리케이션의 실행 칸으로 가른다(서버가 오류의 애플리케이션으로 다시 막는다)
      return <StabilityDetail key={`${String(current.id)}:${String(current.run ?? '')}`} id={current.id} run={current.run} 쓰나={할수('실행')} />;
    case 'run':
      // 주소로 바로 오는 화면이라 띠와 다른 서비스의 실행일 수 있다 — 그 실행의 칸으로 가른다
      return <RunResult runId={current.runId} 판정하기={(접두사) => 판정을만든다(user, 접두사)} />;
    case 'item':
      return <ItemDetail runId={current.runId} historyId={current.historyId} 판정하기={(접두사) => 판정을만든다(user, 접두사)} />;
    case 'login':
    case 'signup':
      // 로그인했는데 주소가 로그인 화면이다. 위 useEffect 가 집으로 보내는 한 프레임 동안
      // '없는 주소입니다' 가 깜빡이지 않게 빈 화면을 낸다
      return <div className="screen" />;
    case 'settings':
      return <Settings user={user} onMeChanged={onMeChanged} 자리={current.자리} on서비스번호={on서비스번호} />;
    case 'password':
      if (sso === true) break;
      return (
        <PasswordChange
          강제={false}
          onDone={on비밀번호바뀜}
          onCancel={() => {
            window.location.hash = 집(user, service?.prefix ?? null);
          }}
        />
      );
  }
  return (
    <div className="screen">
      <div className="empty">
        {t('없는 주소입니다.')} <a href={집(user, service?.prefix ?? null)}>{t('처음으로')}</a>
      </div>
    </div>
  );
}

type 상태 = { 어디: '묻는중' } | { 어디: '밖' } | { 어디: '안'; user: User };

function App({ 언어, on언어 }: { 언어: 언어; on언어: (고른: 언어) => void }) {
  const { hash, 조건번 } = use이동();
  const [상태, set상태] = useState<상태>({ 어디: '묻는중' });
  // 로그인한 직후에만 프로젝트를 먼저 묻는다. 새로고침이나 끊겼다 돌아온 로그인은 보던 프로젝트 그대로다
  const [프로젝트묻기, set프로젝트묻기] = useState(false);
  const [prefix, setPrefix] = useState<string | null>(() => 고른서비스를읽는다());
  // 스스로 비밀번호를 바꾼 뒤 돌아갈 자리. 들어가는 화면들은 기억하지 않는다 — 거기로 돌아가면 쓸 데가 없다
  const 직전 = useRef('');
  // 잠깐 보이는 한 줄. 비밀번호는 스스로 바꾼 직후에만 돌아간 자리에서 보인다 — 강제로 바꾼 사람은 집으로 가며 그 줄이 없다.
  // 링크는 가리킨 애플리케이션을 못 봐서 지금 것 그대로 연 때다 (공통/5-화면공통 §8 「링크에 애플리케이션이 담긴다」). 하나만 선다 — 나중 것이 이긴다
  const [안내, set안내] = useState<'password' | 'link' | null>(null);
  const 안내끄기 = useCallback(() => set안내(null), []);
  const t = use말();
  const sso = useSSO();
  useEffect(() => {
    if (!['password', 'login', 'signup'].includes(route(hash).name)) 직전.current = hash;
  }, [hash]);

  // 새로고침해도 로그인 상태가 이어진다. 세션은 브라우저가 들고 다닌다 (SPEC §3.5)
  // 처음 열 때의 401 은 사고가 아니다. 서버가 안 뜬 것이든 로그인이 안 된 것이든
  // 사람이 할 수 있는 일은 로그인뿐이라 분기를 나누지 않는다
  // 막 로그인한 사람 — 비밀번호 로그인(Login 의 onLogin)과 maxihan 계정 왕복(아래 ?sso=ok)이 같이 쓴다
  const 들어왔다 = (user: User) => {
    set상태({ 어디: '안', user });
    // 세션이 끊겨 로그인한 사람은 원래 가려던 화면으로 돌려보낸다 (SPEC §8.6).
    // 기억해 둔 자리도 권한 판정을 탄다 — 그사이 칸이 none 이 됐을 수 있다
    const 돌아감 = 돌아갈자리를꺼낸다();
    const 목적지 = 돌아감 ?? window.location.hash;
    // 요구 번호 주소는 그 번호의 서비스로 연다(아래 띠 맞추기) — 권한도 그 서비스로 봐야 앞 띠의 칸으로 집에 돌려보내지 않는다
    const 고른 = 주소의서비스(목적지, user) ?? 고른서비스(prefix, user.services)?.prefix ?? null;
    set프로젝트묻기(프로젝트물을까(돌아감, user.services));
    // 로그인 화면(또는 링크 주소)을 기록에 남기지 않고 그 칸을 갈 곳으로 바꿔 끼운다 — 뒤로 가기가 로그인 화면으로 돌아오지 않게
    주소덮기(돌아갈자리(목적지, user, 고른));
    // 덮기가 낸 hashchange 를 아직 떠 있는 로그인 화면이 듣고 다시 적었을 수 있다 — 다음 끊김이 낡은 자리를 쓰지 않게 지운다
    돌아갈자리를지운다();
  };

  useEffect(() => {
    const 막로그인 = 막로그인표시를뗀다();
    api
      .me()
      .then(({ user }) => {
        // 들어와 있으면 로그아웃 표시는 낡았다 — 카드를 거치지 않고 들어온 길(바로 연 sso/start 등)도 있다.
        // 계정은 막 로그인할 때만이 아니라 열 때마다 적는다 — 기억이 생기기 전부터 들어와 있던 사람도 카드에 그 계정이 나온다 (도메인/인증 §8.6 「로그인 카드」)
        로그아웃표시를뗀다();
        계정을기억한다({ username: user.username, name: user.displayName });
        if (막로그인) 들어왔다(user);
        else set상태({ 어디: '안', user });
      })
      .catch(() => {
        if (막로그인) sso알림을단다('failed');
        set상태({ 어디: '밖' });
      });
    // 처음 열 때 한 번만 묻는다
  }, []);

  // 도중에 세션이 끊기면 api.ts 가 여기로 알린다.
  // **주소만 바뀌는 것으로는 부족하다** — 아래 「로그인했는데 주소가 로그인 화면」 분기가
  // 곧장 집으로 되돌려 버려서 로그인 화면이 끝내 안 뜬다
  useEffect(() => {
    // 로그인 화면으로 가는 칸도 바꿔 끼운다. 떠나기 막기를 먼저 풀어 그 이동이 막히지 않게 한다
    로그인으로가는길을정한다((주소) => {
      떠나기막기(null);
      주소덮기(주소);
    });
    세션끊김을받는다(() => {
      // 로그인 화면으로 가는 길을 저장 안 한 조립이 막으면 안 된다
      떠나기막기(null);
      set상태({ 어디: '밖' });
    });
  }, []);

  // 요구 번호 주소(`#/prd/MKT-REQ-001`) · `service=` 칸이 든 주소(`#/cases/fn?case=MKT-FN-001&service=MKT`)로 오면 띠를 그 서비스로 맞춘다 — 그리기 전에 바꿔야 아래 집으로 보내기가 앞 띠 서비스의 칸으로 가르지 않는다.
  // 주소가 바뀔 때 한 번만 맞춘다. 그 주소에 머문 채 띠 고르개로 고른 서비스를 되돌리지 않는다
  const [맞춘주소, set맞춘주소] = useState<string | null>(null);
  if (상태.어디 === '안' && 맞춘주소 !== hash) {
    set맞춘주소(hash);
    const 주소것 = 주소의서비스(hash, 상태.user);
    if (주소것 !== null && 주소것 !== prefix) setPrefix(주소것);
    // 지금 애플리케이션에서도 그 화면을 못 보면 집으로 옮길 뿐 안내하지 않는다 — 「지금 고른 애플리케이션으로 엽니다」가 틀린 말이 된다
    const 지금것 = 고른서비스(prefix, 상태.user.services)?.prefix ?? null;
    if (링크를못보나(hash, 상태.user, 지금것) && 갈자리(hash, 상태.user, 지금것) === hash) set안내('link');
  }

  // 저장된 서비스가 배정에서 빠졌거나 주소가 서비스를 골랐으면 실제로 연 것을 적어 둔다.
  // 렌더 안에서 쓰면 매 렌더마다 다시 쓴다
  const 열린것 = 상태.어디 === '안' ? 고른서비스(prefix, 상태.user.services) : null;
  const 열린접두사 = 열린것?.prefix ?? null;
  useEffect(() => {
    if (열린접두사 === null) return;
    고른서비스를적는다(열린접두사);
    if (열린접두사 !== prefix) setPrefix(열린접두사);
  }, [열린접두사, prefix]);

  // 로그인은 했는데 주소가 로그인 화면이면 집으로 보낸다.
  // 렌더 중에 주소를 바꾸면 React 가 그리는 도중에 부수효과가 난다
  // `none` 인 자리 주소를 직접 쳐도 집으로 보낸다 — 집은 권한으로 고른 맨 위 자리다 (화면공통 §8)
  // 가입 화면도 로그인한 사람에게는 쓸 데가 없어 집으로 보낸다
  const 들어가는자리 = route(hash).name === 'login' || route(hash).name === 'signup';
  // 자리 없이 연 설정은 연 애플리케이션 자리로 채운다 (공통/5-화면공통 §8 「링크에 애플리케이션이 담긴다」)
  const 보낼곳 =
    상태.어디 !== '안' ? null : 들어가는자리 ? 집(상태.user, 열린접두사) : 설정자리채운주소(갈자리(hash, 상태.user, 열린접두사), 열린접두사);
  useEffect(() => {
    if (보낼곳 !== null && 보낼곳 !== hash) 주소덮기(보낼곳);
  }, [보낼곳, hash]);

  if (상태.어디 === '묻는중') {
    return (
      <div className="screen">
        <Loading />
      </div>
    );
  }

  // 가입은 로그인 없이 여는 유일한 다른 화면이다 (도메인/인증 §8.6)
  if (상태.어디 === '밖' && route(hash).name === 'signup') return <Signup />;

  if (상태.어디 === '밖') {
    return (
      <Login
        on언어={on언어}
        onLogin={들어왔다}
      />
    );
  }

  const 나간다 = () => {
    나가는중이다(true);
    // 다른 사람이 이 탭에서 다음에 로그인하면 이 사람이 보던 화면으로 가면 안 된다
    돌아갈자리를지운다();
    const 정리 = (답?: { redirect?: string }) => {
      // 로그인 화면 · Auth_platform 로그아웃으로 가는 길을 저장 안 한 조립이 막으면 안 된다
      떠나기막기(null);
      // SSO 로그아웃은 Auth_platform 세션까지 끊는다(도메인/인증 §8.6). 그 주소로 떠나면 화면을 더 바꾸지 않는다 — 해시를 바꾸면 떠나는 이동이 끊긴다.
      // 표시는 돌아왔을 때 · 새 탭 · 북마크가 맡고, 못 떠났으면 이 탭에 알림을 달아 남은 세션이 곧장 다시 들여보내지 않게 한다
      if (sso === true && SSO로그아웃뒤(답?.redirect)) return;
      나가는중이다(false);
      set상태({ 어디: '밖' });
      set프로젝트묻기(false);
      // 알림이 뜬 채 나가면 줄이 사라져 끄는 길(onGone)이 안 불린다. 남겨 두면 다음 로그인에 옛 알림이 뜬다
      set안내(null);
      window.location.hash = '#/login';
    };
    void api.logout().then(정리, () => 정리());
  };

  // 바뀐 나를 받아 강제면 집으로, 스스로면 직전 자리로 (도메인/인증 §8.6). 세션은 그대로다
  const 비밀번호바뀜 = (user: User, 강제: boolean) => {
    set상태({ 어디: '안', user });
    set안내(강제 ? null : 'password');
    const 고른 = 고른서비스(prefix, user.services)?.prefix ?? null;
    window.location.hash = 강제 ? 집(user, 고른) : 돌아갈자리(직전.current, user, 고른);
  };

  // 변경 강제 중이면 이 화면만 — 사이드바·서비스 고르개가 없다. 서버도 다른 API 를 403 으로 막는다
  if (상태.user.mustChangePassword) {
    return <PasswordChange 강제 onDone={(user) => 비밀번호바뀜(user, true)} onLogout={나간다} />;
  }

  // 애플리케이션을 연다 — 고른 것을 적고 주소의 `service=` 칸도 고친다. 안 고치면 새로고침 · 뒤로 가기가 띠를 앞 애플리케이션으로 되돌린다.
  // 목록은 다시 그리며 스스로 고치지만, 그 칸을 들고 온 다른 화면은 안 고친다 (공통/5-화면공통 §8 「링크에 애플리케이션이 담긴다」)
  const 앱을연다 = (접두사: string) => {
    고른서비스를적는다(접두사);
    setPrefix(접두사);
    const 갈곳 = 서비스바꾼주소(window.location.hash, 열린접두사, 접두사);
    // 설정은 자리가 주소의 길이라 화면이 새 자리로 다시 그려져야 한다. 안정화 지표와 탐색 결과도 앞 애플리케이션의 번호를 뗀 주소로 다시 그린다
    (['settings', 'stability', 'exploreRuns'].includes(route(갈곳).name) ? 주소덮기 : 주소고치기)(갈곳);
  };

  if (프로젝트묻기 && 배정프로젝트들(상태.user.services).length > 1) {
    return (
      <ProjectPick
        user={상태.user}
        // 한 번도 안 열어 본 브라우저는 마지막이 없다 — 「최근 프로젝트」 큰 카드 없이 모든 프로젝트가 보통 카드로 선다
        마지막={상태.user.services.find((it) => it.prefix === prefix) ?? null}
        onPick={(접두사) => {
          앱을연다(접두사);
          set프로젝트묻기(false);
        }}
        onLogout={나간다}
      />
    );
  }

  return (
    <Shell
      user={상태.user}
      service={열린것}
      onService={(접두사) => {
        // 고르개는 고른 서비스를 먼저 적어 둔다. 쓰던 글이 있어 떠나기 상자가 막으면 묻던 서비스가 남아야 새로고침이 그리로 연다
        if (열린접두사 !== null) 고른서비스를적는다(열린접두사);
        버리기전(() => {
          앱을연다(접두사);
          // 다른 서비스의 요구 번호가 주소에 남으면 새로고침 · 뒤로 가기가 그 서비스로 띠를 되돌린다 — 번호를 떼고 목록 자리로 바꿔 둔다
          const 지금 = route(window.location.hash);
          const 주소것 = 주소의서비스(window.location.hash, 상태.user);
          if (지금.name === 'prd' && 지금.reqId !== undefined && 주소것 !== null && 주소것 !== 접두사) {
            // 주소덮기는 hashchange 를 그 자리에서 내서 아직 내려가지 않은 화면의 떠나기 상자가 한 번 더 막는다 — 이미 버리기로 한 뒤다
            떠나기로했다();
            주소덮기('#/prd');
          }
          // 작성 상세는 열린 요청의 애플리케이션으로 띠를 옮긴다 — 머물면 방금 고른 애플리케이션을 곧장 앞 것으로 되돌린다. 새 애플리케이션의 작성 목록으로 간다
          if (지금.name === 'authoringItem' && 접두사 !== 열린접두사) {
            떠나기로했다();
            주소덮기('#/authoring');
          }
        });
      }}
      언어={언어}
      on언어={on언어}
      onLogout={나간다}
      current={(() => {
        const 지금 = route(hash);
        const 게임 = 종류키(열린것?.kind) === 'GAME';
        const 종류 = 'kind' in 지금 ? (지금.kind === 'GS' && !게임 ? 'FN' : 지금.kind) : undefined;
        return 지금자리(지금.name, 집(상태.user, 열린접두사), 종류, 게임 || 열린것?.procedureMode === true);
      })()}
    >
      {안내 === null ? null : (
        <FlashNotice
          // 글이 바뀌면 5초를 새로 센다
          key={안내}
          글={안내 === 'password' ? t('비밀번호를 변경했습니다') : t('링크에 있는 애플리케이션을 볼 권한이 없어 지금 선택한 애플리케이션으로 엽니다')}
          onGone={안내끄기}
        />
      )}
      <Screen
        // 조건 붙은 주소로 오면 새로 그린다 — 목록은 조건을 그릴 때 한 번만 읽어 「RUN N에서 통과」 고리를 눌러도 앞 실행에 남았다
        key={조건번}
        hash={hash}
        service={열린것}
        user={상태.user}
        on비밀번호바뀜={(user) => 비밀번호바뀜(user, false)}
        // 사이드바 고르개와 같은 길이다 — 대시보드에서 다른 서비스의 작성 요청을 열 때 쓴다
        on서비스번호={(번호) => {
          const 접두사 = 배정서비스접두사(번호, 상태.user.services);
          if (접두사 !== null) 앱을연다(접두사);
        }}
        onMeChanged={() => {
          // 설정 화면이 /auth/me 의 재료를 고쳤다 — 계정의 배정·등급이든 서비스의 이름·색·
          // 대상 서버·Slack 웹훅이든. 그 응답 하나가 띠·자리·실행 설정을 다 그린다.
          // 여기서 안 읽으면 새로고침할 때까지 옛 값을 보고, 시킨 대로 한 사람은
          // 자기가 한 일이 먹혔는지 알 수 없다
          // 실패해도 화면을 끌어내리지 않는다 — 방금 저장은 이미 됐다.
          // 다만 조용히 삼키지도 않는다. 콘솔에 남겨 둬야 왜 띠가 안 바뀌었는지 찾을 수 있다
          void api
            .me()
            .then(({ user }) => set상태({ 어디: '안', user }))
            .catch((err: unknown) => {
              console.error('[설정] 고친 뒤 /auth/me 를 다시 읽지 못했다. 새로고침하면 맞다', err);
            });
        }}
      />
    </Shell>
  );
}

/**
 * 화면 언어를 들고 아래 전부에 내려 준다 (SPEC §8 「다국어」).
 *
 * **껍데기 바깥(로그인 화면)도 덮어야 해서 `App` 보다 위에 있다.**
 * `App` 안에 두면 로그인 화면이 provider 밖으로 나가 거기서만 한국어가 된다.
 */
export function 앱뿌리() {
  const [언어, set언어] = useState<언어>(고른언어를읽는다);

  // 화면 낭독기가 목소리를 이 값으로 고른다. 틀리면 한국어 목소리로 영어를 읽는다
  useEffect(() => {
    document.documentElement.lang = 언어;
  }, [언어]);

  return (
    <언어함 value={언어}>
      <App
        언어={언어}
        on언어={(고른) => {
          set언어(고른);
          고른언어를적는다(고른);
        }}
      />
    </언어함>
  );
}
