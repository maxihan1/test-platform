// 화면 기록 저장본 판정 검사 — 모양 · 이름 · 기록 주소 · 비교 · 서버 저장본 받기 (도메인/작성 §3.6 「★ 역방향」 · 2026-10-04 · PRD-F6-01)
import { describe, expect, it } from 'vitest';

import { type 저장항목, 비교하기, 기록주소, 받은저장본, 이름을열쇠로, 이번것들, 저장본모양, 저장이름 } from './authoring-screens-keep.js';

const 항목 = (덧: Partial<저장항목> = {}): 저장항목 => ({
  키: '로그인:일반 회원 /my', 상태: '로그인:일반 회원', 틀: '/my', 주소: 'https://s.test/my', 지문: 'a', 글자지문: 'g', 기록: 'in-0123456789ab.md', 훑은날: '2026-10-01', ...덧,
});

describe('저장본모양 — 사람 · 자식이 고친 파일을 그대로 믿지 않는다', () => {
  it('맞는 모양은 그대로', () => {
    expect(저장본모양({ 판: 1, 항목: [항목()] }).항목).toHaveLength(1);
  });

  it('틀리면 빈 저장본 · 틀린 항목만 뺀다', () => {
    expect(저장본모양('x').항목).toEqual([]);
    expect(저장본모양({ 판: 2, 항목: [항목()] }).항목).toEqual([]);
    expect(저장본모양({ 판: 1, 항목: [항목(), { 키: 1 }, 항목({ 기록: '../etc/passwd' })] }).항목).toHaveLength(1);
  });
});

describe('저장이름 — 상태 + 틀로 정해 실행마다 같다', () => {
  it('영문 소문자 · 숫자만', () => {
    expect(저장이름('로그인:일반 회원', '/my')).toMatch(/^in-[0-9a-f]{12}\.md$/);
    expect(저장이름('로그아웃', '/my')).toMatch(/^out-[0-9a-f]{12}\.md$/);
    expect(저장이름('로그인:일반 회원', '/my')).toBe(저장이름('로그인:일반 회원', '/my'));
  });

  it('역할이 다르면 이름도 다르다 (PRD-F9-30)', () => {
    expect(저장이름('로그인:관리자', '/my')).toMatch(/^in-[0-9a-f]{12}\.md$/);
    expect(저장이름('로그인:관리자', '/my')).not.toBe(저장이름('로그인:일반 회원', '/my'));
  });
});

describe('기록주소 — 기록 첫 줄 `# <크롤 주소>`', () => {
  it('읽는다', () => {
    expect(기록주소('# https://s.test/my\n## 요소\n- 버튼')).toBe('https://s.test/my');
  });

  it('없거나 주소가 아니면 null', () => {
    expect(기록주소('## 요소')).toBeNull();
    expect(기록주소('# 내 정보')).toBeNull();
    expect(기록주소('# scene:Login')).toBeNull();
  });

  it('Android 앱 화면 열쇠도 주소 자리다 — 이름표의 띄어쓰기 · 한글까지, 끝 공백은 뺀다 (APP-F2-05)', () => {
    expect(기록주소('# app:.Main/login screen \n## 요소')).toBe('app:.Main/login screen');
    expect(기록주소('# app:com.shop.MainActivity/홈')).toBe('app:com.shop.MainActivity/홈');
    expect(기록주소('# app:')).toBeNull();
  });
});

describe('비교 — 글자 지문까지 같고 30일 안이면 같음', () => {
  const 목록 = [
    { 주소: 'https://s.test/my', 상태: '로그인:일반 회원' as const, 틀: '/my', 지문: 'a', 글자지문: 'g' },
    { 주소: 'https://s.test/cart', 상태: '로그인:일반 회원' as const, 틀: '/cart', 지문: 'b', 글자지문: 'h2' },
    { 주소: 'https://s.test/new', 상태: '로그인:일반 회원' as const, 틀: '/new', 지문: 'c', 글자지문: 'k' },
  ];
  const 저장 = { 판: 1 as const, 항목: [항목(), 항목({ 키: '로그인:일반 회원 /cart', 틀: '/cart', 주소: 'https://s.test/cart', 글자지문: 'h1', 기록: 'in-c.md' }), 항목({ 키: '로그아웃 /old', 상태: '로그아웃', 틀: '/old', 기록: 'out-o.md', 훑은날: '2026-09-20' })] };

  it('같음 · 바뀜 · 새 화면 · 못 본 화면 · 가장 오래된 날수', () => {
    const r = 비교하기(목록, 저장, '2026-10-04');
    expect(r.표시.get('로그인:일반 회원 https://s.test/my')).toEqual({ 저장본: '같음', 저장기록: 'in-0123456789ab.md' });
    expect(r.표시.get('로그인:일반 회원 https://s.test/cart')).toEqual({ 저장본: '바뀜' });
    expect(r.표시.get('로그인:일반 회원 https://s.test/new')).toEqual({ 저장본: '새 화면' });
    expect(r.못본.map((x) => x.키)).toEqual(['로그아웃 /old']);
    expect(r.가장오래된).toBe(3);
  });

  it('번호로 묶인 상세(틀에 :n)는 구조 지문으로 비교한다 — 저장 때와 다른 상품을 봐도 같은 틀이다 (데모마켓 /shop/6 → /shop/1)', () => {
    const 상세 = { 주소: 'https://s.test/shop/1', 상태: '로그인:일반 회원' as const, 틀: '/shop/:n', 지문: 'a', 글자지문: '다른상품' };
    const r = 비교하기([상세], { 판: 1, 항목: [항목({ 키: '로그인:일반 회원 /shop/:n', 틀: '/shop/:n', 주소: 'https://s.test/shop/6', 지문: 'a', 글자지문: '처음상품' })] }, '2026-10-04');
    expect(r.표시.get('로그인:일반 회원 https://s.test/shop/1')).toEqual({ 저장본: '같음', 저장기록: 'in-0123456789ab.md' });
    const 구조다름 = 비교하기([{ ...상세, 지문: 'b' }], { 판: 1, 항목: [항목({ 키: '로그인:일반 회원 /shop/:n', 틀: '/shop/:n', 지문: 'a' })] }, '2026-10-04');
    expect(구조다름.표시.get('로그인:일반 회원 https://s.test/shop/1')).toEqual({ 저장본: '바뀜' });
  });

  it('앱 화면 키는 툴바 제목에 :n 이 들어도 번호 상세가 아니라 글자 지문으로 비교한다 (appium-cli 0.20.0 키에 툴바 제목이 붙는다)', () => {
    const 키 = 'app:.Main/com.x:id/wrap/Note:new';
    const 앱 = { 주소: 키, 상태: '로그인:일반 회원' as const, 틀: 키, 지문: 'a', 글자지문: '새글' };
    const r = 비교하기([앱], { 판: 1, 항목: [항목({ 키: `로그인:일반 회원 ${키}`, 틀: 키, 주소: 키, 지문: 'a', 글자지문: '옛글' })] }, '2026-10-04');
    expect(r.표시.get(`로그인:일반 회원 ${키}`)).toEqual({ 저장본: '바뀜' });
  });

  it('30일이 지난 기록은 바뀜으로 본다', () => {
    const r = 비교하기(목록.slice(0, 1), { 판: 1, 항목: [항목({ 훑은날: '2026-09-01' })] }, '2026-10-04');
    expect(r.표시.get('로그인:일반 회원 https://s.test/my')).toEqual({ 저장본: '바뀜' });
  });
});

describe('이번것들 — 기록 첫 줄 주소와 이름의 상태(out · in)로 목록과 맞춘다', () => {
  it('같은 주소가 두 상태로 있으면 따로 맞춘다 — 시작 화면 · 대조의 기획서 화면 (검사 BLOCKER)', () => {
    const 목록 = [
      { 주소: 'https://s.test/', 상태: '로그아웃' as const, 틀: '/', 지문: 'a', 글자지문: 'o' },
      { 주소: 'https://s.test/', 상태: '로그인:일반 회원' as const, 틀: '/', 지문: 'b', 글자지문: 'i' },
    ];
    const r = 이번것들(목록, [{ 이름: 'out-001.md', 글: '# https://s.test/\n로그아웃 홈' }, { 이름: 'in-005.md', 글: '# https://s.test/\n로그인 홈' }], '2026-10-04');
    expect(r.map((x) => `${x.키} ${x.글자지문} ${x.원본}`)).toEqual(['로그아웃 / o out-001.md', '로그인:일반 회원 / i in-005.md']);
  });

  it('같은 주소를 두 역할로 봤으면 기록 이름의 크롤 번호로 가른다 — 크롤 파일이 없으면 저장하지 않는다 (PRD-F9-30)', () => {
    const 목록 = [
      { 주소: 'https://s.test/board', 상태: '로그인:일반 회원' as const, 틀: '/board', 지문: 'a', 글자지문: 'm', 파일: '로그인/004.yml' },
      { 주소: 'https://s.test/board', 상태: '로그인:관리자' as const, 틀: '/board', 지문: 'b', 글자지문: 'k', 파일: '로그인/031.yml' },
    ];
    const 기록 = [{ 이름: 'in-031.md', 글: '# https://s.test/board\n관리자 게시판' }, { 이름: 'in-004.md', 글: '# https://s.test/board\n회원 게시판' }];
    expect(이번것들(목록, 기록, '2026-10-04').map((x) => `${x.키} ${x.원본}`)).toEqual(['로그인:관리자 /board in-031.md', '로그인:일반 회원 /board in-004.md']);
    expect(이번것들(목록.map(({ 파일: _, ...x }) => x), 기록, '2026-10-04')).toEqual([]);
  });

  it('맞는 것만 저장한다 — 이름이 아니라 주소로', () => {
    const 목록 = [{ 주소: 'https://s.test/my', 상태: '로그인:일반 회원' as const, 틀: '/my', 지문: 'a', 글자지문: 'g', 이름: '내 정보' }];
    const r = 이번것들(목록, [{ 이름: 'in-007.md', 글: '# https://s.test/my\n본문' }, { 이름: 'extra-1-popup.md', 글: '# https://s.test/popup\n' }, { 이름: 'x.md', 글: '내용' }], '2026-10-04');
    expect(r).toEqual([{ 키: '로그인:일반 회원 /my', 상태: '로그인:일반 회원', 틀: '/my', 주소: 'https://s.test/my', 지문: 'a', 글자지문: 'g', 기록: 저장이름('로그인:일반 회원', '/my'), 훑은날: '2026-10-04', 원본: 'in-007.md', 이름: '내 정보', 글: '# https://s.test/my\n본문' }]);
  });
});

describe('받은저장본 — 서버 화면 기록을 kept/ 저장본으로', () => {
  const 행 = (덧: Record<string, unknown> = {}) => ({
    state: '로그인:일반 회원', url: '/board/:n', name: '게시판 글', textFp: 'g', structFp: 'a', record: '# https://s.test/board/7\n본문', crawledAt: '2026-10-01T23:59:00.000Z', ...덧,
  });

  it('url 칸이 같은 틀이고 주소는 기록 첫 줄 · 훑은 날은 날짜만', () => {
    const r = 받은저장본({ screens: [행()], links: [] });
    expect(r.저장.항목).toEqual([항목({ 키: '로그인:일반 회원 /board/:n', 틀: '/board/:n', 주소: 'https://s.test/board/7', 기록: 저장이름('로그인:일반 회원', '/board/:n') })]);
    expect(r.기록들.get(저장이름('로그인:일반 회원', '/board/:n'))).toBe('# https://s.test/board/7\n본문');
  });

  it('Android 앱 화면 기록은 열쇠가 틀 · 주소 둘 다다 — 이번 크롤 목록의 같은 줄과 맞는다 (APP-F2-05)', () => {
    const 열쇠 = 'app:.Main/login screen';
    const r = 받은저장본({ screens: [행({ state: '로그아웃', url: 열쇠, record: `# ${열쇠}\n로그인 화면` })] });
    expect(r.저장.항목.map((x) => [x.키, x.틀, x.주소])).toEqual([[`로그아웃 ${열쇠}`, 열쇠, 열쇠]]);
    const 목록 = [{ 주소: 열쇠, 상태: '로그아웃' as const, 틀: 열쇠, 지문: 'a', 글자지문: 'g', 파일: '로그아웃/003.yml' }];
    expect(이번것들(목록, [{ 이름: 'out-003.md', 글: `# ${열쇠}\n로그인 화면` }], '2026-11-04').map((x) => x.키)).toEqual([`로그아웃 ${열쇠}`]);
  });

  it('다른 애플리케이션에게서 빌린 기록은 이번 크롤이 안 닿아도 못 본 화면으로 세지 않는다 (AFX-F6-01)', () => {
    const r = 받은저장본({
      screens: [
        행({ state: '로그아웃', url: '/auth/sign_in', record: '# https://s.test/auth/sign_in\n로그인' }),
        행({ state: '로그아웃', url: '/public/local', record: '# https://s.test/public/local\n공개', shared: true }),
        행({ state: '로그아웃', url: '/old', record: '# https://s.test/old\n옛 화면' }),
      ],
    });
    const 목록 = [{ 주소: 'https://s.test/auth/sign_in', 상태: '로그아웃' as const, 틀: '/auth/sign_in', 지문: 'a', 글자지문: 'g' }];
    expect(비교하기(목록, 저장본모양(JSON.parse(JSON.stringify(r.저장))), '2026-10-04').못본.map((x) => x.키)).toEqual(['로그아웃 /old']);
  });

  it('첫 줄이 주소가 아니거나 모양이 틀린 행은 뺀다 · 몸이 틀리면 빈 저장본', () => {
    expect(받은저장본({ screens: [행({ state: '로그인:관리자', url: '/admin' }), 행({ state: '로그인', url: '/old' })] }).저장.항목.map((x) => x.키)).toEqual(['로그인:관리자 /admin']);
    expect(받은저장본({ screens: [행({ record: '주소 없음' }), 행({ state: '손님' }), 행({ structFp: 7 }), 행({ url: '/' })] }).저장.항목.map((x) => x.틀)).toEqual(['/']);
    expect(받은저장본(null).저장).toEqual({ 판: 1, 항목: [] });
  });
});

describe('이름을열쇠로 — 기록 글이 가리키는 다른 기록 파일 이름은 올릴 때 열쇠가 된다', () => {
  const 열쇠 = new Map([['in-031.md', '로그인:일반 회원 /board/:n'], ['out-002.md', '로그아웃 /login']]);
  it('아는 이름만 열쇠로 바꾸고 모르는 이름 · 비슷한 글은 둔다', () => {
    const 글 = '# https://s.test/board/1\n글쓰기는 `in-031.md` 와 같은 틀 · out-002.md 로 이동 · extra-9-popup.md 는 모름 · main-in-031.mdx';
    expect(이름을열쇠로(글, 열쇠)).toBe(
      '# https://s.test/board/1\n글쓰기는 `로그인:일반 회원 /board/:n` 와 같은 틀 · 로그아웃 /login 로 이동 · extra-9-popup.md 는 모름 · main-in-031.mdx',
    );
  });
});
