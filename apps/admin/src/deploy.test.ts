// 이미지가 운영 명령을 싣고 있는지 본다. 컨테이너를 띄우지 않고 Dockerfile 글자만 읽는다 (SPEC §9.2)

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const dockerfile = readFileSync(resolve(process.cwd(), 'apps/admin/Dockerfile'), 'utf8');

// 작성 에이전트 컨테이너가 지켜야 할 것 (SPEC 공통/6 §9 · 2026-09-23 게이트 1).
// 글자로 본다 — 서비스 블록을 들여쓰기로 잘라 그 안만 본다
const compose = readFileSync(resolve(process.cwd(), 'docker-compose.yml'), 'utf8');
const author = /^ {2}author: &author\n((?: {4}.*\n|\s*\n)+)/m.exec(compose)?.[1] ?? '';

describe('작성 에이전트 컨테이너(author)', () => {
  it('있다 — 서버가 보내기를 바로 집는다', () => {
    expect(author).not.toBe('');
  });

  it('선택 사항이다 — 토큰을 넣기 전에 up -d 로 같이 떠 재시작만 반복하지 않게', () => {
    expect(author).toMatch(/profiles:\s*\[\s*authoring\s*\]/);
  });

  it('저장소를 붙이되 .env 는 가린다 — 자식 세션이 모든 비밀값을 읽게 된다', () => {
    expect(author).toMatch(/- \.\/:\/repo\b/);
    expect(author).toMatch(/- \/dev\/null:\/repo\/\.env:ro/);
  });

  it('작업 폴더(/work)는 이름 붙은 볼륨이다 — 중단된 작성의 보관 폴더가 컨테이너를 다시 만들어도 남는다', () => {
    expect(author).toMatch(/AUTHORING_WORK_DIR:\s*\/work\b/);
    expect(author).toMatch(/- author_work:\/work\b/);
    expect(compose).toMatch(/^ {2}author_work:\s*\{\}/m);
  });

  it('DB 가 있는 기본 망에 붙지 않는다 — admin 하고만 같은 망이다', () => {
    expect(author).toMatch(/networks:\s*\[\s*authoring\s*\]/);
    expect(author).not.toMatch(/networks:.*default/);
  });

  // 망을 갈라도 postgres 가 호스트의 모든 주소에 열려 있으면 author 가 게이트웨이로 돌아 닿는다 (2026-09-23 보안 검사)
  it('postgres 는 호스트의 모든 주소가 아니라 이 기계 안(127.0.0.1)에만 연다', () => {
    expect(compose).toMatch(/- "127\.0\.0\.1:\$\{POSTGRES_PORT:-5434\}:5432"/);
  });

  // 2026-09-24 게이트 0 — root 로 켜야 자식을 다른 uid 로 띄워 에이전트의 토큰(/proc/<pid>/environ)을 못 읽게 한다.
  // 서버 저장소에 쓰는 일은 HOST_UID 로 한다 — 옛 단언(「root 로 돌지 않는다」)이 막으려던 것은 그대로 막힌다
  it('root 로 켠다 — user: 가 없고 자식·호스트 uid 를 받는다', () => {
    expect(author).not.toMatch(/^\s*user:/m);
    expect(author).toMatch(/AUTHORING_CHILD_UID:/);
    expect(author).toMatch(/HOST_UID:/);
    expect(author).toMatch(/HOST_GID:/);
  });

  it('모델·effort·예비 모델·동시 상한·CLI 최신화를 .env 로 바꾼다', () => {
    for (const 칸 of [
      'AUTHORING_MODEL',
      'AUTHORING_EFFORT',
      'AUTHORING_FALLBACK_MODEL',
      'AUTHORING_MAX_PARALLEL',
      'CHAT_MAX_PARALLEL',
      'AUTHORING_CLAUDE_VERSION',
      'AUTHORING_CLAUDE_AUTOUPDATE',
    ]) {
      expect(author).toMatch(new RegExp(`${칸}:`));
    }
  });

  // 자식을 kill -9 -1 로 거두면 Chromium 이 PID 1 아래 고아로 남는다. node 는 자기 자식만 거둬 좀비가 쌓이고,
  // 좀비가 남으면 「다 거뒀나」 확인도 끝나지 않는다 (2026-09-24 코드 검토)
  // 바탕 이미지의 /ms-playwright 는 0777 이다 — 앞 건의 자식(자리 uid)이 브라우저를 바꿔치기하면
  // 다음 건(다른 서비스)의 관문이 그 코드를 돌린다 (2026-09-24 재검사)
  it('브라우저 폴더는 자식이 못 쓴다', () => {
    const 도커파일 = readFileSync(new URL('../../authoring/Dockerfile', import.meta.url), 'utf8');
    expect(도커파일).toMatch(/chmod -R go-w \/ms-playwright/);
  });

  it('init 이 PID 1 이 되어 고아 프로세스를 거둔다', () => {
    expect(author).toMatch(/init:\s*true/);
  });

  it('메모리는 동시 2건 분량(한 건이 claude + Chromium 3회 4g)에 Scout 두 자리 분량(1g 씩)을 더한다', () => {
    expect(author).toMatch(/mem_limit:\s*10g/);
  });
});

// fun QA 측정은 길게 걸려 작성 에이전트와 따로 다시 켠다 (SPEC 도메인/작성-에이전트 결정 1 · 2026-12-18).
// 망 · init · root 시작 · uid 는 `<<: *author` 로 물려받는다. 여기서는 덮어쓰는 것만 본다
describe('fun QA 전용 작성 에이전트 컨테이너(author-funqa)', () => {
  const 펀QA = 서비스블록('author-funqa');

  it('author 의 설정을 물려받고 프로필은 따로다 — author 만 쓰는 서버에는 안 뜬다', () => {
    expect(펀QA).toMatch(/^ {4}<<: \*author$/m);
    expect(펀QA).toMatch(/^ {6}<<: \*author-env$/m);
    expect(펀QA).toMatch(/profiles:\s*\[\s*funqa\s*\]/);
    for (const 칸 of ['networks', 'init', 'user', 'restart']) expect(펀QA).not.toMatch(new RegExp(`^ {4}${칸}:`, 'm'));
  });

  it('fun QA 만 맡는다 — author 는 AUTHORING_FUNQA 를 .env 에서 받고 비면 전부 맡는다', () => {
    expect(펀QA).toMatch(/AUTHORING_FUNQA:\s*only\b/);
    expect(author).toMatch(/AUTHORING_FUNQA:\s*"\$\{AUTHORING_FUNQA:-\}"/);
  });

  it('작업 폴더는 따로, 게임 파일은 author 와 같은 폴더를 본다', () => {
    expect(펀QA).toMatch(/AUTHORING_WORK_DIR:\s*\/work\/funqa\b/);
    expect(펀QA).toMatch(/AUTHORING_GAME_SHARED_DIR:\s*\/work\s/);
    expect(펀QA).toMatch(/- author_work:\/work\b/);
  });

  it('서버 저장소는 읽기 전용으로만 붙고 켤 때 복사한 것으로 실행한다 — 측정 도중 서버 코드가 업데이트돼도 섞이지 않게', () => {
    expect(펀QA).toMatch(/- \.\/:\/origin:ro/);
    expect(펀QA).not.toMatch(/- \.\/:\/repo\b/);
    const 시작 = readFileSync(resolve(process.cwd(), 'apps/authoring/start.sh'), 'utf8');
    const 복사 = 시작.indexOf('git -C /repo fetch -q /origin HEAD');
    expect(복사).toBeGreaterThan(0);
    // 부품은 복사한 버전의 package-lock 에 맞춘다
    expect(시작.indexOf('npm ci')).toBeGreaterThan(복사);
  });

  it('volumes 를 새로 적으므로 .env 를 여기서도 가린다 · 부품 볼륨은 따로다', () => {
    expect(펀QA).toMatch(/- \/dev\/null:\/origin\/\.env:ro/);
    expect(펀QA).toMatch(/- author_funqa_node_modules:\/repo\/node_modules/);
    expect(compose).toMatch(/^ {2}author_funqa_node_modules:\s*\{\}/m);
  });

  it('자식 uid 는 author 의 작성 · Scout 자리(20000 부터 많아야 16개)와 안 겹친다', () => {
    expect(펀QA).toMatch(/AUTHORING_CHILD_UID:\s*"20100"/);
  });

  it('한 번에 한 건이고 메모리는 한 건 분량이다', () => {
    expect(펀QA).toMatch(/AUTHORING_MAX_PARALLEL:\s*"1"/);
    expect(펀QA).toMatch(/mem_limit:\s*4g/);
  });
});

describe('admin 이미지', () => {
  // SPEC §9.2 가 첫 계정·첫 서비스·정기 실행을 「컨테이너 안 명령」으로 정했고
  // 그 명령들이 저장소 루트의 scripts/ 에 있다. 이미지에 안 들어가면 셋 다 죽는다
  it('운영 명령이 든 scripts 폴더를 싣는다', () => {
    expect(dockerfile).toMatch(/^COPY\s+scripts\s/m);
  });

  // scripts/*.ts 가 ../apps/admin/src/** 를 상대경로로 부른다. 둘 다 이미지에 있어야
  // 돈다 — 순서는 상관없다. 해석은 빌드가 아니라 실행할 때 일어난다
  it('scripts 가 의존하는 apps/admin 도 함께 싣는다', () => {
    expect(dockerfile).toMatch(/^COPY\s+apps\/admin\s/m);
  });
});

// Grafana 는 헤더(X-WEBAUTH-USER)를 믿는다. admin 말고 아무도 닿지 못해야 한다 (SPEC 공통/6 §9 · 도메인/인증 §7 「Grafana 통로」)
function 서비스블록(이름: string): string {
  return new RegExp(`^ {2}${이름}:[^\\S\\n]*(?:#.*)?\\n((?: {4}.*\\n|\\s*\\n)+)`, 'm').exec(compose)?.[1] ?? '';
}

function 망(블록: string): string[] {
  return /^ {4}networks:\s*\[([^\]]*)\]/m.exec(블록)?.[1]?.split(',').map((s) => s.trim()) ?? [];
}

describe('Grafana 는 로그인 뒤에 있다', () => {
  const grafana = 서비스블록('grafana');

  it('바깥 포트를 열지 않는다', () => {
    expect(grafana).not.toBe('');
    expect(grafana).not.toMatch(/^ {4}ports:/m);
  });

  it('이미지는 실측한 버전으로 고정한다 — 같은 출처라 새 버전의 기본값 변화가 플랫폼에 그대로 온다', () => {
    expect(grafana).toMatch(/^ {4}image: grafana\/grafana:13\.2\.2(\s|$)/m);
  });

  it('dashboard 망에만 붙는다', () => {
    expect(망(grafana)).toEqual(['dashboard']);
  });

  it('러너는 dashboard 망에 없다 — 테스트 코드가 헤더를 지어낼 수 있다', () => {
    expect(서비스블록('runner')).not.toBe('');
    expect(망(서비스블록('runner'))).not.toContain('dashboard');
  });

  it('postgres 와 admin 은 dashboard 망에 있다', () => {
    expect(망(서비스블록('postgres'))).toContain('dashboard');
    expect(망(서비스블록('admin'))).toContain('dashboard');
    expect(compose).toMatch(/^ {2}dashboard:\s*\{\}/m);
  });

  it('dashboard 망에 붙은 서비스는 admin · grafana · postgres 셋뿐이다 — 새 서비스가 조용히 붙지 않게', () => {
    const 서비스들 = [...(/^services:\n((?: {2}.*\n|\s*\n)+)/m.exec(compose)?.[1] ?? '').matchAll(/^ {2}([a-z_-]+):\n/gm)].map(
      (m) => m[1]!,
    );
    expect(서비스들.length).toBeGreaterThan(3);
    expect(서비스들.filter((이름) => 망(서비스블록(이름)).includes('dashboard')).sort()).toEqual(['admin', 'grafana', 'postgres']);
  });

  it('admin 은 넘겨줄 곳(GRAFANA_URL)을 받는다', () => {
    expect(서비스블록('admin')).toMatch(/GRAFANA_URL:\s*"\$\{GRAFANA_URL:-http:\/\/grafana:3000\}"/);
  });

  it('명세 표의 환경값을 전부 싣는다', () => {
    const 값들: Record<string, string> = {
      GF_AUTH_PROXY_ENABLED: 'true',
      GF_AUTH_PROXY_HEADER_NAME: 'X-WEBAUTH-USER',
      GF_AUTH_PROXY_AUTO_SIGN_UP: 'true',
      GF_USERS_AUTO_ASSIGN_ORG_ROLE: 'Viewer',
      GF_AUTH_DISABLE_LOGIN_FORM: 'true',
      GF_AUTH_BASIC_ENABLED: 'false',
      GF_AUTH_SIGNOUT_REDIRECT_URL: '/',
      GF_SECURITY_DISABLE_INITIAL_ADMIN_CREATION: 'true',
      GF_LIVE_MAX_CONNECTIONS: '0',
      GF_SERVER_ROOT_URL: '%(protocol)s://%(domain)s/grafana/',
      GF_SERVER_SERVE_FROM_SUB_PATH: 'true',
    };
    for (const [이름, 값] of Object.entries(값들)) {
      const 줄 = new RegExp(`^ {6}${이름}:\\s*"([^"]*)"`, 'm').exec(grafana);
      expect(줄?.[1], 이름).toBe(값);
    }
  });

  // 데이터 연결 부품마다 프로세스가 하나씩 떠 메모리를 잡는다. postgres 까지 끄면 대시보드가 빈다 (2026-10-19)
  it('안 쓰는 데이터 연결 부품을 끄되 postgres 는 남긴다', () => {
    const 끈것 = /^ {6}GF_PLUGINS_DISABLE_PLUGINS:\s*"([^"]*)"/m.exec(grafana)?.[1]?.split(',') ?? [];
    expect(끈것).toContain('prometheus');
    expect(끈것.filter((id) => id.includes('postgres'))).toEqual([]);
  });

  it('옛 포트 설정(GRAFANA_PORT · VITE_GRAFANA_PORT)이 어디에도 없다', () => {
    const env예시 = readFileSync(resolve(process.cwd(), '.env.example'), 'utf8');
    for (const 글 of [compose, dockerfile, env예시]) {
      expect(글).not.toMatch(/GRAFANA_PORT/);
    }
  });
});

describe('내 컴퓨터 러너(테스트 실행)', () => {
  const admin = /^ {2}admin:\n((?: {4}.*\n|\s*\n)+)/m.exec(compose)?.[1] ?? '';

  it('admin 이 LOCAL_RUNNER_URL 을 .env 로 받고 기본값은 비어 있다 — 비면 꺼진다', () => {
    expect(admin).toMatch(/^ {6}LOCAL_RUNNER_URL:\s*"\$\{LOCAL_RUNNER_URL:-\}"/m);
  });

  it('admin 컨테이너가 host.docker.internal 로 호스트에 닿는다', () => {
    expect(admin).toMatch(/extra_hosts:\s*\n\s*- "host\.docker\.internal:host-gateway"/);
  });

  it('.env.example 에 LOCAL_RUNNER_URL 이 있다', () => {
    expect(readFileSync(resolve(process.cwd(), '.env.example'), 'utf8')).toMatch(/^LOCAL_RUNNER_URL=/m);
  });
});

describe('러너 위치 · 토큰 (OPS-F5-10)', () => {
  const admin = /^ {2}admin:\n((?: {4}.*\n|\s*\n)+)/m.exec(compose)?.[1] ?? '';
  const runner = /^ {2}runner:\n((?: {4}.*\n|\s*\n)+)/m.exec(compose)?.[1] ?? '';

  it('정식 실행 러너는 .env 로 바꾸고 비면 옆 runner 컨테이너다', () => {
    expect(admin).toMatch(/^ {6}RUNNER_URL:\s*"\$\{RUNNER_URL:-http:\/\/runner:4000\}"/m);
  });

  it('admin 과 runner 가 같은 RUNNER_TOKEN 을 받고 기본값은 비어 있다', () => {
    expect(admin).toMatch(/^ {6}RUNNER_TOKEN:\s*"\$\{RUNNER_TOKEN:-\}"/m);
    expect(runner).toMatch(/^ {6}RUNNER_TOKEN:\s*"\$\{RUNNER_TOKEN:-\}"/m);
    expect(readFileSync(resolve(process.cwd(), '.env.example'), 'utf8')).toMatch(/^RUNNER_TOKEN=/m);
  });

  it('팜 토큰은 .env 의 DEVICE_FARM_TOKEN 하나다 — admin 은 그 이름, runner · author 는 appium-cli 이름으로 받고 기본값은 비어 있다', () => {
    expect(admin).toMatch(/^ {6}DEVICE_FARM_TOKEN:\s*"\$\{DEVICE_FARM_TOKEN:-\}"/m);
    expect(runner).toMatch(/^ {6}PLATFORM_APPIUM_TOKEN:\s*"\$\{DEVICE_FARM_TOKEN:-\}"/m);
    expect(author).toMatch(/^ {6}PLATFORM_APPIUM_TOKEN:\s*"\$\{DEVICE_FARM_TOKEN:-\}"/m);
    expect(readFileSync(resolve(process.cwd(), '.env.example'), 'utf8')).toMatch(/^DEVICE_FARM_TOKEN=/m);
  });
});

describe('서버와 맥에 나눠 띄우기', () => {
  const admin = /^ {2}admin:\n((?: {4}.*\n|\s*\n)+)/m.exec(compose)?.[1] ?? '';
  const 덧붙임 = (이름: string): string => readFileSync(resolve(process.cwd(), 이름), 'utf8');

  it('admin 이 EXECUTION_CONCURRENCY 를 .env 로 받고 비우면 2 다 — 안 넘기면 서버가 늘 2 로 돈다', () => {
    expect(admin).toMatch(/^ {6}EXECUTION_CONCURRENCY:\s*"\$\{EXECUTION_CONCURRENCY:-2\}"/m);
  });

  it('서버용 덧붙임은 perf-agent 에 프로필을 붙여 docker compose up -d 가 띄우지 않는다', () => {
    expect(덧붙임('docker-compose.server.yml')).toMatch(/^ {2}perf-agent:\n(?: {4}.*\n)*? {4}profiles: \[perf\]/m);
  });

  it('맥용 덧붙임은 author · perf-agent 의 depends_on 을 비워 맥에 admin 이 같이 뜨지 않는다', () => {
    const 맥 = 덧붙임('docker-compose.mac.yml');
    for (const 서비스 of ['author', 'perf-agent']) {
      expect(맥).toMatch(new RegExp(`^ {2}${서비스}:\\n {4}depends_on: !reset \\[\\]`, 'm'));
    }
  });
});

// npx tsx 는 진짜 node 앞에 npm · sh · tsx 프로세스를 더 띄워 상자마다 40MB 쯤 잡는다.
// node 를 바로 띄우면 PID 1 이 되어 종료 신호를 무시하고 강제 종료되므로 init 이 있어야 한다 (SPEC 공통/6 §9, 2026-10-19)
describe('상자는 node 를 바로 띄운다', () => {
  const 시작줄 = (경로: string) =>
    readFileSync(resolve(process.cwd(), 경로), 'utf8')
      .split('\n')
      .filter((줄) => /^(CMD|exec) /.test(줄));

  it('admin · runner · author 시작 줄이 npx 를 거치지 않는다', () => {
    expect(시작줄('apps/admin/Dockerfile')).toEqual(['CMD ["node", "--import", "tsx", "apps/admin/src/app.ts"]']);
    expect(시작줄('apps/runner/Dockerfile')).toEqual(['CMD ["node", "--import", "tsx", "apps/runner/src/server.ts"]']);
    expect(시작줄('apps/authoring/start.sh')).toEqual(['exec node --import tsx scripts/authoring-agent.ts']);
  });

  // npx 가 붙여 주던 자리다. 빠지면 자식 세션이 tsc · playwright 를 이름만으로 못 찾는다
  it('author 는 부품 명령 자리를 PATH 에 붙이고 시작한다', () => {
    expect(readFileSync(resolve(process.cwd(), 'apps/authoring/start.sh'), 'utf8')).toMatch(
      /^export PATH="\/repo\/node_modules\/\.bin:\$PATH"\nexec node /m,
    );
  });

  it('admin · runner 에 init 이 붙는다', () => {
    expect(서비스블록('admin')).toMatch(/^ {4}init:\s*true/m);
    expect(서비스블록('runner')).toMatch(/^ {4}init:\s*true/m);
  });
});

// 부하 발생 에이전트는 QA Hub 로 나가는 연결만 한다 — DB · 러너에 닿지 않고 바깥 포트도 없다 (SPEC 공통/6 §9 · 도메인/성능 §5.4)
describe('부하 발생 에이전트', () => {
  const 에이전트 = 서비스블록('perf-agent');

  it('perf 망에만 붙고 바깥 포트를 열지 않는다', () => {
    expect(망(에이전트)).toEqual(['perf']);
    expect(에이전트).not.toMatch(/^ {4}ports:/m);
    expect(망(서비스블록('admin'))).toContain('perf');
    expect(compose).toMatch(/^ {2}perf:\s*\{\}/m);
  });

  it('토큰이 비어도 꺼지지 않으니 다시 켜기는 unless-stopped 이고 init 이 붙는다', () => {
    expect(에이전트).toMatch(/^ {4}restart: unless-stopped/m);
    expect(에이전트).toMatch(/^ {4}init:\s*true/m);
    expect(에이전트).toMatch(/AGENT_TOKEN:\s*"\$\{PERF_AGENT_TOKEN:-\}"/);
  });

  // 에이전트는 받은 zip 을 풀어 root 로 돌린다. 러너가 같은 볼륨을 쓰면 케이스가 zip 을 바꿔치기한다 (리뷰 M16)
  it('더미 클라이언트 zip 볼륨은 admin 만 붙인다', () => {
    const admin = 서비스블록('admin');
    expect(admin).toMatch(/^ {6}PLATFORM_PERF_DUMMY_DIR:\s*\/perf-dummy\s*$/m);
    expect(admin).toMatch(/^ {6}- perf_dummy:\/perf-dummy\b/m);
    expect(compose).toMatch(/^ {2}perf_dummy:\s*\{\}/m);
    for (const 이름 of ['runner', 'perf-agent', 'author']) expect(서비스블록(이름), 이름).not.toMatch(/perf[_-]dummy/);
  });
});

// 러너는 AI 가 쓴 케이스를 돌리고 이미지에 pg 가 깔려 있다. 같은 망이면 케이스 한 줄로 DB 를 읽고 고친다 (리뷰 H5 · M17, SPEC 공통/6 §9)
describe('DB 에 닿는 서비스', () => {
  // 망() 은 한 줄 목록만 읽는다. 「- 이름」 형태로 적은 것을 기본 망으로 잘못 세지 않게 막는다
  const 붙은망 = (이름: string) => {
    const 블록 = 서비스블록(이름);
    const 목록 = 망(블록);
    if (목록.length === 0 && /^ {4}networks:/m.test(블록)) throw new Error(`${이름} 의 networks 를 [a, b] 한 줄로 적는다`);
    return 목록.length > 0 ? 목록 : ['default'];
  };
  // 이름 뒤에 주석이 붙은 새 서비스도 빠지지 않게 센다
  const 서비스들 = [
    ...(/^services:\n((?: {2}.*\n|\s*\n)+)/m.exec(compose)?.[1] ?? '').matchAll(/^ {2}([a-z_-]+):[^\S\n]*(?:#.*)?\n/gm),
  ].map((m) => m[1]!);

  it('postgres 와 망을 같이 쓰는 서비스는 admin · grafana · migrate 뿐이다 — 러너가 DB 에 닿지 않게', () => {
    expect(서비스들).toContain('runner');
    const db망 = 붙은망('postgres');
    const 닿는것 = 서비스들.filter((이름) => 이름 !== 'postgres' && 붙은망(이름).some((n) => db망.includes(n)));
    expect(닿는것.sort()).toEqual(['admin', 'grafana', 'migrate']);
  });

  it('DB 비밀번호는 .env 로 바꾸고 비우면 지금 값이다', () => {
    expect(compose).not.toMatch(/platform:platform@/);
    expect(서비스블록('postgres')).toMatch(/^ {6}POSTGRES_PASSWORD:\s*"\$\{POSTGRES_PASSWORD:-platform\}"/m);
    for (const 이름 of ['admin', 'migrate']) {
      expect(서비스블록(이름), 이름).toMatch(/DATABASE_URL:\s*"postgres:\/\/platform:\$\{POSTGRES_PASSWORD:-platform\}@postgres:5432\//);
    }
  });

  it('grafana_ro 비밀번호는 계정을 만드는 쪽과 붙는 쪽이 같은 칸을 읽는다', () => {
    for (const 이름 of ['postgres', 'grafana']) {
      expect(서비스블록(이름), 이름).toMatch(/^ {6}GRAFANA_RO_PASSWORD:\s*"\$\{GRAFANA_RO_PASSWORD:-grafana_ro\}"/m);
    }
    const 데이터소스 = readFileSync(resolve(process.cwd(), 'infra/grafana/provisioning/datasources/postgres.yml'), 'utf8');
    expect(데이터소스).toMatch(/^ {6}password:\s*\$GRAFANA_RO_PASSWORD\s*$/m);
    expect(데이터소스, 'Grafana 13 화면은 jsonData.database 만 읽는다').toMatch(/^ {4}jsonData:\n(?: {6}.*\n)*? {6}database:\s*platform\s*$/m);
    const 초기화 = readFileSync(resolve(process.cwd(), 'db/init/01-grafana-readonly.sh'), 'utf8');
    expect(초기화).toMatch(/GRAFANA_RO_PASSWORD/);
    expect(초기화).not.toMatch(/PASSWORD 'grafana_ro'/);
  });

  it('.env.example 에 두 비밀번호 칸이 있다', () => {
    const env예시 = readFileSync(resolve(process.cwd(), '.env.example'), 'utf8');
    expect(env예시).toMatch(/^POSTGRES_PASSWORD=/m);
    expect(env예시).toMatch(/^GRAFANA_RO_PASSWORD=/m);
  });
});
