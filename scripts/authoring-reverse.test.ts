// 역방향 작성의 에이전트 쪽 순수 판정 검사 — 집을 때 재대조 · 자식 환경 · 차이 파일 · 비밀번호 원문 (도메인/작성 §3.6 「★ 역방향」)
import { describe, expect, it } from 'vitest';

import {
  type 대상,
  가림표,
  가림표케이스,
  계정섞였나,
  글모두,
  대상점검,
  대상환경,
  비밀가리기,
  사유거르기,
  올리기전검사,
  변환환경,
  산출물주소,
  역방향절,
  차이정리,
} from './authoring-reverse.js';
import { 줄프롬프트 } from './authoring-rules.js';

const 비밀 = 'Qa-pw-7731';

const 정상: 대상 = {
  env: 'qa',
  baseUrl: 'https://qa.example.com',
  startUrl: 'https://qa.example.com/orders',
  loginId: 'tester',
  loginPassword: 비밀,
};

describe('대상점검 — 집을 때 다시 대조한다', () => {
  it('target 이 없으면 정방향이라 볼 것이 없다', () => {
    expect(대상점검(undefined)).toBeNull();
  });

  it('정상이면 null', () => {
    expect(대상점검(정상)).toBeNull();
    expect(대상점검({ ...정상, startUrl: null })).toBeNull();
  });

  it('대상 서버 줄이 없어졌거나 주소가 http·https 가 아니면 사유', () => {
    expect(대상점검({ ...정상, baseUrl: null })).toContain('대상 서버');
    expect(대상점검({ ...정상, baseUrl: 'ftp://qa.example.com' })).toContain('대상 서버');
    expect(대상점검({ ...정상, baseUrl: '깨진 주소' })).toContain('대상 서버');
  });

  it('「운영 서버」로 체크된 줄이면 계정이 빠졌다가 아니라 운영 서버라고 말한다', () => {
    expect(대상점검({ ...정상, loginId: null, loginPassword: null, isProd: true })).toContain('운영 서버');
  });

  it('테스트 계정이 빠졌으면 사유', () => {
    for (const 빠짐 of [{ loginId: null }, { loginId: '' }, { loginPassword: null }, { loginPassword: '' }]) {
      expect(대상점검({ ...정상, ...빠짐 })).toContain('테스트 계정');
    }
  });

  it('비밀번호가 4자보다 짧으면 새는지 검사할 수 없어 사유', () => {
    expect(대상점검({ ...정상, loginPassword: 'abc' })).toContain('4자');
    expect(대상점검({ ...정상, loginPassword: 'abcd' })).toBeNull();
  });

  it('시작 주소 출처가 대상 서버와 어긋나면 사유', () => {
    expect(대상점검({ ...정상, startUrl: 'https://evil.example.com/' })).toContain('시작 주소');
    expect(대상점검({ ...정상, startUrl: 'http://qa.example.com/' })).toContain('시작 주소');
    expect(대상점검({ ...정상, startUrl: 'javascript:alert(1)' })).toContain('시작 주소');
  });

  it('사유 글에 아이디·비밀번호 원문이 없다', () => {
    const 사유들 = [
      대상점검({ ...정상, baseUrl: null }),
      대상점검({ ...정상, loginPassword: 'abc' }),
      대상점검({ ...정상, startUrl: 'https://evil.example.com/' }),
    ].join('\n');
    expect(사유들).not.toContain(비밀);
    expect(사유들).not.toContain('tester');
  });
});

describe('대상환경 — 계정은 자식 환경 변수로만 넘긴다', () => {
  it('다섯 칸을 TARGET_* 로, 대상 주소는 PLATFORM_BASE_URL 로도 준다', () => {
    expect(대상환경(정상)).toEqual({
      TARGET_ENV: 'qa',
      TARGET_BASE_URL: 'https://qa.example.com',
      PLATFORM_BASE_URL: 'https://qa.example.com',
      TARGET_START_URL: 'https://qa.example.com/orders',
      TARGET_LOGIN_ID: 'tester',
      TARGET_LOGIN_PASSWORD: 비밀,
    });
  });

  it('시작 주소가 없으면 키를 싣지 않는다', () => {
    expect(Object.keys(대상환경({ ...정상, startUrl: null }))).not.toContain('TARGET_START_URL');
  });

  // 14644 에서 보조의 돌려 보기 314회차가 상대 주소 goto 로 「Invalid URL」 — 명령과 Playwright 는 이 이름만 읽는다 (PRD-F14-01)
  it('돌려 보기 명령과 Playwright 가 읽는 PLATFORM_BASE_URL 에도 대상 서버 주소를 준다', () => {
    expect(대상환경(정상).PLATFORM_BASE_URL).toBe('https://qa.example.com');
  });

  it('대상 서버 주소가 없으면 PLATFORM_BASE_URL 을 빈 값으로 싣지 않는다 — 빈 값은 설정된 것처럼 보여 같은 「Invalid URL」 을 가린다', () => {
    expect(Object.keys(대상환경({ ...정상, baseUrl: null }))).not.toContain('PLATFORM_BASE_URL');
  });
});

describe('차이정리 — 자식이 쓴 차이 파일을 좁혀 받는다', () => {
  const 한줄 = { no: 'D1', kind: 'DIFFERENT', where: '기획서.docx · 3쪽', doc: '저장', screen: '확인', tcId: 'PAY-012' };

  it('파일이 없으면 빈 목록', () => {
    expect(차이정리(null)).toEqual({ diffs: [] });
  });

  it('허용한 칸만 남기고 표시는 아직 안 했다고 강제한다', () => {
    const 글 = JSON.stringify([{ ...한줄, marked: true, 딴칸: 'x', markError: '거짓' }]);
    expect(차이정리(글)).toEqual({
      diffs: [{ ...한줄, marked: false, markError: '표시는 아직 안 한다', 표시: { asset: null, anchor: null, node: null } }],
    });
  });

  it('없는 칸은 null 로 둔다', () => {
    const 결과 = 차이정리(JSON.stringify([{ no: 'D2', kind: 'SCREEN_ONLY' }]));
    expect(결과).toEqual({
      diffs: [{ no: 'D2', kind: 'SCREEN_ONLY', where: null, doc: null, screen: null, tcId: null, marked: false, markError: '표시는 아직 안 한다', 표시: { asset: null, anchor: null, node: null } }],
    });
  });

  it('JSON 이 아니거나 배열이 아니면 사유', () => {
    expect(차이정리('{ 깨짐')).toHaveProperty('사유');
    expect(차이정리('{"diffs": []}')).toHaveProperty('사유');
  });

  it('번호가 없거나 종류가 셋 밖이면 사유', () => {
    expect(차이정리(JSON.stringify([{ kind: 'DIFFERENT' }]))).toHaveProperty('사유');
    expect(차이정리(JSON.stringify([{ no: 'D1', kind: 'ODD' }]))).toHaveProperty('사유');
    expect(차이정리(JSON.stringify([null]))).toHaveProperty('사유');
  });

  it('긴 글은 자른다', () => {
    const 결과 = 차이정리(JSON.stringify([{ ...한줄, doc: 'x'.repeat(5000) }]));
    expect('diffs' in 결과 && (결과.diffs[0]?.doc ?? '').length).toBe(2000);
  });

  it('줄이 너무 많으면 사유', () => {
    const 많음 = Array.from({ length: 501 }, (_, i) => ({ no: `D${i}`, kind: 'DOC_ONLY' }));
    expect(차이정리(JSON.stringify(많음))).toHaveProperty('사유');
  });
});

describe('계정섞였나 — 올리는 글에 비밀번호 원문이 있나', () => {
  it('어느 글에든 있으면 참', () => {
    expect(계정섞였나(['케이스 본문', `로그인 ${비밀}`], [비밀])).toBe(true);
  });

  it('목록의 어느 비밀번호든 있으면 참 — 역할 계정 비밀번호도 본다', () => {
    expect(계정섞였나(['관리자 Adm-pw-77 로'], [비밀, 'Adm-pw-77'])).toBe(true);
  });

  it('없으면 거짓 · 비밀번호가 비었으면 거짓', () => {
    expect(계정섞였나(['케이스 본문'], [비밀])).toBe(false);
    expect(계정섞였나(['아무 글'], [''])).toBe(false);
    expect(계정섞였나(['아무 글'], [])).toBe(false);
  });
});

describe('비밀가리기 — 받은 자료·남은 파일에서 비밀번호를 가림표로 바꾼다', () => {
  it('원문을 전부 가림표로 바꾼다', () => {
    expect(비밀가리기('아이디 qa · 비밀번호 Pw9!x · 다시 Pw9!x', ['Pw9!x'])).toBe(`아이디 qa · 비밀번호 ${가림표} · 다시 ${가림표}`);
  });
  it('목록의 비밀번호를 전부 가린다 — 일반 회원 · 역할 계정', () => {
    expect(비밀가리기('회원 Pw9!x · 관리자 Adm-pw-77', ['Adm-pw-77', 'Pw9!x'])).toBe(`회원 ${가림표} · 관리자 ${가림표}`);
  });
  it('JSON 에 이스케이프돼 적힌 형태도 가린다', () => {
    expect(비밀가리기('{"doc":"Ab\\"c9x"}', ['Ab"c9x'])).toBe(`{"doc":"${가림표}"}`);
  });
  it('비밀이 없거나 비었으면 그대로다', () => {
    expect(비밀가리기('Pw9!x', [])).toBe('Pw9!x');
    expect(비밀가리기('Pw9!x', [''])).toBe('Pw9!x');
  });
  it('가린 글에는 원문이 남지 않는다', () => {
    expect(계정섞였나([비밀가리기('xxPw9!xPw9!xx', ['Pw9!x'])], ['Pw9!x'])).toBe(false);
  });
});

describe('가림표케이스 — 케이스에 가림표가 남으면 비밀값 자리로 고치게 거절한다', () => {
  it('spec 파일에 가림표가 있으면 이유를 낸다', () => {
    expect(가림표케이스([{ 경로: 'tests/mkt/MKT-001.spec.ts', 글: "fill('••••••')" }])).toContain('TARGET_LOGIN_PASSWORD');
  });
  it('Page Object(.page.ts)에 가림표가 있으면 이유와 그 경로를 낸다', () => {
    const 까닭 = 가림표케이스([{ 경로: 'tests/mkt/pages/login.page.ts', 글: "fill('••••••')" }]);
    expect(까닭).toContain('TARGET_LOGIN_PASSWORD');
    expect(까닭).toContain('tests/mkt/pages/login.page.ts');
  });
  it('Component(.component.ts)에 가림표가 있으면 이유와 그 경로를 낸다', () => {
    const 까닭 = 가림표케이스([{ 경로: 'tests/mkt/components/login-form.component.ts', 글: "fill('••••••')" }]);
    expect(까닭).toContain('TARGET_LOGIN_PASSWORD');
    expect(까닭).toContain('tests/mkt/components/login-form.component.ts');
  });
  it('Helper(.helper.ts)에 가림표가 있으면 이유와 그 경로를 낸다', () => {
    const 까닭 = 가림표케이스([{ 경로: 'tests/mkt/helpers/login.helper.ts', 글: "fill('••••••')" }]);
    expect(까닭).toContain('TARGET_LOGIN_PASSWORD');
    expect(까닭).toContain('tests/mkt/helpers/login.helper.ts');
  });
  it('표(md)가 기획서 문장을 옮긴 가림표는 괜찮다', () => {
    expect(가림표케이스([{ 경로: 'docs/cases/MKT.md', 글: '비밀번호 •••••• 로 로그인' }])).toBeNull();
  });
  it('가림표가 없으면 null', () => {
    expect(가림표케이스([{ 경로: 'tests/mkt/MKT-001.spec.ts', 글: 'fill(params.password)' }])).toBeNull();
  });
});

describe('올리기전검사 — 올리기 전에 모은 글 전부를 본다', () => {
  it('케이스 · PR 본문 · 차이 파일 중 하나라도 비밀번호가 있으면 사유 — 값은 싣지 않는다', () => {
    for (const 자리 of ['케이스', 'PR본문', '차이'] as const) {
      const 글들 = { 케이스: ['a'], PR본문: 'b', 차이: 'c', [자리]: 자리 === '케이스' ? [비밀] : 비밀 };
      const 사유 = 올리기전검사(글들, [비밀]);
      expect(사유, 자리).toContain('비밀번호');
      expect(사유).not.toContain(비밀);
    }
  });

  it('깨끗하면 null', () => {
    expect(올리기전검사({ 케이스: ['a'], PR본문: 'b', 차이: null }, [비밀])).toBeNull();
  });

  it('역할 계정 비밀번호만 든 케이스도 막는다', () => {
    expect(올리기전검사({ 케이스: ['관리자 Adm-pw-77'], PR본문: 'b', 차이: null }, ['Adm-pw-77', 비밀])).toContain('비밀번호');
  });
});

describe('사유거르기 — 실패 사유에 원문이 섞이면 고정 글로 바꾼다', () => {
  it('섞였으면 고정 글', () => {
    expect(사유거르기(`claude 를 못 띄웠다: ${비밀}`, [비밀])).not.toContain(비밀);
    expect(사유거르기('관리자 Adm-pw-77 로 실패', ['Adm-pw-77', 비밀])).not.toContain('Adm-pw-77');
  });

  it('안 섞였으면 그대로', () => {
    expect(사유거르기('push 가 실패했다', [비밀])).toBe('push 가 실패했다');
  });
});

describe('변환환경 — pandoc 에 부모의 비밀을 물려주지 않는다', () => {
  it('부모 칸은 전부 지우고 PATH 와 준 자리만 남긴다', () => {
    const 부모 = { PATH: '/opt/homebrew/bin:/usr/bin', AUTHORING_AGENT_TOKEN: 'tpa_x', GH_TOKEN: 'ghp_x', HOME: '/Users/me' };
    expect(변환환경(부모, { HOME: '/w/집', TMPDIR: '/w/임시' })).toEqual({
      PATH: '/opt/homebrew/bin:/usr/bin',
      AUTHORING_AGENT_TOKEN: undefined,
      GH_TOKEN: undefined,
      HOME: '/w/집',
      TMPDIR: '/w/임시',
    });
  });

  it('부모에 PATH 가 없으면 기본 PATH', () => {
    expect(변환환경({}, { HOME: '/h', TMPDIR: '/t' }).PATH).toBe('/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin');
  });
});

describe('산출물주소 — outputs 통로 주소를 만든다', () => {
  it('이름·역할·서비스를 퍼센트 인코딩한다 — 이름에 & 가 있어도 다른 칸으로 새지 않는다', () => {
    expect(산출물주소(12, 'PAY&x', '역기획서 & 확인.docx', 'REVERSE_SPEC')).toBe(
      '/api/authoring/requests/12/outputs?service=PAY%26x&name=%EC%97%AD%EA%B8%B0%ED%9A%8D%EC%84%9C%20%26%20%ED%99%95%EC%9D%B8.docx&role=REVERSE_SPEC',
    );
  });

  it('표시 사본은 원본 번호를 싣는다', () => {
    expect(산출물주소(12, 'PAY', 'a.docx', 'MARKED', 5)).toBe('/api/authoring/requests/12/outputs?service=PAY&name=a.docx&role=MARKED&source=5');
  });
});

describe('글모두 — 되읽은 문서 구조에서 글을 전부 모은다', () => {
  it('링크 주소와 문서 정보까지 모은다 — 본문 글자만 보면 거기 숨긴 원문을 놓친다', () => {
    const 구조 = {
      meta: { title: { t: 'MetaInlines', c: [{ t: 'Str', c: 'Qa-pw-7731' }] } },
      blocks: [{ t: 'Para', c: [{ t: 'Link', c: [['', [], []], [{ t: 'Str', c: '보기' }], ['https://x/?q=Qa-pw-7731', '']] }] }],
    };
    const 글 = 글모두(구조);
    expect(글.filter((g) => g.includes('Qa-pw-7731'))).toHaveLength(2);
  });

  it('숫자·참거짓·null 은 건너뛴다', () => {
    expect(글모두({ a: 1, b: [true, null, '글'] })).toEqual(['글']);
  });
});

describe('차이정리 뒤 검사 — 따옴표·역슬래시가 든 비밀번호도 푼 값에서 찾는다', () => {
  it('JSON 이스케이프로 날 글자에서는 안 보여도 푼 값에서는 보인다', () => {
    const 비밀따옴 = 'ab"cd\\ef';
    const 날글 = JSON.stringify([{ no: 'D1', kind: 'DIFFERENT', doc: `비밀 ${비밀따옴}` }]);
    expect(계정섞였나([날글], [비밀따옴])).toBe(false);
    const 정리 = 차이정리(날글);
    expect('diffs' in 정리 && 계정섞였나(글모두(정리.diffs), [비밀따옴])).toBe(true);
  });
});

describe('줄프롬프트 역방향 절 — 계정 값 없이 자리만 준다', () => {
  it('역방향 요청은 역방향 절을 싣되 계정 값은 싣지 않는다 — 자식 환경 변수 이름만', () => {
    const 것 = {
      id: 9,
      kind: 'AUTHOR' as const,
      target: { env: 'qa', baseUrl: 'https://qa.x.com', startUrl: null, loginId: 'tester', loginPassword: 'Qa-pw-7731' },
    };
    const 글 = 줄프롬프트(것, 'PAY', [], undefined, { 화면만: false, 산출물폴더: '/w/9/자료/out' });
    expect(글).toContain('역방향');
    expect(글).toContain('실제 화면과 대조');
    expect(글).toContain('TARGET_LOGIN_PASSWORD');
    expect(글).toContain('/w/9/자료/out');
    expect(글).toContain('작성 요청 9');
    expect(글).not.toContain('Qa-pw-7731');
    expect(글).not.toContain('tester');
  });

  it('역할 계정은 PLATFORM_ACCOUNTS 로 받고 없으면 계정 미등록으로 적으라고 알린다 — 역할 계정 값은 싣지 않는다', () => {
    const 것 = {
      id: 9,
      kind: 'AUTHOR' as const,
      target: { env: 'qa', baseUrl: 'https://qa.x.com', startUrl: null, loginId: 'tester', loginPassword: 'Qa-pw-7731' },
      accounts: [{ env: 'qa', baseUrl: 'https://qa.x.com', role: '관리자', loginId: 'admin01', loginPassword: 'Adm-pw-77' }],
    };
    const 글 = 줄프롬프트(것, 'PAY', [], undefined, { 화면만: false, 산출물폴더: '/w/9/자료/out' });
    expect(글).toContain('PLATFORM_ACCOUNTS');
    expect(글).toContain("account: '<역할>'");
    expect(글).toContain('계정 미등록');
    expect(글).not.toContain('Adm-pw-77');
    expect(글).not.toContain('admin01');
  });

  it('재실행 · 이어받기도 역방향 절의 요청 번호는 뿌리(맨 처음) 번호다 (§7 「실행 기록」)', () => {
    const 글 = 줄프롬프트({ id: 12, kind: 'RERUN', sourceId: 5 }, 'PAY', [], undefined, { 화면만: false, 산출물폴더: '/w/out' });
    expect(글).toContain('작성 요청 5 이다');
  });

  it('화면만이면 기획서가 없다고 적고 빈 기획서 절을 싣지 않는다', () => {
    const 글 = 줄프롬프트({ id: 9, kind: 'AUTHOR' }, 'PAY', [], undefined, { 화면만: true, 산출물폴더: '/w/out' });
    expect(글).toContain('화면만');
    expect(글).toContain('표준 기획서(항목 전부 확인 필요)로 옮기고');
    expect(글).not.toContain('reverse-spec.md');
    expect(글).not.toContain('--- 기획서 ---');
  });

  it('크롤 명령은 8분으로 돈다 — 크롤러 10분이 명령 한 번 한도 10분과 같아 목록을 쓰기 전에 끊겼다 (14670 · PRD-F14-10)', () => {
    for (const 화면만 of [false, true]) {
      const 크롤 = 역방향절({ 화면만, 산출물폴더: '/w/out', 요청번호: 9 }).find((l) => l.includes('authoring-crawl.ts'));
      expect(크롤).toContain('--minutes 8');
    }
  });

  it('화면만일 때만 크롤러에 --probe(넣어 보기 · 저장 해 보기)를 준다 — 기획서가 있는 대조는 규칙을 기획서에서 가져온다', () => {
    const 명령 = (화면만: boolean) => 역방향절({ 화면만, 산출물폴더: '/w/out', 요청번호: 9 }).find((l) => l.includes('authoring-crawl.ts'));
    expect(명령(true)).toContain(' --probe ');
    expect(명령(false)).not.toContain('--probe');
  });

  it('역방향이 아니면 역방향 절이 없다', () => {
    const 글 = 줄프롬프트({ id: 3, kind: 'AUTHOR', specText: '본문' }, 'TODO', []);
    expect(글).not.toContain('역방향');
    expect(글).not.toContain('TARGET_');
  });
});

describe('줄프롬프트 이어하기 절 — 멈춘 자리부터 이어간다', () => {
  it('이어받았으면 멈춘 요청 번호 · 이유 · 따를 참고 파일을 싣는다', () => {
    const 글 = 줄프롬프트({ id: 12, kind: 'RERUN', specText: '본문' }, 'PAY', [], undefined, undefined, {
      번호: 9,
      이유: 'REJECTED',
      까닭: '올릴 것에 테스트 계정 비밀번호가 들어 있다 — 올리지 않는다',
    });
    expect(글).toContain('--- 이어하기 ---');
    expect(글).toContain('작성 요청 9');
    expect(글).toContain('올리기 거절');
    expect(글).toContain('올릴 것에 테스트 계정 비밀번호가 들어 있다');
    expect(글).toContain('references/resume.md');
  });

  it('이유가 없는 중단은 이유만 싣는다', () => {
    const 글 = 줄프롬프트({ id: 12, kind: 'RERUN', specText: '본문' }, 'PAY', [], undefined, undefined, {
      번호: 9,
      이유: 'TIMEOUT',
      까닭: null,
    });
    expect(글).toContain('시간초과');
  });

  it('이어받지 않았으면 이어하기 절이 없다', () => {
    expect(줄프롬프트({ id: 3, kind: 'AUTHOR', specText: '본문' }, 'PAY', [])).not.toContain('이어하기');
  });
});
