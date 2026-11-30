// 화면 기록 거르기(옛 서버 · 같은 사이트 로그아웃 공유) 순수 규칙 검사
import { describe, expect, it } from 'vitest';

import { 기록출처, 보낼화면들, 옛서버기록인가, 출처 } from './screenShare.js';
import type { 화면 } from './screens.js';

const 줄 = (state: 화면['state'], url: string, 주소: string, crawledAt: string): 화면 => ({ state, url, name: url, textFp: 'a', structFp: 'b', record: `# ${주소}\n기록`, crawledAt });

describe('출처 · 기록출처', () => {
  it('주소의 출처를 읽고 앱 · 게임 열쇠 · 깨진 주소는 null', () => {
    expect(출처('https://qa.s.test:8443/board/1')).toBe('https://qa.s.test:8443');
    expect(출처('app:Main/홈')).toBeNull();
    expect(기록출처('# http://demo:3002/board\n본문')).toBe('http://demo:3002');
    expect(기록출처('# app:Main/홈\n본문')).toBeNull();
    expect(옛서버기록인가('# http://demo:3002/\n', 'https://qa.s.test')).toBe(true);
    expect(옛서버기록인가('# app:Main/홈\n', 'https://qa.s.test')).toBe(false);
    expect(옛서버기록인가('# http://demo:3002/\n', null)).toBe(false);
    // 기본 포트 · 대문자 호스트는 같은 서버다
    expect(옛서버기록인가('# http://DEMO:80/login\n', 'http://demo')).toBe(false);
  });
});

describe('보낼화면들', () => {
  const 사이트 = 'https://qa.s.test';
  it('옛 서버 기록은 내리지 않고 30일 넘은 기록은 내린다(크롤러가 「변경」으로 다시 훑는다)', () => {
    const 내것 = [
      줄('로그아웃', '/', `${사이트}/`, '2026-11-20T00:00:00.000Z'),
      줄('로그아웃', '/old', `${사이트}/old`, '2026-10-01T00:00:00.000Z'),
      줄('로그아웃', '/gone', 'http://demo:3002/gone', '2026-11-25T00:00:00.000Z'),
    ];
    expect(보낼화면들(내것, [], 사이트).map((x) => x.url)).toEqual(['/', '/old']);
  });

  it('같은 사이트의 다른 서비스 기록은 로그아웃만 빌리고 자기 기록이 먼저다 · 다른 사이트 · 로그인 기록은 안 받는다', () => {
    const 내것 = [줄('로그아웃', '/', `${사이트}/`, '2026-11-10T00:00:00.000Z')];
    const 남의것 = [
      줄('로그아웃', '/', `${사이트}/`, '2026-11-30T00:00:00.000Z'),
      줄('로그아웃', '/faq', `${사이트}/faq`, '2026-11-15T00:00:00.000Z'),
      줄('로그아웃', '/faq', `${사이트}/faq`, '2026-11-28T00:00:00.000Z'),
      줄('로그인:일반 회원', '/my', `${사이트}/my`, '2026-11-28T00:00:00.000Z'),
      줄('로그아웃', '/other', 'https://other.test/other', '2026-11-28T00:00:00.000Z'),
    ];
    const 결과 = 보낼화면들(내것, 남의것, 사이트);
    expect(결과.map((x) => `${x.state} ${x.url} ${x.crawledAt.slice(0, 10)} ${x.shared === true ? '빌림' : '내것'}`)).toEqual(['로그아웃 / 2026-11-10 내것', '로그아웃 /faq 2026-11-28 빌림']);
  });

  it('지금 출처를 모르면(주소가 깨진 서버 줄) 빌리지 않고 자기 기록만 내린다', () => {
    const 결과 = 보낼화면들([줄('로그아웃', '/', 'http://x.test/', '2026-11-20T00:00:00.000Z')], [줄('로그아웃', '/faq', 'http://x.test/faq', '2026-11-20T00:00:00.000Z')], null);
    expect(결과.map((x) => x.url)).toEqual(['/']);
  });
});
