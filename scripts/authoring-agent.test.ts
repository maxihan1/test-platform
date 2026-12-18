// 작성 에이전트의 순수 함수 검사. 과금 안전핀과 선행 조건이 여기서 고정된다
import { describe, expect, it } from 'vitest';

import { 켤때검사 } from './authoring-agent.js';
import {
  admin주소,
  거절인가,
  과금위험,
  기다렸다다시인가,
  MCP붙이기,
  MCP설정글,
  보고간격,
  집은것인가,
  머지할수있나,
  선행검사,
  클로드인자,
  줄프롬프트,
} from './authoring-rules.js';

describe('대기줄 전제 — 켜자마자 보는 것', () => {
  it('주소를 안 주면 로컬 admin 을 본다. compose 의 기본 포트와 같은 숫자다', () => {
    expect(admin주소({})).toBe('http://localhost:3000');
  });

  it('주소를 주면 그것을 쓴다', () => {
    expect(admin주소({ PLATFORM_ADMIN_URL: 'https://qa.example.com' })).toBe('https://qa.example.com');
  });
});

describe('켤 때 맡을 일 — fun QA 전용 에이전트 (도메인/작성-에이전트 결정 1)', () => {
  const 켠다 = (AUTHORING_FUNQA?: string) => 켤때검사({ AUTHORING_FUNQA, AUTHORING_CHILD_UID: '20100', HOST_UID: '1000' });

  it('only 는 Scout 자리를 안 연다 — 두 컨테이너가 같이 받으면 메모리 상한 밖의 claude 가 뜬다', () => {
    expect(켠다('only')).toMatchObject({ 몫: 'only', 챗봇: 0 });
    expect(켠다('none')).toMatchObject({ 몫: 'none', 챗봇: 2 });
    expect(켠다()).toMatchObject({ 몫: '', 챗봇: 2 });
  });

  it('틀린 값이면 켜지지 않는다', () => {
    expect(켠다('fun')).toHaveProperty('까닭');
  });
});

describe('거절당하면 멈춘다', () => {
  it('401 은 거절이다. 조용히 계속 돌면서 전부 실패하는 것이 최악이다', () => {
    expect(거절인가(401)).toBe(true);
  });

  it('403 도 거절이다. 등급이 모자라면 아무리 다시 물어도 같다', () => {
    expect(거절인가(403)).toBe(true);
  });

  it('줄이 비었다는 답(204)은 거절이 아니다', () => {
    expect(거절인가(204)).toBe(false);
  });

  it('서버가 잠깐 흔들린 것(500)은 거절이 아니다. 다시 물어볼 만하다', () => {
    expect(거절인가(500)).toBe(false);
  });
});

describe('줄에서 집어 일한다', () => {
  it('작성 요청의 기획서는 경로가 아니라 본문이다. 맥은 다른 기계라 경로를 못 읽는다', () => {
    const 글 = 줄프롬프트({ id: 3, kind: 'AUTHOR', specText: '할 일을 추가할 수 있다' }, 'TODO', []);
    expect(글).toContain('할 일을 추가할 수 있다');
    expect(글).not.toMatch(/기획서 경로/);
  });

  it('작성 프롬프트는 tpx-author 를 태운다 — /tpx 일곱 단계를 타면 [6] 에서 30분 넘게 멈췄다', () => {
    const 글 = 줄프롬프트({ id: 3, kind: 'AUTHOR', specText: '본문' }, 'TODO', []);
    expect(글).toMatch(/^\/tpx-author /);
    expect(글).toMatch(/tpx-author 스킬을 따라라/);
    expect(글).not.toMatch(/\/tpx\s/);
  });

  it('머지 요청은 집으면 PR 주소가 있어야 한다. 없으면 실패로 끝낸다', () => {
    expect(머지할수있나({ kind: 'MERGE', prUrl: null })).toBe(false);
    expect(머지할수있나({ kind: 'MERGE', prUrl: 'https://github.com/x/y/pull/3' })).toBe(true);
  });
});

// 2026-09-23 검토가 잡은 자리들. **기능이 통째로 죽은 채로 검사가 전부 초록이었다**
describe('집기 응답을 믿지 않는다 — 500 의 오류 본문이 「집은 한 건」이 되면 안 된다', () => {
  it('200 이고 번호가 숫자여야 집은 것이다', () => {
    expect(집은것인가(200, { id: 3, kind: 'AUTHOR' })).toBe(true);
  });

  it('줄이 비었다는 204 는 집은 것이 아니다', () => {
    expect(집은것인가(204, null)).toBe(false);
  });

  // 이것을 안 막으면 번호가 undefined 인 채로 빈 기획서를 claude 에 먹이고 **쉬지도 않고 반복**한다
  it('서버가 500 과 오류 본문을 내도 집은 것이 아니다', () => {
    expect(집은것인가(500, { error: 'Internal Server Error', message: '어쩌고' })).toBe(false);
  });

  it('번호가 없거나 숫자가 아니면 집은 것이 아니다', () => {
    expect(집은것인가(200, { kind: 'AUTHOR' })).toBe(false);
    expect(집은것인가(200, { id: '3' })).toBe(false);
  });

  it('5xx 는 기다렸다 다시 묻는다. 서버가 잠깐 죽었다고 맥까지 죽으면 안 된다', () => {
    expect(기다렸다다시인가(500)).toBe(true);
    expect(기다렸다다시인가(503)).toBe(true);
    expect(기다렸다다시인가(403)).toBe(false);
  });
});

// 2026-09-23 한 바퀴 실측 — 「끝났다」를 한 번 보내다 fetch failed 로 잃고 요청이 영원히 RUNNING 으로 남았다
describe('끝났다는 보고는 한 번 실패로 버리지 않는다', () => {
  it('처음 몇 번은 점점 길게 기다렸다 다시 보낸다', () => {
    const 간격들 = [0, 1, 2, 3, 4].map(보고간격);
    expect(간격들.every((g) => typeof g === 'number' && g > 0)).toBe(true);
    for (let i = 1; i < 간격들.length; i += 1) expect(간격들[i]!).toBeGreaterThanOrEqual(간격들[i - 1]!);
  });

  it('끝없이 붙잡지 않는다 — 몇 번 뒤에는 포기해 다음 요청으로 간다', () => {
    expect(보고간격(5)).toBe(null);
  });

  it('다 기다려도 몇 분 안이다. 밤새 켜 둔 줄이 한 건에 묶이면 안 된다', () => {
    const 합 = [0, 1, 2, 3, 4].reduce((s, i) => s + (보고간격(i) ?? 0), 0);
    expect(합).toBeLessThanOrEqual(5 * 60_000);
  });
});

describe('과금위험', () => {
  it('깨끗한 환경이면 아무것도 안 걸린다', () => {
    expect(과금위험({}, [])).toEqual([]);
  });

  it('ANTHROPIC_API_KEY 가 있으면 걸린다 — OAuth 를 건너뛰고 실비로 청구된다', () => {
    expect(과금위험({ ANTHROPIC_API_KEY: 'sk-x' }, [])).toEqual(['ANTHROPIC_API_KEY']);
  });

  it('ANTHROPIC_AUTH_TOKEN 도 같다', () => {
    expect(과금위험({ ANTHROPIC_AUTH_TOKEN: 'tok' }, [])).toEqual(['ANTHROPIC_AUTH_TOKEN']);
  });

  it('둘 다 있으면 둘 다 돌려준다', () => {
    const 걸린것 = 과금위험({ ANTHROPIC_API_KEY: 'sk-x', ANTHROPIC_AUTH_TOKEN: 'tok' }, []);
    expect(걸린것).toContain('ANTHROPIC_API_KEY');
    expect(걸린것).toContain('ANTHROPIC_AUTH_TOKEN');
  });

  it('빈 문자열은 위험이 아니다 — 그렇게 지운 환경을 막으면 쓸 수가 없다', () => {
    expect(과금위험({ ANTHROPIC_API_KEY: '' }, [])).toEqual([]);
  });

  it('3P 제공자는 구독이 아니라 AWS·GCP 계정에 청구된다', () => {
    expect(과금위험({ CLAUDE_CODE_USE_BEDROCK: '1' }, [])).toEqual(['CLAUDE_CODE_USE_BEDROCK']);
    expect(과금위험({ CLAUDE_CODE_USE_VERTEX: '1' }, [])).toEqual(['CLAUDE_CODE_USE_VERTEX']);
  });

  it('설정 파일의 apiKeyHelper 는 환경변수에 안 보이는데 CLI 는 읽는다', () => {
    expect(과금위험({}, [{ 어디: '사용자', 값: { apiKeyHelper: 'echo sk-x' } }])).toEqual([
      '사용자 설정의 apiKeyHelper',
    ]);
  });

  it('설정 파일의 env 블록도 세션 환경에 주입된다', () => {
    expect(과금위험({}, [{ 어디: '사용자', 값: { env: { ANTHROPIC_API_KEY: 'sk-x' } } }])).toEqual([
      '사용자 설정의 env.ANTHROPIC_API_KEY',
    ]);
  });

  it('설정의 env 에 관계없는 값이 있는 것은 위험이 아니다', () => {
    expect(과금위험({}, [{ 어디: '사용자', 값: { env: { FOO: '1' } } }])).toEqual([]);
  });

  // 검토 지적 — env 블록을 ANTHROPIC_ 접두사로만 걸렀더니 3P 제공자 셋이 그대로 통과했다.
  // 환경변수 경로와 설정 경로가 **같은 목록**을 봐야 한다
  it('설정의 env 에 든 3P 제공자도 걸린다', () => {
    expect(과금위험({}, [{ 어디: '사용자', 값: { env: { CLAUDE_CODE_USE_BEDROCK: '1' } } }])).toEqual([
      '사용자 설정의 env.CLAUDE_CODE_USE_BEDROCK',
    ]);
  });

  // 검토 지적 — CLI 는 설정을 user·project·local 여러 곳에서 읽는다.
  // 이 저장소 문서(docs/SETUP.md)가 직접 `.claude/settings.local.json` 의 env 를 쓰라고 가르친다
  it('설정 파일이 여럿이면 전부 본다 — 어디서 걸렸는지도 같이 알린다', () => {
    const 걸린것 = 과금위험({}, [
      { 어디: '사용자', 값: {} },
      { 어디: '프로젝트', 값: { env: { ANTHROPIC_API_KEY: 'sk-x' } } },
    ]);
    expect(걸린것).toEqual(['프로젝트 설정의 env.ANTHROPIC_API_KEY']);
  });
});

// 「기획서 경로를 인자로 받는」 진입 방식은 2026-09-22 에 없어졌다 (docs/SETUP.md §8).
// 그 길은 admin 을 안 불러 **로그인을 지나지 않았다** — 대기줄이 그 자리를 대신한다

describe('선행검사 — 순서가 뒤집히면 돈이 샌다', () => {
  const 더러운환경 = { ANTHROPIC_API_KEY: 'sk-x' };
  const 셸허용 = [{ 어디: '사용자', 값: { permissions: { allow: ['Bash(*)'] } } }];

  // 검토 지적 — 코드의 순서는 옳은데 그 순서를 붙잡는 자동 검사가 없었다.
  // 반년 뒤 누가 spawn 을 과금 검사 위로 올리면 26개 검사가 전부 초록인 채로
  // **진짜 키가 있는 환경에서 요청이 실제로 나간다**
  it('과금 위험이 계정 설정보다 먼저 걸린다 — 돈이 가장 앞이다', () => {
    expect(선행검사({ env: 더러운환경, 설정들: 셸허용 })).toMatch(/실비 청구/);
  });

  it('자식이 셸을 못 돌면 안 돌린다 — 피그마도 관문도 못 돈다', () => {
    expect(선행검사({ env: {}, 설정들: [] })).toMatch(/Bash\(\*\)/);
  });

  // 2026-10-08 — API 크레딧 키는 전용 이름으로만 받는다. 구독 토큰을 잘못 넣으면 크레딧이 아니라 구독으로 돈다
  it('API 크레딧 키는 전용 이름의 Console 키만 받고, 모양이 틀리면 막는다', () => {
    expect(선행검사({ env: { AUTHORING_CREDIT_KEY: 'sk-ant-api03-k' }, 설정들: 셸허용 })).toBeNull();
    expect(선행검사({ env: { AUTHORING_CREDIT_KEY: 'sk-ant-oat01-x' }, 설정들: 셸허용 })).toMatch(/AUTHORING_CREDIT_KEY/);
    expect(선행검사({ env: { ...더러운환경, AUTHORING_CREDIT_KEY: 'sk-ant-api03-k' }, 설정들: 셸허용 })).toMatch(/실비 청구/);
  });

  // 2026-09-23 — 맥은 계정 이름을 안 든다. 토큰이 작성 에이전트 계정에만 발급되고 이름은 /me 가 알려 준다
  it('맥 계정 이름 없이도 과금·셸이 괜찮으면 막지 않는다', () => {
    expect(선행검사({ env: {}, 설정들: 셸허용 })).toBeNull();
  });
});

const 기본모델 = { model: 'opus', effort: 'high', fallback: 'sonnet' };

describe('클로드인자', () => {
  // 배열을 통째로 비교한다. 「--bare 가 없다」 같은 부정 단언은 **인자가 늘어도 초록**이라
  // 다음 편집을 못 막는다. 통째로 비교하면 하나만 늘어도 깨져서
  // 고치는 사람이 이 파일 맨 위의 과금 규칙을 반드시 다시 읽는다
  it('인자 배열이 기대한 것과 글자 하나까지 같다', () => {
    expect(클로드인자('/t', 기본모델)).toEqual([
      '-p',
      '--model',
      'opus',
      '--effort',
      'high',
      '--fallback-model',
      'sonnet',
      '--output-format',
      'stream-json',
      '--verbose',
      '--permission-mode',
      'acceptEdits',
      '--add-dir',
      '/t',
      '--disallowedTools',
      'AskUserQuestion',
      'Bash(git:*)',
      'Bash(gh:*)',
    ]);
  });

  it('--bare 는 절대 안 들어간다 — 그 깃발 하나가 OAuth 를 안 읽고 API 키만 쓴다', () => {
    expect(클로드인자('/t', 기본모델)).not.toContain('--bare');
  });

  // 2026-09-21 실측 — 프롬프트를 배열 끝에 실었더니 --disallowedTools 가 가변 인자라
  // 그것을 도구 이름 목록으로 삼켰고 `Input must be provided...` 로 죽었다.
  // **--disallowedTools 가 마지막이어야 한다**는 것이 이 단언의 알맹이다
  it('--disallowedTools 뒤에는 도구 이름만 있다 — 가변 인자가 프롬프트를 삼켰던 자리다', () => {
    const 인자 = 클로드인자('/t', 기본모델);
    expect(인자.slice(인자.indexOf('--disallowedTools') + 1)).toEqual(['AskUserQuestion', 'Bash(git:*)', 'Bash(gh:*)']);
  });

  it('git·gh 를 이름으로 막는다 — 실수 방지일 뿐, 막는 것은 자격증명을 뺀 환경이다', () => {
    expect(클로드인자('/t', 기본모델)).toEqual(expect.arrayContaining(['Bash(git:*)', 'Bash(gh:*)']));
  });
});

describe('MCP붙이기 — 일마다 열쇠가 온 작성만 QA Hub 조회 도구를 붙인다', () => {
  it('설정 파일이 없으면 인자가 그대로다', () => {
    expect(MCP붙이기(클로드인자('/t', 기본모델, '/임시'), undefined)).toEqual(클로드인자('/t', 기본모델, '/임시'));
    expect(MCP설정글('http://admin:3000', undefined)).toBeUndefined();
  });

  it('기존 깃발은 그대로 두고 --disallowedTools 앞에 설정 파일 경로와 그 서버 도구 허용을 끼운다 — 열쇠 원문은 인자에 없다', () => {
    const 앞 = 클로드인자('/t', 기본모델, '/임시');
    const 인자 = MCP붙이기(앞, '/임시/qa-hub-mcp.json');
    const 자리 = 인자.indexOf('--mcp-config');
    expect(인자.slice(0, 자리)).toEqual(앞.slice(0, 앞.indexOf('--disallowedTools')));
    expect(인자.slice(자리, 자리 + 4)).toEqual(['--mcp-config', '/임시/qa-hub-mcp.json', '--allowedTools', 'mcp__qa-hub']);
    expect(인자.slice(인자.indexOf('--disallowedTools') + 1)).toEqual(['AskUserQuestion', 'Bash(git:*)', 'Bash(gh:*)']);
    expect(인자.join(' ')).not.toContain('mcj_');
  });

  it('--disallowedTools 가 없으면 끼우지 않고 던진다 — 엉뚱한 자리면 가변 인자가 폴더를 삼킨다', () => {
    expect(() => MCP붙이기(['-p', '--add-dir', '/t'], '/임시/qa-hub-mcp.json')).toThrow('--disallowedTools');
  });

  it('설정 글 — admin 의 /mcp 를 일마다 열쇠로 부른다', () => {
    expect(JSON.parse(MCP설정글('http://admin:3000', 'mcj_열쇠')!)).toEqual({
      mcpServers: { 'qa-hub': { type: 'http', url: 'http://admin:3000/mcp', headers: { Authorization: 'Bearer mcj_열쇠' } } },
    });
  });
});

// 옛 셸 진입점(`프롬프트`)의 단언을 그대로 옮겨 왔다. 그 진입점은 2026-09-22 에 없어졌지만
// **경계는 그대로다** — 물어볼 사람이 없는 자리에서 자식이 무엇을 하면 안 되는가
describe('줄프롬프트 — 자식에게 못박는 경계', () => {
  const 글 = () => 줄프롬프트({ id: 1, kind: 'AUTHOR', specText: '본문' }, 'TODO', []);

  it('접두사가 실린다', () => {
    expect(글()).toContain('TODO');
  });

  it('테스트 폴더와 대상 서버를 넘긴다 — tpx-author 가 입력으로 기대한다', () => {
    const 넘긴것 = 줄프롬프트({ id: 1, kind: 'AUTHOR', specText: '본문' }, 'DEMO', [], {
      폴더: 'demo',
      서버들: [{ env: 'qa', baseUrl: 'https://demo.playwright.dev/todomvc' }],
    });
    expect(넘긴것).toMatch(/테스트 폴더는 `tests\/demo` 다/);
    expect(넘긴것).toContain('qa — https://demo.playwright.dev/todomvc');
  });

  // 검토 지적 — 낱말만 찾으면 지시가 **반대로 뒤집혀도 초록**이다. 지시문 모양까지 단언한다
  it('AskUserQuestion 을 부르지 말라고 한다 — 물어볼 사람이 없다', () => {
    expect(글()).toMatch(/AskUserQuestion 을 부르지 마라/);
  });

  it('git·gh 를 부르지 말라고 한다 — commit·push·PR 은 맥이 한다', () => {
    expect(글()).toMatch(/git·gh 를 부르지 마라/);
  });

  it('background 를 쓰지 말라고 한다 — 자식이 먼저 끝나 맥이 멈췄다 (2026-09-23)', () => {
    expect(글()).toMatch(/run_in_background 를 쓰지 마라/);
  });

  it('끝내기 전에 띄운 명령이 전부 끝났는지 확인하라고 한다', () => {
    expect(글()).toMatch(/띄운 명령이 전부 끝났는지 확인/);
  });

  it('초안 PR·push 지시는 없다 — 그 일은 맥이 한다', () => {
    expect(글()).not.toMatch(/초안 PR 까지|--no-verify|@@PR@@/);
  });

  it('검사 단계를 빼지 말라고 하고, 2회로 끝난 것과 Fail 누적 3번 제외는 빠뜨린 것이 아니라고 한다', () => {
    expect(글()).toMatch(/검사 단계를 하나도 빼지 마라\. 빠른 검사 · 케이스 리뷰 · 일부러 고장 내 보기 · 마지막 전체 돌려 보기/);
    expect(글()).toMatch(/2회로 끝난 케이스와 Fail 누적 3번으로 실행 명령이 제외한 케이스는 빠뜨린 것으로 치지 않는다/);
    expect(글()).not.toMatch(/관문 넷/);
  });

  it('서브에이전트도 백그라운드로 띄우지 말라고 한다 — 팬아웃이 먼저 끝나면 맥이 멈춘다 (2026-09-30)', () => {
    expect(글()).toMatch(/Agent 도구도 백그라운드로 띄우지 마라/);
  });

  it('역할을 준다 — 기대값은 기획서 문장 · 화면 값은 미확정만 · Page Object 꼴 (2026-11-02)', () => {
    const 역할 = 글().split('\n').find((줄) => 줄.startsWith('너는 기획서로 회귀 테스트를 설계하는 QA 엔지니어다.'));
    expect(역할).toBeDefined();
    expect(역할).toMatch(/기대값은 사람이 적은 기획서 문장에서 가져오고\(화면 값은 미확정 케이스에만 쓴다\)/);
    expect(역할).toMatch(/Page Object · Component 꼴/);
  });

  it('결과 요약은 마지막 답 글로 쓰고 뒤에 말을 붙이지 말라고 한다 — 에이전트가 result 의 끝 40줄만 싣는다 (2026-11-02)', () => {
    expect(글()).toMatch(/마지막 답 글로 tpx-author 의 결과 요약을 써라\. 그 뒤에는 아무 말도 하지 마라\./);
    expect(글()).not.toMatch(/결과 요약을 찍어라/);
  });
});
