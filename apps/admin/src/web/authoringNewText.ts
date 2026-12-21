// 새 작성 요청 폼이 쓰는 파일 검사와 서버 거절 문구 — AuthoringNew.tsx 가 300줄을 넘어 뗐다 (2026-10-21 API-F1-08)

import { ApiError } from './api.js';
import type { use말, 언어 } from './i18n.js';
import { message } from './ui.js';

// 서버의 받는 종류와 같다. 값의 정본은 도메인/작성 §7 「자료」 표다. 서비스 가이드 첨부는 엑셀 · CSV 를 안 받는다(서버 받는확장자)
export const 가이드받는종류 = '.pdf,.docx,.doc,.md,.txt';
// 작성 자료는 게임 확률표 · 아이템 표 때문에 엑셀 · CSV 를 더 받는다 — 서버 작성자료확장자 (도메인/게임 §3.10 결정 3)
export const 받는종류 = `${가이드받는종류},.xlsx,.csv`;
// 정본: 도메인/작성 §7 「자료」 — 서버 assets.ts 의 파일상한과 같은 값
const 파일상한 = 20 * 1024 * 1024;
// 정본: 도메인/작성 §7 「자료」 — 파일과 피그마를 합친 수. 서버 assetStore.ts 의 자료상한과 같은 값
export const 자료상한 = 20;


/** 가이드를 처음 적는 단계에서 단추 하나가 꺼진 이유(말 키). 적은 글이 있으면 「건너뛰기」가, 없으면 「저장 후 다음」이 꺼진다 (DESIGN.md 「가이드 단계」) */
export function 가이드이유(대기: boolean, 적었나: boolean): string {
  if (대기) return '불러오는 중입니다';
  return 적었나 ? '적은 내용이 있어 건너뛸 수 없습니다. 저장하거나 칸을 비워 주세요' : '적은 내용이 없어 저장할 수 없습니다. 건너뛸 수 있습니다';
}

/**
 * 서버가 거절할 파일을 보내기 전에 거른다. 거절 이유(말 키)를 돌려준다.
 * 보낸 뒤에 걸리면 이미 만든 요청이 「준비 중」으로 남고 되살릴 길이 없다 (§7 「자료」)
 */
export function 거절사유(파일: File, 가이드 = false): string | null {
  const 점 = 파일.name.lastIndexOf('.');
  // 점이 맨 앞뿐인 이름(`.md`)은 서버의 extname 이 확장자 없음으로 읽는다. 여기서도 같게 본다
  if (점 <= 0 || !(가이드 ? 가이드받는종류 : 받는종류).split(',').includes(파일.name.slice(점).toLowerCase())) {
    return 가이드 ? '지원하지 않는 파일입니다. PDF · 워드 · md · txt 만 업로드할 수 있습니다' : '지원하지 않는 파일입니다. PDF · 워드 · 엑셀 · md · txt · csv 만 업로드할 수 있습니다';
  }
  // 서버 assets.ts 의 이름인가와 같은 규칙. `"` 를 \u0022 로 적은 것은 messages.test 의 글자 훑기가
  // 정규식 안의 따옴표를 문자열 시작으로 읽기 때문이다
  if (파일.name.includes('..') || /[\u0022/\\\u0000-\u001f\u007f]/.test(파일.name)) {
    return '파일 이름에 사용할 수 없는 문자(따옴표 · 슬래시 · ..)가 있습니다';
  }
  if (파일.size === 0) return '빈 파일은 업로드할 수 없습니다';
  if (파일.size > 파일상한) return '20MB 를 넘는 파일은 업로드할 수 없습니다';
  return null;
}

// 이 폼에서만 만나는 서버 코드. 모르면 공통 번역(message)으로 넘긴다
export const 작성오류: Record<string, string> = {
  BAD_FIGMA_URL: '피그마 주소 형식이 맞지 않습니다. 피그마 디자인 파일 링크를 입력하세요 (FigJam 은 지원하지 않습니다)',
  BAD_FILE_TYPE: '지원하지 않는 파일입니다. PDF · 워드 · 엑셀 · md · txt · csv 만 업로드할 수 있습니다',
  BAD_NAME: '파일 이름에 사용할 수 없는 문자(따옴표 · 슬래시 · ..)가 있습니다',
  TOO_MANY_ASSETS: '한 요청에 첨부할 수 있는 자료 수를 넘었습니다',
  NO_ASSETS: '첨부한 자료가 없습니다. 파일 또는 피그마 주소를 입력하세요',
  NOT_REQUESTER: '요청한 사람만 자료를 업로드할 수 있습니다',
  // 역방향 (도메인/작성 §7 AUTHOR 역방향). 화면은 계정 없는 줄을 미리 거르지 않는다 — 서버 거절을 풀어 준다.
  // 설정 메뉴가 없는 사람에게 「설정 > 서비스」는 따라갈 수 없는 길이다 — 아래 `운영자작성오류` 가 덮는다 (점검 11.3)
  BAD_ENV: '대상 서버에 테스트 계정이 없거나 실서비스 서버로 지정되어 있습니다. 관리자에게 확인을 요청하세요',
  BAD_START_URL: '시작 주소는 선택한 대상 서버와 같은 주소(도메인 · 포트)여야 합니다',
};
export const 운영자작성오류: Record<string, string> = {
  BAD_ENV: '대상 서버에 테스트 계정이 없거나 실서비스 서버로 지정되어 있습니다. 설정 › 애플리케이션에서 확인하세요',
};
// Android 앱 · 게임 대조는 계정 없이도 간다 — 막는 이유는 폰에서 켤 앱이 없거나 실서비스 서버인 것이다 (도메인/작성 §3.6 「앱 · 게임 역방향」 1)
const 앱작성오류: Record<string, string> = {
  BAD_ENV: '대상 서버에 디바이스에서 실행할 앱(앱 파일 경로 또는 업로드한 빌드)이 없거나 실서비스 서버로 지정되어 있습니다. 관리자에게 확인을 요청하세요',
};
const 운영자앱작성오류: Record<string, string> = {
  BAD_ENV: '대상 서버에 디바이스에서 실행할 앱(앱 파일 경로 또는 업로드한 빌드)이 없거나 실서비스 서버로 지정되어 있습니다. 설정 › 애플리케이션에서 확인하세요',
};

/** 새 요청 폼의 서버 코드 → 안내. 앱 표 · 운영자 표가 먼저고 없으면 공통 작성 표다. 모르면 undefined(공통 번역으로 넘긴다) */
export const 작성오류말 = (code: string, 운영자: boolean, 앱: boolean): string | undefined =>
  (앱 ? (운영자 ? 운영자앱작성오류 : 앱작성오류)[code] : undefined) ?? (운영자 ? 운영자작성오류[code] : undefined) ?? 작성오류[code];

// 피그마 토큰이 없을 때(폼 잠금 안내와 서버 거절 NO_TOKEN) · 피그마가 토큰을 안 받을 때(TOKEN)의 안내.
// 고칠 곳이 설정이라 설정 메뉴를 볼 수 있는 사람(운영자)과 그 밖이 갈린다. 뒷말이 [운영자, 그 밖] 순이다
const 토큰없음 = '피그마 토큰이 등록되지 않아 피그마 주소를 사용할 수 없습니다.';
const 토큰안내 = ['설정 › 애플리케이션에서 피그마 토큰을 등록하세요', '관리자에게 피그마 토큰 등록을 요청하세요'] as const;
const 토큰틀림 = '피그마 토큰 인증에 실패했습니다. 토큰이 잘못됐거나 만료됐거나 읽기 권한이 없습니다.';
const 토큰다시 = ['설정 › 애플리케이션에서 피그마 토큰을 다시 등록하세요', '관리자에게 피그마 토큰 재등록을 요청하세요'] as const;

/** 파일 거절 사유별로 이름을 묶는다 — 같은 사유는 한 줄로 보인다 */
export function 거절묶음(파일들: readonly File[]): Map<string, string[]> {
  const 거절 = new Map<string, string[]>();
  for (const f of 파일들) {
    const 이유 = 거절사유(f);
    if (이유 !== null) 거절.set(이유, [...(거절.get(이유) ?? []), f.name]);
  }
  return 거절;
}

/** 요청을 못 세운 이유 문장 — 413 · 피그마 거절 · 이 폼의 서버 코드 순이고, 모르면 공통 번역이다 */
export function 요청오류말(err: unknown, 운영자: boolean, 앱: boolean, t: ReturnType<typeof use말>, 언어: 언어): string {
  if (err instanceof ApiError && err.status === 413) return t('20MB 를 넘는 파일은 업로드할 수 없습니다');
  // 이유가 세 형태가 아니면(프록시가 본문을 지운 경우 등) 빈 주소를 단 파일 문장을 지어내지 않고 공통 번역으로 넘긴다
  if (err instanceof ApiError && err.code === 'FIGMA_DENIED' && /^(NO_TOKEN|TOKEN|FILE:.+)$/.test(err.message)) {
    return 피그마거절말(err.message, 운영자, t);
  }
  const 말 = err instanceof ApiError ? 작성오류말(err.code, 운영자, 앱) : undefined;
  return 말 === undefined ? message(err, 언어) : t(말);
}

/** 서버가 피그마를 못 열어 거절한 이유(`FIGMA_DENIED` 의 detail — 도메인/작성 §7 「자료」 「미리 열어 보기」)를 문장으로 */
export function 피그마거절말(까닭: string, 운영자: boolean, t: ReturnType<typeof use말>): string {
  const 칸 = 운영자 ? 0 : 1;
  if (까닭 === 'NO_TOKEN') return `${t(토큰없음)} ${t(토큰안내[칸])}`;
  if (까닭 === 'TOKEN') return `${t(토큰틀림)} ${t(토큰다시[칸])}`;
  return t('피그마 파일을 열지 못했습니다. 파일이 없거나 토큰에 열람 권한이 없습니다 ({주소})', { 주소: 까닭.replace(/^FILE:/, '') });
}

/**
 * 새 작성을 막은 번호(AUTHORING_OPEN)가 전부 진행 중인 fun QA 측정이면 그 번호들 — 측정은 [테스트 작성] 목록에 없어
 * 번호만 보여 주면 찾을 곳이 없다(2026-12-09 사용자 "테스트 작성하는게 아닌데"). 아니면 null
 */
export function 측정막힘(err: unknown, 진행측정: readonly number[]): number[] | null {
  if (!(err instanceof ApiError && err.code === 'AUTHORING_OPEN')) return null;
  const 막은 = err.message.split(',').map((x) => Number(x.trim()));
  return 막은.length > 0 && 막은.every((n) => 진행측정.includes(n)) ? 막은 : null;
}
