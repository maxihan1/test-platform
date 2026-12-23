// maxihan 계정(SSO) 로그인 왕복 — 시작 · 돌아오기 · sub 로 계정 찾기 · Auth 가 알린 로그아웃 받기 (SPEC 도메인/인증 §3.5 「maxihan 계정」 · §7 Auth)
// SSO 가 켜진 설치에서만 routes.ts 가 붙인다

import type { FastifyInstance } from 'fastify';

import { 대화키바꾸기, 사람대화지우기, sid대화지우기 } from '../chat/store.js';
import { 작성계정인가 } from './agentToken.js';
import { 교환, 로그아웃토큰확인, 시작, 열쇠못받음, type SSO설정, type 로그아웃알림, type 받은사람, type 시작갈래 } from './oidc.js';
import { 아이디모양, 이름최대 } from './rules.js';
import { Auth로그인지났나, SSO칸들 } from './session.js';
import { 사용자와해시 } from './store.js';

/** 첫 화면이 읽는 칸. `ok` 는 막 들어왔다는 표시(web/main.tsx), 나머지는 로그인 화면의 문장 하나씩이다 (web/Login.tsx) */
export type SSO결과 = 'ok' | 'pending' | 'username' | 'failed';

/** Grafana 문이 보낸 돌아올 자리만 받는다 — 아무 주소나 받으면 이 통로가 남의 사이트로 보내는 발판이 된다 (grafanaGate.ts · web/Login.tsx 와 같은 규칙) */
function 그래프자리(next: unknown): string | undefined {
  return typeof next === 'string' && next.startsWith('/grafana/') ? next : undefined;
}

/**
 * 로그인 카드가, 7일이 지난 로그인이면 아래 callback 이 실어 보낸 방식 (도메인/인증 §8.6 「로그인 카드」). 이 플랫폼 아이디 모양의 `login_hint` 와 `prompt=login` 만 받는다 —
 * 아무 값이나 받으면 남이 만든 링크가 Auth_platform 에 엉뚱한 요청을 싣는다
 */
function 종류(query: { login_hint?: unknown; prompt?: unknown }): 시작갈래 {
  const { login_hint: 힌트, prompt } = query;
  return {
    ...(typeof 힌트 === 'string' && 아이디모양.test(힌트) ? { loginHint: 힌트 } : {}),
    ...(prompt === 'login' ? { prompt: 'login' as const } : {}),
  };
}

interface 묶인계정 {
  username: string;
  is_approved: boolean;
  is_active: boolean;
}

/**
 * sub 로 계정을 찾는다. 없으면 같은 username 의 **아직 안 묶인** 행에 한 번 묶고, 그것도 없으면 승인 대기 계정을 만든다.
 * 묶은 뒤로는 sub 로만 찾는다 — username 은 Auth_platform 에서 바뀌거나 다시 쓰일 수 있다 (2026-10-20 사용자)
 */
export async function 계정찾기(sub: string, username: string, displayName: string): Promise<묶인계정 | 'username'> {
  const { pool } = await import('../db/index.js');
  const 찾은것 = await pool.query<묶인계정>('SELECT username, is_approved, is_active FROM app_user WHERE auth_sub = $1', [sub]);
  // 묶인 뒤에 서버가 작성 에이전트 이름을 이 계정으로 바꿀 수 있다 — 묶을 때만 보면 그 사람이 에이전트 계정으로 들어온다
  if (찾은것.rows[0] !== undefined) return 작성계정인가(찾은것.rows[0].username) ? 'username' : 찾은것.rows[0];

  // 이 플랫폼 아이디 규칙을 못 지키는 이름과 작성 에이전트 이름은 받지 않는다 —
  // 에이전트 이름을 묶으면 Auth_platform 의 같은 이름 사용자가 에이전트 계정을 가져간다 (가입과 같은 규칙, signup.ts)
  if (!아이디모양.test(username) || 작성계정인가(username)) return 'username';

  // 기본 계정 admin · 설정에서 미리 만든 계정이 여기서 이어진다. 비밀번호는 지우지 않는다 — SSO 를 끄면 다시 쓴다
  const 묶음 = await pool.query<묶인계정>(
    'UPDATE app_user SET auth_sub = $1 WHERE username = $2 AND auth_sub IS NULL RETURNING username, is_approved, is_active',
    [sub, username],
  );
  if (묶음.rows[0] !== undefined) return 묶음.rows[0];

  // 가입과 같은 처음 상태다 — 권한 칸 없이 승인 대기. 운영자가 설정에서 수락할 때 권한을 정한다 (§3.5 「계정이 생기는 길」)
  const 새것 = await pool.query<묶인계정>(
    `INSERT INTO app_user (username, display_name, password_hash, role, perm_dashboard, is_approved, must_change_password, auth_sub)
          VALUES ($1, $2, NULL, 'member', 'none', false, false, $3)
     ON CONFLICT (username) DO NOTHING
     RETURNING username, is_approved, is_active`,
    [username, displayName.slice(0, 이름최대), sub],
  );
  // 다른 sub 가 이미 그 username 을 가졌다 (Auth_platform 에서 이름을 다시 쓴 경우 등)
  return 새것.rows[0] ?? 'username';
}

/**
 * Auth 가 알린 로그아웃을 적는다. 끊는 판정은 확인 함수가 출입증마다 한다 (identify.ts).
 * sid 면 그 Auth 세션 하나, sub 만이면 그 사람이 iat + 1초 전에 구운 출입증 전부다 (도메인/인증 §7 「back-channel 로그아웃」)
 */
async function 로그아웃적기(알림: 로그아웃알림): Promise<void> {
  const { pool } = await import('../db/index.js');
  if ('sid' in 알림) {
    // 출입증은 24시간이면 저절로 끊긴다(session.ts 출입증수명) — 그보다 오래된 행은 지킬 출입증이 없다
    await pool.query("DELETE FROM auth_revoked_sid WHERE revoked_at < now() - interval '25 hours'");
    await pool.query('INSERT INTO auth_revoked_sid (sid) VALUES ($1) ON CONFLICT DO NOTHING', [알림.sid]);
    // 끊는 출입증의 Scout 대화도 같이 지운다 (도메인/챗봇 §3.14 「대화 수명」)
    await sid대화지우기(알림.sid);
    return;
  }
  // iat 는 초로 내린 값이다 — 1초를 더해야 알림과 같은 초에 먼저 구운 출입증도 끊긴다 (Auth_platform S24 plan §1).
  // 늦게 온 옛 알림이 시각을 되돌리면 그 사이에 끊긴 출입증이 되살아난다 — 큰 쪽을 남긴다(GREATEST 는 NULL 을 건너뛴다)
  await pool.query('UPDATE app_user SET sessions_valid_after = GREATEST(sessions_valid_after, to_timestamp($2)) WHERE auth_sub = $1', [
    알림.sub,
    알림.iat + 1,
  ]);
  await 사람대화지우기(알림.sub, 알림.iat + 1);
}

// logout_token 하나(1KB 남짓)만 실려 온다
const 폼상한 = 16 * 1024;

export default async function ssoRoutes(app: FastifyInstance, opts: { sso: SSO설정 }): Promise<void> {
  const { sso } = opts;
  const 첫화면 = (결과: SSO결과) => `/?sso=${결과}`;

  app.get<{ Querystring: { next?: unknown; login_hint?: unknown; prompt?: unknown } }>('/auth/sso/start', async (req, reply) => {
    let 시작값;
    try {
      시작값 = await 시작(sso, 종류(req.query));
    } catch (err) {
      // 페이지 이동이라 500 JSON 을 내면 사람이 그 글자 화면에 갇힌다. Auth_platform 이 꺼졌을 때가 대부분이다
      req.log.warn({ err }, '[SSO] Auth_platform 에 닿지 못했다');
      return reply.redirect(첫화면('failed'));
    }
    // 왕복 값은 암호화된 출입증에 싣는다. 서버에 따로 둘 곳이 없어도 되고, 다른 브라우저가 가로채 쓰지 못한다
    req.session.set('sso', { ...시작값.왕복, next: 그래프자리(req.query.next) });
    return reply.redirect(시작값.url);
  });

  app.get<{ Querystring: { state?: unknown } }>('/auth/sso/callback', async (req, reply) => {
    const 왕복 = req.session.get('sso');
    // 이 출입증이 보낸 왕복이 아니면(뒤로 가기 · 다시 보내기로 온 옛 주소) 출입증을 건드리지 않는다 —
    // 지우면 살아 있던 로그인이 끊긴다. 들어와 있는 사람은 첫 화면으로, 아니면 다시 누르기 안내로 보낸다
    if (왕복 === undefined || req.query.state !== 왕복.state) {
      return reply.redirect(req.session.get('username') === undefined ? 첫화면('failed') : '/');
    }
    // 한 번 쓴 왕복 값은 바로 지운다 — 같은 code 로 두 번 들어오지 못하게.
    // 앞사람 출입증도 여기서 지운다 — 남겨 두면 승인 대기 · 실패로 돌아온 사람이 앞사람 화면을 본다
    for (const 칸 of ['sso', 'username', 'stamp', ...SSO칸들] as const) req.session.set(칸, undefined);

    let 사람: 받은사람;
    let 계정;
    try {
      사람 = await 교환(sso, new URL(sso.publicUrl + req.url), 왕복);
      계정 = await 계정찾기(사람.sub, 사람.username, 사람.displayName);
    } catch (err) {
      // 사람에게는 「다시 누르기」만 보인다. 원인(state 불일치 · Auth_platform 다운 · 서명 오류 · DB)은 로그에 남긴다
      req.log.warn({ err }, '[SSO] 돌아온 로그인 처리 실패');
      return reply.redirect(첫화면('failed'));
    }
    // 두 서버 시계가 어긋나거나 Auth 의 수명만 늘리면 이미 7일을 넘긴 로그인이 온다. 구워도 바로 끊기고, Auth 는 묻지 않고 되돌려 보내
    // Grafana 문과 로그인 사이를 계속 오간다. 비밀번호부터 다시 묻게 한다
    if (Auth로그인지났나(사람.authTime)) {
      return reply.redirect(`/api/auth/sso/start?${new URLSearchParams({ prompt: 'login', ...(왕복.next !== undefined && { next: 왕복.next }) })}`);
    }
    if (계정 === 'username') return reply.redirect(첫화면('username'));
    // 비활성 계정도 승인 대기와 같은 답이다 — 계정 상태를 밖으로 갈라 주지 않는다 (§7 로그인과 같은 규칙)
    if (!계정.is_approved || !계정.is_active) return reply.redirect(첫화면('pending'));

    req.session.set('username', 계정.username);
    req.session.set('method', 'sso');
    // 로그아웃 때 Auth_platform 에 내밀 id token, Auth 가 로그아웃을 알릴 때 비교할 Auth 세션과 구운 시각, 7일을 셀 Auth 로그인 시각 (§7 Auth)
    req.session.set('idToken', 사람.idToken);
    if (사람.sid !== undefined) req.session.set('authSid', 사람.sid);
    if (사람.authTime !== undefined) req.session.set('authTime', 사람.authTime);
    req.session.set('loginAt', Date.now());
    await 대화키바꾸기(req.session);
    // Grafana 에서 왔으면 그리로 돌려보낸다. 대시보드 칸이 없는 사람을 보내면 403 JSON 만 보고 멈춰서 앱 첫 화면으로 보낸다
    if (왕복.next !== undefined && (await 사용자와해시(계정.username))?.user.dashboard === 'read') return reply.redirect(왕복.next);
    return reply.redirect(첫화면('ok'));
  });

  // back-channel 로그아웃은 폼 본문으로 온다(OIDC Back-Channel Logout 1.0). 이 플러그인 안에서만 받는다 — 다른 통로는 폼을 받을 일이 없다
  app.addContentTypeParser('application/x-www-form-urlencoded', { parseAs: 'string', bodyLimit: 폼상한 }, (_req, 몸, done) => {
    done(null, Object.fromEntries(new URLSearchParams(String(몸))));
  });

  // Auth_platform 서버가 Auth 세션이 끝날 때 부른다. 사람 출입증이 없어 문이 그냥 통과시키고(gate.ts) logout_token 의 서명이 문이다
  app.post<{ Body: { logout_token?: unknown } | undefined }>('/auth/backchannel-logout', async (req, reply) => {
    reply.header('Cache-Control', 'no-store');
    const token = req.body?.logout_token;
    let 알림;
    try {
      if (typeof token !== 'string') throw new Error('logout_token 이 없다');
      알림 = await 로그아웃토큰확인(sso, token);
    } catch (err) {
      req.log.warn({ err }, '[SSO] back-channel 로그아웃 token 을 받지 않았다');
      if (err instanceof 열쇠못받음) return reply.code(503).send({ error: 'AUTH_UNREACHABLE' });
      return reply.code(400).send({ error: 'INVALID_LOGOUT_TOKEN' });
    }
    await 로그아웃적기(알림);
    return reply.code(200).send();
  });
}
