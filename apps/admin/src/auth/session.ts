// 브라우저가 들고 다니는 출입증(세션)을 굽고 읽는 설정. 이 파일만 쿠키를 안다 (SPEC §3.5)

import secureSession from '@fastify/secure-session';
import type { FastifyInstance } from 'fastify';

import type { 왕복값 } from './oidc.js';

declare module '@fastify/secure-session' {
  interface SessionData {
    username: string;
    /** 비밀번호 도장 — 비밀번호가 바뀌면 옛 출입증을 끊는다 (store.ts 비밀번호도장) */
    stamp: string;
    /** 로그인 방식 — maxihan 계정(SSO)으로 구운 출입증만 `sso` 다 (identify.ts) */
    method: 'sso';
    /** SSO 로그인 때 받은 id token 원문 — 로그아웃 때 Auth_platform 에 다시 내민다 (routes.ts 로그아웃) */
    idToken: string;
    /** id token 의 sid(Auth 세션 id 해시) — Auth 가 이 세션이 끝났다고 알리면 이 출입증이 끊긴다 (identify.ts · sso.ts back-channel) */
    authSid: string;
    /** id token 의 auth_time — Auth 에 로그인한 시각(초). 여기서 7일이 지나면 출입증이 끊긴다 (identify.ts) */
    authTime: number;
    /** SSO 출입증을 구운 시각(ms). 사람 단위로 끊긴 시각(app_user.sessions_valid_after)과 비교한다 (identify.ts) */
    loginAt: number;
    /** Scout 대화 키 — 로그인(비밀번호 · SSO)이 굽는다. 대화는 이 키 + 프로젝트로 나뉘고 DB 에는 해시만 둔다 (도메인/챗봇 §3.14 「대화 수명」) */
    chatKey: string;
    /** SSO 로그인 왕복 중에만 있다 — authorize 로 보낸 state · nonce · PKCE verifier (sso.ts) */
    sso: 왕복값 & { next?: string };
  }
}

// 소금은 비밀이 아니다 — 열쇠를 늘리는 데만 쓴다. 정확히 16글자여야 한다
const 소금 = 'platform-session';

// 열쇠는 32글자를 넘어야 한다. 짧으면 부품이 기동 중에 던지므로 app.ts 가 먼저 막는다
export const 열쇠최소길이 = 32;

/** 출입증이 사는 시간(초). 구운 뒤로 칸을 고치지 않으면 이 시간 뒤 저절로 끊긴다. back-channel 로 끊긴 sid 를 이보다 조금 더 기억한다 (auth/sso.ts) */
export const 출입증수명 = 24 * 60 * 60;

/** Auth_platform 세션이 사는 시간(초). 로그인부터 7일이고 앱의 로그인은 이보다 오래 살지 않는다 (Auth_platform docs/token-policy.md §7) */
const Auth세션수명 = 7 * 24 * 60 * 60;

/** Auth 에 로그인한 지 7일이 지났나. 로그인 시각이 없는 출입증(S29 전에 구운 것)은 지나지 않은 것으로 본다 — 24시간은 따로 본다 (identify.ts) */
export const Auth로그인지났나 = (authTime: number | undefined): boolean => authTime !== undefined && Date.now() > (authTime + Auth세션수명) * 1000;

/** SSO 로그인이 굽는 칸. 비밀번호 로그인 · 새 SSO 로그인이 다 지운다 — 남으면 다른 출입증이 SSO 출입증 행세를 한다 (routes.ts · sso.ts) */
export const SSO칸들 = ['method', 'idToken', 'authSid', 'authTime', 'loginAt'] as const;

/** 바깥 주소가 https 인 설치(운영)만 secure 를 단다. http 로 여는 맥 · 로컬 설치에 달면 브라우저가 출입증을 안 받아 아무도 못 들어온다 */
export function 쿠키설정(publicUrl = process.env.PLATFORM_PUBLIC_URL ?? '') {
  // httpOnly — 화면 스크립트가 출입증을 읽지 못하게 한다
  return { path: '/', httpOnly: true, sameSite: 'lax' as const, secure: publicUrl.startsWith('https://') };
}

/** 출입증이 쓸 수 있는 이름 둘. Grafana 로 넘길 때는 둘 다 뺀다 — https 설치에도 바꾸기 전 이름이 브라우저에 남아 있다 (grafana/proxy.ts) */
export const 쿠키이름들 = ['platform_session', '__Host-platform_session'] as const;

/**
 * 출입증 쿠키 이름. https 설치만 `__Host-` 를 붙인다(secure 와 같은 조건 — 브라우저는 Secure · Path=/ · Domain 없음이어야 이 이름을 받는다).
 * 붙이면 형제 서브도메인(demo. · game.)이 같은 이름 쿠키를 덮어써 남의 출입증을 심지 못한다 (SPEC 도메인/인증 §3.5 · 2026-11-03 S26)
 */
export function 쿠키이름(publicUrl = process.env.PLATFORM_PUBLIC_URL ?? ''): (typeof 쿠키이름들)[number] {
  return 쿠키설정(publicUrl).secure ? '__Host-platform_session' : 'platform_session';
}

export function 세션등록(app: FastifyInstance, secret: string): void {
  app.register(secureSession, {
    secret,
    salt: 소금,
    cookieName: 쿠키이름(),
    expiry: 출입증수명,
    cookie: 쿠키설정(),
  });
}
