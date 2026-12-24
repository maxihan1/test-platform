// admin 서버 부트스트랩. 컨텍스트 폴더의 routes.ts를 정해진 규약으로 불러 등록한다.
// 영역은 자기 폴더의 routes.ts만 채우고 이 파일은 건드리지 않는다 (WORKSTREAMS 공용 골격)

import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import fastifyStatic from '@fastify/static';
import Fastify from 'fastify';

import authRoutes from './auth/routes.js';
import authoringAgentRoutes from './authoring/agentRoutes.js';
import authoringAssetRoutes from './authoring/assets.js';
import authoringEditRoutes from './authoring/edit-routes.js';
import authoringRewriteRoutes from './authoring/rewrite-routes.js';
import authoringHeldFixRoutes from './authoring/heldFix.js';
import authoringDecisionRoutes from './authoring/decisionRoutes.js';
import authoringFunQaRoutes from './authoring/funQaRoutes.js';
import authoringPrepRoutes from './authoring/prepRoutes.js';
import authoringRoleAccountRoutes from './authoring/roleAccounts.js';
import authoringRoutes from './authoring/routes.js';
import btsDeployRoutes from './bts/deploy.js';
import { 늦은이슈켜기 } from './bts/deployLate.js';
import btsInboundRoutes from './bts/inbound.js';
import { 보낼줄켜기 } from './bts/outbox.js';
import { 테스트수정켜기 } from './bts/testFixSweep.js';
import btsLinkRoutes from './bts/routes.js';
import { 기본계정만들기 } from './auth/defaultAdmin.js';
import { 인증등록 } from './auth/gate.js';
import { 세션등록, 열쇠최소길이 } from './auth/session.js';
import catalogRoutes from './catalog/routes.js';
import chatAgentRoutes from './chat/agentRoutes.js';
import chatRoutes from './chat/routes.js';
import { pool } from './db/index.js';
import buildRoutes from './execution/buildRoutes.js';
import executionRoutes from './execution/routes.js';
import { 정기실행켜기 } from './sched/runner.js';
import trialRoutes from './execution/trialRoutes.js';
import grafanaProxy from './grafana/proxy.js';
import mcpRoutes from './mcp/server.js';
import notificationRoutes from './notifications/routes.js';
import { 성능엔진켜기 } from './perf/engine.js';
import perfRoutes from './perf/routes.js';
import guideAgentRoutes from './guide/agentRoutes.js';
import appScreenAgentRoutes from './authoring/appScreen.js';
import apiDocRoutes from './apidoc/routes.js';
import guideRoutes from './guide/routes.js';
import prdAgentRoutes from './prd/agentRoutes.js';
import prdRoutes from './prd/routes.js';
import projectNoteRoutes from './projectNote/routes.js';
import btsBugfixRoutes from './bts/bugfixRoutes.js';
import btsDraftRoutes from './bts/draftRoutes.js';
import btsRollbackRoutes from './bts/rollbackRoutes.js';
import btsQualityRoutes from './bts/qualityRoutes.js';
import compatRoutes from './compat/routes.js';
import compatRunRoutes from './compat/runRoutes.js';
import stabilityRoutes from './stability/routes.js';
import exploreRoutes from './explore/routes.js';
import schedRoutes from './sched/routes.js';
import qaProjectReportRoutes from './reporting/qaProjectReportRoutes.js';
import qaReportRoutes from './reporting/qaReportRoutes.js';
import reportingRoutes from './reporting/routes.js';
import scenarioRoutes from './scenario/routes.js';
import scenarioRunRoutes from './scenario/runRoutes.js';
import scenarioTrialRoutes from './scenario/trialRoutes.js';
import settingsRoutes from './settings/routes.js';
import serviceTokenRoutes from './settings/serviceTokens.js';

const here = dirname(fileURLToPath(import.meta.url));

export function buildApp(sessionSecret = process.env.SESSION_SECRET ?? '') {
  const app = Fastify({ logger: true });

  app.get('/health', async () => ({ ok: true }));

  // 문은 라우트보다 **먼저** 선다. POST /api/auth/login 을 뺀 모든 /api/**가 이것을 지난다 (SPEC §7)
  세션등록(app, sessionSecret);
  인증등록(app);

  // 등록 규약: 각 컨텍스트의 routes.ts가 default export 한 플러그인을 /api 접두사로 붙인다.
  // 새 컨텍스트가 생기면 여기 한 줄만 늘어난다
  app.register(authRoutes, { prefix: '/api' });
  app.register(authoringRoutes, { prefix: '/api' });
  app.register(authoringAssetRoutes, { prefix: '/api' });
  app.register(authoringAgentRoutes, { prefix: '/api' });
  app.register(authoringEditRoutes, { prefix: '/api' });
  app.register(authoringRewriteRoutes, { prefix: '/api' });
  app.register(authoringHeldFixRoutes, { prefix: '/api' });
  app.register(authoringDecisionRoutes, { prefix: '/api' });
  app.register(authoringFunQaRoutes, { prefix: '/api' });
  app.register(catalogRoutes, { prefix: '/api' });
  app.register(executionRoutes, { prefix: '/api' });
  app.register(buildRoutes, { prefix: '/api' });
  app.register(notificationRoutes, { prefix: '/api' });
  app.register(prdRoutes, { prefix: '/api' });
  app.register(prdAgentRoutes, { prefix: '/api' });
  app.register(projectNoteRoutes, { prefix: '/api' });
  app.register(btsDraftRoutes, { prefix: '/api' });
  app.register(btsBugfixRoutes, { prefix: '/api' });
  app.register(btsRollbackRoutes, { prefix: '/api' });
  app.register(btsQualityRoutes, { prefix: '/api' });
  app.register(guideRoutes, { prefix: '/api' });
  app.register(apiDocRoutes, { prefix: '/api' });
  app.register(guideAgentRoutes, { prefix: '/api' });
  app.register(appScreenAgentRoutes, { prefix: '/api' });
  app.register(authoringRoleAccountRoutes, { prefix: '/api' });
  app.register(authoringPrepRoutes, { prefix: '/api' });
  app.register(trialRoutes, { prefix: '/api' });
  app.register(reportingRoutes, { prefix: '/api' });
  app.register(qaReportRoutes, { prefix: '/api' });
  app.register(qaProjectReportRoutes, { prefix: '/api' });
  app.register(scenarioRoutes, { prefix: '/api' });
  app.register(scenarioRunRoutes, { prefix: '/api' });
  app.register(scenarioTrialRoutes, { prefix: '/api' });
  app.register(settingsRoutes, { prefix: '/api' });
  app.register(serviceTokenRoutes, { prefix: '/api' });
  app.register(btsLinkRoutes, { prefix: '/api' });
  app.register(btsInboundRoutes, { prefix: '/api' });
  app.register(btsDeployRoutes, { prefix: '/api' });
  app.register(perfRoutes, { prefix: '/api' });
  app.register(compatRoutes, { prefix: '/api' });
  app.register(compatRunRoutes, { prefix: '/api' });
  app.register(stabilityRoutes, { prefix: '/api' });
  app.register(exploreRoutes, { prefix: '/api' });
  app.register(schedRoutes, { prefix: '/api' });
  app.register(chatRoutes, { prefix: '/api' });
  app.register(chatAgentRoutes, { prefix: '/api' });

  // 대시보드는 /api 밖이다. 문(auth/grafanaGate.ts)을 지난 요청만 Grafana 로 넘어간다 (SPEC 도메인/인증 §7)
  app.register(grafanaProxy);
  // MCP 창구도 /api 밖이다. 열쇠(브라우저 로그인 토큰 · mcj_)와 자원 정보 두 통로는 라우트가, 권한은 도구마다 문과 같은 판정이 본다 (도메인/BTS §7 「MCP」)
  app.register(mcpRoutes);

  // 화면은 WS-E가 Vite로 빌드한다. 산출물이 아직 없는 동안에도 서버는 떠야 한다
  const webDist = join(here, 'web', 'dist');
  if (existsSync(webDist)) {
    app.register(fastifyStatic, { root: webDist, prefix: '/' });
  }

  return app;
}

const port = Number(process.env.PORT ?? 3000);

// 임시 키를 지어내면 재기동할 때마다 전원 로그아웃되고, 그 사실을 아무도 모른 채
// 「가끔 로그인이 풀린다」로 겪는다. 그래서 없으면 기동하지 않는다 (SPEC §9 · §3.5).
// 검사는 기동 경로에만 둔다 — buildApp()을 부르는 테스트까지 키를 요구할 이유가 없다
const 열쇠 = process.env.SESSION_SECRET ?? '';
const 열쇠바이트 = Buffer.byteLength(열쇠);
if (열쇠바이트 < 열쇠최소길이) {
  console.error(
    열쇠 === ''
      ? 'SESSION_SECRET이 비어 있다. 로그인 세션을 서명할 키가 없으면 admin은 뜨지 않는다 (SPEC §9)'
      : `SESSION_SECRET이 너무 짧다 (${String(열쇠바이트)}바이트). ${String(열쇠최소길이)}바이트를 넘겨라 — 짧으면 세션 부품이 기동 중에 던진다`,
  );
  process.exit(1);
}

기본계정만들기(pool)
  .then((만들었나) => {
    // 비밀번호는 찍지 않는다 — 값은 SETUP.md 에 있고, 로그는 여러 사람이 본다
    if (만들었나) console.log('기본 계정 admin 을 만들었다. 첫 로그인에서 비밀번호를 바꿔야 한다 (SPEC §9.2)');
    const app = buildApp();
    // 정기 실행 세트의 회차를 1분마다 본다. 기동 경로에만 둔다 — buildApp 을 부르는 검사가 진짜 실행을 만들지 않게 (도메인/정기실행 §3.16)
    정기실행켜기(app);
    // 성능 실행을 1초마다 살핀다(대기열 · 끊김 · 자동 중단). 같은 이유로 기동 경로에만 둔다 (도메인/성능 §3.9)
    성능엔진켜기(app);
    // BTS 로 보낼 줄을 1분마다 보낸다. 같은 이유로 기동 경로에만 둔다 (도메인/BTS 결정 17)
    보낼줄켜기(app);
    // 「테스트 수정」 바퀴의 다음 단계를 1분마다 찾는다. 같은 이유로 기동 경로에만 둔다 (도메인/BTS 「테스트 수정 바퀴」 6)
    테스트수정켜기(app);
    // 배포 뒤 늦게 「QA 요청」에 온 이슈를 1분마다 찾는다. 같은 이유로 기동 경로에만 둔다 (도메인/BTS 「새 기능 바퀴」 5)
    늦은이슈켜기(app);
    return app.listen({ port, host: '0.0.0.0' });
  })
  .catch((err: unknown) => {
    console.error(err);
    process.exit(1);
  });
