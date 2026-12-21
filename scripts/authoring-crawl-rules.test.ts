// 화면 크롤러 판정 검사 — 따라갈 주소 · 같은 틀 · 지문 · 목록 · 로그인 풀림 (도메인/작성 §3.6 「★ 역방향」 · 2026-10-04)
import { describe, expect, it } from 'vitest';

import { 걸러진이유, 글자지문, 덮은틀읽기, 덮음인가, 케이스지도읽기, 크롤역할들, 틀닿나, 틀케이스, 둘째장볼까, 로그인풀렸나, 목록고르기, 부모키, 빼는주소인가, 뺄경로읽기, 연결모으기, 주소고르기, 주소틀, 지문, 틀키 } from './authoring-crawl-rules.js';

describe('주소틀 — 화면 파일의 화면 주소를 크롤러 같은 틀로 (PRD-F6-03)', () => {
  it('경로 · 절대 주소 모두 크롤러와 같은 틀이 된다', () => {
    expect(주소틀('/board/12')).toBe('/board/:n');
    expect(주소틀('https://site.test/board/7?page=2')).toBe(틀키('https://site.test/board/3'));
    expect(주소틀('/cart')).toBe('/cart');
    expect(주소틀('/list?modal=login')).toBe('/list?modal=login');
  });
  it('주소로 못 읽으면 null', () => {
    expect(주소틀('http://')).toBeNull();
  });
  it('앱 · 게임 화면 열쇠는 글자 그대로다 — 앞머리 · 한글 · 띄어쓰기가 안 바뀌어 화면 기록 열쇠와 닿는다 (APP-F2-05)', () => {
    expect(주소틀('app:.Main/login screen')).toBe('app:.Main/login screen');
    expect(주소틀('app:com.shop.MainActivity/홈')).toBe('app:com.shop.MainActivity/홈');
    expect(주소틀('game:Main/Canvas/Btn')).toBe('game:Main/Canvas/Btn');
    expect(틀닿나('app:.Main/홈', new Set([주소틀('app:.Main/홈')!]))).toBe(true);
  });
  it('앱 · 게임 열쇠는 글자가 같을 때만 닿는다 — 이름표의 물음표를 인자로 읽지 않는다 (APP-F2-05 리뷰)', () => {
    expect(틀닿나('app:.Main/탈퇴하시겠어요?', new Set(['app:.Main/탈퇴하시겠어요']))).toBe(false);
    expect(틀케이스('app:.Main/탈퇴하시겠어요?', new Map([['app:.Main/탈퇴하시겠어요', ['SHOP-001']]]))).toBeUndefined();
    expect(틀닿나('/shop?category=outer', new Set(['/shop']))).toBe(true);
  });
  it('화면 파일의 이름 마디(`:id`)도 크롤러처럼 `:n` 이다 (PRD-F9-04)', () => {
    expect(주소틀('/board/:id')).toBe('/board/:n');
    expect(주소틀('/my/orders/:orderId/items')).toBe('/my/orders/:n/items');
    expect(주소틀('/#/board/:id')).toBe('/#/board/:n');
    expect(주소틀('/bbs/board.php?bo_table=free&wr_id=:id')).toBe(틀키('https://site.test/bbs/board.php?bo_table=free&wr_id=12'));
  });
});

describe('틀닿나 · 틀케이스 — 크롤러 같은 틀이 화면 파일 틀에 닿나 (PRD-F9-04)', () => {
  it('인자 없는 화면 파일 주소는 같은 경로의 인자 붙은 틀도 덮는다 — 인자 있는 주소는 그 값만', () => {
    expect(틀닿나('/board?category=자유', new Set(['/board']))).toBe(true);
    expect(틀닿나('/checkout?items=1,2', new Set(['/checkout']))).toBe(true);
    expect(틀닿나('/#/shop?category=outer', new Set(['/#/shop']))).toBe(true);
    expect(틀닿나('/bbs/board.php?bo_table=qna', new Set(['/bbs/board.php?bo_table=notice']))).toBe(false);
    expect(틀닿나('/bbs/board.php?bo_table=notice', new Set(['/bbs/board.php?bo_table=notice']))).toBe(true);
    expect(틀닿나('/board/:n', new Set(['/board']))).toBe(false);
  });

  it('인자로 화면을 가르는 입구(뿌리 · 스크립트 파일)는 인자 뺀 주소가 덮지 않는다', () => {
    expect(틀닿나('/?page_id=5', new Set(['/']))).toBe(false);
    expect(틀닿나('/#/?tab=x', new Set(['/#/']))).toBe(false);
    expect(틀닿나('/index.php?route=product/category', new Set(['/index.php']))).toBe(false);
    expect(틀닿나('/bbs/board.php?bo_table=free', new Set(['/bbs/board.php']))).toBe(false);
    expect(틀닿나('/', new Set(['/']))).toBe(true);
  });

  it('구조가 다른 둘째 장은 같은 틀일 때만 닿는다', () => {
    expect(틀닿나('/board?board_no=:n (구조 다름)', new Set(['/board']))).toBe(false);
    expect(틀닿나('/board?board_no=:n (구조 다름)', new Set(['/board?board_no=:n (구조 다름)']))).toBe(true);
  });

  it('틀케이스 — 같은 틀과 인자 뺀 틀의 케이스를 합친다', () => {
    const 지도 = new Map([['/shop', ['MKT-FN-002']], ['/shop?category=outer', ['MKT-FN-001', 'MKT-FN-002']]]);
    expect(틀케이스('/shop?category=outer', 지도)).toEqual(['MKT-FN-001', 'MKT-FN-002']);
    expect(틀케이스('/shop?category=top', 지도)).toEqual(['MKT-FN-002']);
    expect(틀케이스('/cart', 지도)).toBeUndefined();
    expect(틀케이스('/cart', null)).toBeUndefined();
  });
});

describe('덮은틀읽기 · 덮음인가 — 크롤러 --covered 로 목록 줄에 덮음을 단다 (PRD-F6-03)', () => {
  it('같은 틀 문자열의 JSON 배열만 받는다 — 틀린 모양 · 깨진 글은 null(없는 것으로)', () => {
    expect(덮은틀읽기('["/board/:n","/cart"]')).toEqual(new Set(['/board/:n', '/cart']));
    expect(덮은틀읽기('[]')).toEqual(new Set());
    expect(덮은틀읽기('["/a",1]')).toBeNull();
    expect(덮은틀읽기('{"a":1}')).toBeNull();
    expect(덮은틀읽기('깨짐')).toBeNull();
  });

  it('틀이 집합에 있으면 덮음 — 집합이 없으면 늘 아니다', () => {
    const 덮은 = new Set(['/board/:n']);
    expect(덮음인가(틀키('https://site.test/board/3'), 덮은)).toBe(true);
    expect(덮음인가('/cart', 덮은)).toBe(false);
    expect(덮음인가('/board/:n', null)).toBe(false);
  });

  it('인자 없는 화면 파일 주소는 인자 붙은 목록 줄도 덮는다 (PRD-F9-04)', () => {
    expect(덮음인가('/board?category=자유', new Set(['/board']))).toBe(true);
  });
});

describe('케이스지도읽기 — 크롤러 --cases 로 저장본이 바뀐 줄에 케이스를 단다 (PRD-F6-04)', () => {
  it('같은 틀 → tcId 문자열 배열의 JSON 객체만 받는다 — 틀린 모양 · 깨진 글은 null(없는 것으로)', () => {
    expect(케이스지도읽기('{"/cart":["MKT-FN-001","MKT-FN-002"],"/":[]}')).toEqual(new Map([['/cart', ['MKT-FN-001', 'MKT-FN-002']], ['/', []]]));
    expect(케이스지도읽기('{}')).toEqual(new Map());
    expect(케이스지도읽기('{"/cart":["MKT-FN-001",1]}')).toBeNull();
    expect(케이스지도읽기('{"/cart":"MKT-FN-001"}')).toBeNull();
    expect(케이스지도읽기('["/cart"]')).toBeNull();
    expect(케이스지도읽기('null')).toBeNull();
    expect(케이스지도읽기('깨짐')).toBeNull();
  });
});

const 기준 = 'https://site.test/main';

describe('주소고르기 — 링크 이동만으로 상태가 바뀌는 곳은 따라가지 않는다', () => {
  it('같은 출처 링크는 절대 주소로, # 은 뗀다', () => {
    expect(주소고르기('/about/intro#top', '소개', 기준)).toBe('https://site.test/about/intro');
  });

  it('다른 출처 · javascript · mailto · tel 은 버린다', () => {
    expect(주소고르기('https://other.test/a', '밖', 기준)).toBeNull();
    expect(주소고르기('javascript:void(0)', '열기', 기준)).toBeNull();
    expect(주소고르기('mailto:a@b.c', '메일', 기준)).toBeNull();
    expect(주소고르기('tel:010', '전화', 기준)).toBeNull();
  });

  it('해시 라우트(#/ · #!)는 화면으로 본다', () => {
    expect(주소고르기('#/products', '상품', 기준)).toBe('https://site.test/main#/products');
    expect(주소고르기('#!/cart', '장바구니', 기준)).toBe('https://site.test/main#!/cart');
  });

  it('내려받기 확장자는 버린다', () => {
    expect(주소고르기('/files/guide.pdf', '안내', 기준)).toBeNull();
    expect(주소고르기('/f/공고문.hwp', '공고문', 기준)).toBeNull();
  });

  it('링크 글자가 상태를 바꾸면 주소가 멀쩡해도 버린다 (검토 BLOCKER — /member/out.php 가 로그아웃이었다)', () => {
    expect(주소고르기('/member/out.php', '로그아웃', 기준)).toBeNull();
    expect(주소고르기('/my/leave', '회원탈퇴', 기준)).toBeNull();
    expect(주소고르기('/goods/9', '장바구니 담기', 기준)).toBeNull();
    expect(주소고르기('/x', 'Sign out', 기준)).toBeNull();
  });

  it('주소의 동작 낱말 · 동작 인자도 버린다', () => {
    for (const 주소 of ['/logout', '/auth/sign-out', '/cart/add?id=3', '/board/del/4', '/post/remove', '/order/cancel', '/like/7', '/a?act=del', '/a?action=save', '/download?id=1']) {
      expect(주소고르기(주소, '', 기준), 주소).toBeNull();
    }
  });

  it('운영 데이터를 바꾸는 게시판 · 쇼핑몰 · 전자정부 형태도 버린다 (검사 BLOCKER — 그누보드 추천 · 영카트 찜 · actionLogout.do)', () => {
    for (const 주소 of ['/bbs/good.php?bo_table=free&wr_id=3&good=good', '/shop/wishupdate.php?it_id=9', '/logoutProc.do', '/actionLogout.do', '/bbs/delete.php?w=d&wr_id=1', '/bbs/board.php?w=d&wr_id=1']) {
      expect(주소고르기(주소, '', 기준), 주소).toBeNull();
    }
    for (const 글자 of ['추천', '로그오프', '구독 해지', '좋아요']) expect(주소고르기('/x', 글자, 기준), 글자).toBeNull();
  });

  it('위험 글자는 짧은 버튼 글자에만 — 글 제목에 「추천」이 든 게시글은 따라간다 (데모마켓 실측)', () => {
    expect(주소고르기('/board/9', '가을 산책 코스 추천 1', 기준)).toBe('https://site.test/board/9');
  });

  it('보기 · 목록 동작 인자는 따라간다 — XE · 게시판', () => {
    expect(주소고르기('/?act=dispMemberLoginForm', '로그인', 기준)).toBe('https://site.test/?act=dispMemberLoginForm');
    expect(주소고르기('/bbs?mode=list', '목록', 기준)).toBe('https://site.test/bbs?mode=list');
  });

  it('EUC-KR 처럼 풀 수 없는 경로에서도 죽지 않는다', () => {
    expect(주소고르기('/%C7%D1%B1%DB', '한글', 기준)).toBe('https://site.test/%C7%D1%B1%DB');
  });

  it('왜 버렸는지 돌려준다 — 걸러진 수를 요약에 싣는다', () => {
    expect(걸러진이유('/member/out.php', '로그아웃', 기준)).toBe('위험 글자');
    expect(걸러진이유('/cart/add?id=3', '', 기준)).toBe('동작 낱말');
    expect(걸러진이유('https://other.test/', '', 기준)).toBeNull();
  });

  it('동작 낱말이 다른 단어의 일부면 따라간다', () => {
    expect(주소고르기('/address', '주소록', 기준)).toBe('https://site.test/address');
    expect(주소고르기('/about/outline', '개요', 기준)).toBe('https://site.test/about/outline');
  });
});

describe('틀키 — 숫자와 쪽 번호만 같은 틀로 묶는다 (검토 BLOCKER — ?modal= 로 화면을 가르는 사이트)', () => {
  it('숫자 마디 · 숫자 값만 다른 주소는 같은 틀', () => {
    expect(틀키('https://site.test/board/123')).toBe(틀키('https://site.test/board/456'));
    expect(틀키('https://site.test/my/orders/DM20261002-0001')).toBe(틀키('https://site.test/my/orders/DM20260924-0002'));
    expect(틀키('https://site.test/about/intro')).not.toBe(틀키('https://site.test/about/world'));
    expect(틀키('https://site.test/policy/privacy-2024')).not.toBe(틀키('https://site.test/policy/terms-2025'));
    expect(틀키('https://site.test/view?wr_id=3&bo_table=notice')).toBe(틀키('https://site.test/view?bo_table=notice&wr_id=9'));
  });

  it('쪽 번호 · 정렬 · 돌아갈 주소 인자는 빼고 묶는다', () => {
    expect(틀키('https://site.test/list?page=2&sort=new')).toBe(틀키('https://site.test/list'));
    expect(틀키('https://site.test/login?next=%2Fboard%2F9')).toBe(틀키('https://site.test/login'));
    expect(틀키('https://site.test/login?returnUrl=/my')).toBe(틀키('https://site.test/login'));
  });

  it('글자 값으로 화면을 가르는 인자는 다른 틀이다', () => {
    expect(틀키('https://site.test/?modal=login')).not.toBe(틀키('https://site.test/?modal=find-password'));
    expect(틀키('https://site.test/bbs?bo_table=notice')).not.toBe(틀키('https://site.test/bbs?bo_table=qna'));
  });

  it('해시 라우트도 경로로 본다', () => {
    expect(틀키('https://site.test/#/products/12')).toBe(틀키('https://site.test/#/products/34'));
    expect(틀키('https://site.test/#/products')).not.toBe(틀키('https://site.test/#/cart'));
  });
});

describe('둘째장볼까 — 숫자 값 인자로 화면을 가르는 틀만 둘째 장을 비교한다', () => {
  it('인자 숫자 값이면 본다, 경로 숫자(글 상세)면 안 본다', () => {
    expect(둘째장볼까(틀키('https://site.test/bbs?board_no=1'))).toBe(true);
    expect(둘째장볼까(틀키('https://site.test/board/12'))).toBe(false);
  });
});

describe('부모키 — 숫자가 아닌 상세(슬러그)가 장수를 다 먹지 않게', () => {
  it('마지막 마디를 뺀 경로', () => {
    expect(부모키('https://site.test/product/blue-shirt')).toBe(부모키('https://site.test/product/red-hat'));
    expect(부모키('https://site.test/product/blue-shirt')).not.toBe(부모키('https://site.test/news/a'));
  });

  it('최상위 화면은 상한을 안 둔다(null) — 데모마켓 실측에서 /signup · /cart 가 9번째라 잘렸다', () => {
    expect(부모키('https://site.test/signup')).toBeNull();
    expect(부모키('https://site.test/')).toBeNull();
  });
});

describe('지문 — 구조만 본다(글자 · 숫자는 뺀다)', () => {
  it('글 제목 · 숫자만 다른 같은 구조는 같은 값 — 게시판 글 둘', () => {
    expect(지문('- heading "가을 산책" [level=1]\n- link "3"')).toBe(지문('- heading  "겨울 등산" [level=1]\n- link "7"'));
  });

  it('요소가 다르면 다른 값 — ?tab=1 과 ?tab=2', () => {
    expect(지문('- heading "공지"\n- list')).not.toBe(지문('- heading "공지"\n- textbox "검색"'));
  });
});

describe('글자지문 — 크롤 파일 전체 · 숫자만 0 (2026-10-04 · 저장 기록을 그대로 쓸지 가른다)', () => {
  it('본문 숫자만 다르면 같고, 글자 · 입력칸 머리(숫자 포함)가 다르면 다르다', () => {
    expect(글자지문('# 입력칸: text 아이디 · 최대 20자\n- heading "공지 12"')).toBe(글자지문('# 입력칸: text 아이디 · 최대 20자\n- heading "공지 99"'));
    expect(글자지문('# 입력칸: text 아이디 · 최대 20자\n- x')).not.toBe(글자지문('# 입력칸: text 아이디 · 최대 30자\n- x'));
    expect(글자지문('- heading "공지"')).not.toBe(글자지문('- heading "FAQ"'));
    expect(글자지문('# 입력칸: text 아이디 · 필수\n- x')).not.toBe(글자지문('# 입력칸: text 아이디\n- x'));
  });
});

describe('목록고르기 — 로그아웃 · 로그인에 다 있으면 로그인 쪽만, 시작 화면만 둘 다', () => {
  const 회원 = '로그인:일반 회원' as const;
  const 관리자 = '로그인:관리자' as const;
  const 항목 = (상태: '로그아웃' | typeof 회원 | typeof 관리자, 틀: string, 시작 = false) => ({ 상태, 틀, 주소: `https://site.test${틀}`, 이름: 틀, 파일: `x/${틀}.yml`, 시작 });

  it('고른다', () => {
    const 목록 = 목록고르기([항목('로그아웃', '/', true), 항목(회원, '/', true), 항목('로그아웃', '/login'), 항목('로그아웃', '/about'), 항목(회원, '/about'), 항목(회원, '/my')]);
    expect(목록.map((x) => `${x.상태} ${x.틀}`)).toEqual(['로그아웃 /', `${회원} /`, '로그아웃 /login', `${회원} /about`, `${회원} /my`]);
  });

  it('역할끼리는 안 줄인다 — 관리자에게만 보이는 버튼이 있다 · 로그아웃 쪽은 어느 역할이 봤어도 빠진다 (PRD-F9-30)', () => {
    const 목록 = 목록고르기([항목('로그아웃', '/board'), 항목(회원, '/board'), 항목(관리자, '/board'), 항목('로그아웃', '/notice'), 항목(관리자, '/notice')]);
    expect(목록.map((x) => `${x.상태} ${x.틀}`)).toEqual([`${회원} /board`, `${관리자} /board`, `${관리자} /notice`]);
  });
});

describe('연결모으기 — 화면 연결을 목록에 남은 화면으로 (PRD-F6-02)', () => {
  it('로그아웃 · 로그인에 다 있는 틀은 로그인 쪽만 남으므로 로그아웃 때 본 연결도 그 틀의 첫 로그인 화면에 합친다 — 홈 → 로그인 · 가입', () => {
    const 로그아웃홈 = { 상태: '로그아웃' as const, 틀: '/' };
    const 로그인홈 = { 상태: '로그인:일반 회원' as const, 틀: '/' };
    const 관리자홈 = { 상태: '로그인:관리자' as const, 틀: '/' };
    const 로그아웃가입 = { 상태: '로그아웃' as const, 틀: '/join' };
    const 연결 = new Map([
      [0, new Map([['/login 링크', { to: '/login', via: '링크 「로그인」' }], ['/cart 링크', { to: '/cart', via: '링크 「장바구니」' }]])],
      [1, new Map([['/cart 링크', { to: '/cart', via: '링크 「장바구니」' }], ['/my 링크', { to: '/my', via: '링크 「내 정보」' }]])],
      [2, new Map([['/ 링크', { to: '/', via: '링크 「홈」' }]])],
      [3, new Map([['/admin 링크', { to: '/admin', via: '링크 「관리」' }]])],
    ]);
    expect(연결모으기([로그아웃홈, 로그인홈, 로그아웃가입, 관리자홈], 연결, [로그인홈, 관리자홈, 로그아웃가입])).toEqual([
      { 상태: '로그인:일반 회원', 틀: '/', 연결: [{ to: '/login', via: '링크 「로그인」' }, { to: '/cart', via: '링크 「장바구니」' }, { to: '/my', via: '링크 「내 정보」' }] },
      { 상태: '로그인:관리자', 틀: '/', 연결: [{ to: '/admin', via: '링크 「관리」' }] },
      { 상태: '로그아웃', 틀: '/join', 연결: [{ to: '/', via: '링크 「홈」' }] },
    ]);
  });

  it('목록에 같은 틀이 없는 화면(로그인 풀림으로 빠진 것)의 연결은 버린다', () => {
    const 풀림 = { 상태: '로그인:일반 회원' as const, 틀: '/my/edit' };
    expect(연결모으기([풀림], new Map([[0, new Map([['/ 링크', { to: '/', via: '링크 「홈」' }]])]]), [])).toEqual([]);
  });
});

describe('크롤역할들 — 크롤러가 로그인해 훑을 역할 (PRD-F9-30)', () => {
  const 출처 = 'https://site.test';
  it('일반 회원부터 · 계정 줄의 역할을 차례로 · 같은 역할은 한 번', () => {
    const 계정 = JSON.stringify([
      { baseUrl: 'https://site.test', role: '관리자', loginId: 'a', loginPassword: 'p' },
      { baseUrl: 'https://site.test/', role: '일반 회원', loginId: 'b', loginPassword: 'q' },
      { baseUrl: 'https://site.test/shop', role: '판매자', loginId: 'c', loginPassword: 'r' },
      { baseUrl: 'https://site.test', role: '관리자', loginId: 'd', loginPassword: 's' },
    ]);
    expect(크롤역할들(계정, 출처)).toEqual(['일반 회원', '관리자', '판매자']);
  });

  it('출처가 다르거나 없는 줄 · 역할이 빈 줄 · 서버 상태 규칙에 안 맞는 역할은 뺀다 — 없거나 못 읽으면 일반 회원 하나', () => {
    const 줄들 = [
      { baseUrl: 'https://other.test', role: '관리자' },
      { baseUrl: null, role: '판매자' },
      { baseUrl: 'https://site.test', role: ' ' },
      { baseUrl: 'https://site.test', role: '가'.repeat(41) },
    ];
    expect(크롤역할들(JSON.stringify(줄들), 출처)).toEqual(['일반 회원']);
    expect(크롤역할들(undefined, 출처)).toEqual(['일반 회원']);
    expect(크롤역할들('깨짐', 출처)).toEqual(['일반 회원']);
  });

  it('「일회용 · <동작>」 역할로는 안 돈다 — 누르는 버튼이 그 계정을 바꾼다 (SEED-F1-04)', () => {
    const 계정 = JSON.stringify([
      { baseUrl: 'https://site.test', role: '일회용 · 암호 변경' },
      { baseUrl: 'https://site.test', role: '일회용·탈퇴' },
      { baseUrl: 'https://site.test', role: '일회용ㆍ2단계 인증' },
      { baseUrl: 'https://site.test', role: '관리자' },
      { baseUrl: 'https://site.test', role: '일회용품 관리자' },
    ]);
    expect(크롤역할들(계정, 출처)).toEqual(['일반 회원', '관리자', '일회용품 관리자']);
  });

  it('「일반 회원 2」 같은 폰마다 계정으로도 안 돈다 — 화면이 일반 회원과 같다', () => {
    const 계정 = JSON.stringify([
      { baseUrl: 'https://site.test', role: '일반 회원 2' },
      { baseUrl: 'https://site.test', role: '일반회원3' },
      { baseUrl: 'https://site.test', role: '일반 회원 1' },
      { baseUrl: 'https://site.test', role: '일반 회원 관리자' },
    ]);
    expect(크롤역할들(계정, 출처)).toEqual(['일반 회원', '일반 회원 1', '일반 회원 관리자']);
  });
});

describe('로그인풀렸나 — 로그인 판에서 로그인 화면으로 튕겼나', () => {
  it('로그인 화면이 아닌 곳을 열었는데 아이디 칸과 비밀번호 칸이 나오면 풀렸다', () => {
    expect(로그인풀렸나({ 요청: 'https://site.test/my', 최종: 'https://site.test/my', 비밀번호칸: true, 아이디칸: true })).toBe(true);
  });

  it('로그인 주소로 돌려보내졌으면 풀렸다', () => {
    expect(로그인풀렸나({ 요청: 'https://site.test/my', 최종: 'https://site.test/loginForm?next=/my', 비밀번호칸: false, 아이디칸: false })).toBe(true);
  });

  it('auth 는 단어로만 본다 — /authors 를 로그인 화면으로 보지 않는다', () => {
    expect(로그인풀렸나({ 요청: 'https://site.test/my', 최종: 'https://site.test/authors', 비밀번호칸: false, 아이디칸: false })).toBe(false);
    expect(로그인풀렸나({ 요청: 'https://site.test/my', 최종: 'https://site.test/auth/login', 비밀번호칸: false, 아이디칸: false })).toBe(true);
  });

  it('비밀번호 칸만 있는 본인 확인 화면은 아니다 — 데모마켓 /my/profile 을 풀림으로 잘못 보고 멈췄다', () => {
    expect(로그인풀렸나({ 요청: 'https://site.test/my/profile', 최종: 'https://site.test/my/profile', 비밀번호칸: true, 아이디칸: false })).toBe(false);
  });

  it('로그인 화면 자체를 열었거나 칸이 없으면 아니다', () => {
    expect(로그인풀렸나({ 요청: 'https://site.test/login', 최종: 'https://site.test/login', 비밀번호칸: true, 아이디칸: true })).toBe(false);
    expect(로그인풀렸나({ 요청: 'https://site.test/my', 최종: 'https://site.test/my', 비밀번호칸: false, 아이디칸: false })).toBe(false);
  });
});

describe('빼는주소인가 — 서비스 설정의 훑지 않을 경로 아래 주소는 열지 않는다 (#153)', () => {
  const 뺄 = ['/daejeon', '/gyeongnam'];

  it('마디 경계로 본다 — /daejeon 은 그 자체와 그 아래를 빼고 /daejeonx 는 안 뺀다', () => {
    expect(빼는주소인가('https://s.test/daejeon', 뺄)).toBe(true);
    expect(빼는주소인가('https://s.test/daejeon/about?x=1', 뺄)).toBe(true);
    expect(빼는주소인가('https://s.test/gyeongnam/notice/3', 뺄)).toBe(true);
    expect(빼는주소인가('https://s.test/daejeonx', 뺄)).toBe(false);
    expect(빼는주소인가('https://s.test/pwd/PwdSch', 뺄)).toBe(false);
  });

  it('인코딩은 풀어서 비교한다', () => {
    expect(빼는주소인가('https://s.test/%EB%8C%80%EC%A0%84/a', ['/대전'])).toBe(true);
  });

  it('해시 라우트(#/…) 안 화면은 경로로 못 뺀다', () => {
    expect(빼는주소인가('https://s.test/#/daejeon/about', 뺄)).toBe(false);
  });

  it('목록이 비었거나 주소가 틀리면 빼지 않는다', () => {
    expect(빼는주소인가('https://s.test/daejeon', [])).toBe(false);
    expect(빼는주소인가('주소 아님', 뺄)).toBe(false);
  });
});

describe('뺄경로읽기 — --exclude 를 여러 번 받아 설정과 같은 값 규칙으로 거른다 (#153)', () => {
  it('여러 번 받고 끝의 / 를 제거하고 같은 것은 하나로', () => {
    expect(뺄경로읽기(['https://s.test', '--exclude', '/daejeon/', '--out', '/o', '--exclude', '/gyeongnam', '--exclude', '/daejeon'])).toEqual([
      '/daejeon',
      '/gyeongnam',
    ]);
  });

  it('없으면 빈 목록', () => {
    expect(뺄경로읽기(['https://s.test', '--out', '/o', '--follow'])).toEqual([]);
  });

  it('틀린 값은 이유 글 — / 로 시작하지 않거나 셸 글자가 섞였다', () => {
    expect(뺄경로읽기(['--exclude', 'daejeon'])).toMatch(/--exclude 값이 틀렸다.*daejeon/);
    expect(뺄경로읽기(['--exclude', "/a';rm"])).toMatch(/--exclude 값이 틀렸다/);
  });

  it('값 없이 끝났거나 다음 깃발이 오면 이유 글', () => {
    expect(뺄경로읽기(['https://s.test', '--exclude'])).toMatch(/--exclude 뒤에 경로가 없다/);
    expect(뺄경로읽기(['--exclude', '--follow'])).toMatch(/--exclude 뒤에 경로가 없다/);
  });
});
