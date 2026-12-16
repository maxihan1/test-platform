# HOOKS.md — 자동 검사

> 기계로 판정되는 규칙만 훅으로 강제한다. 문맥을 읽어야 아는 것(값이 스냅샷인가 참조인가 등)은 `/tpx` 끝 검사(code-review · spec-review)가 본다.
> **사람 PR 에는 CI 가 없다** (2026-10-09 사용자 — 서비스 전 · 혼자 작업). pre-push 가 유일한 자동 검사다.

---

## Claude Code 훅

`.claude/settings.json` 이 `.claude/scripts/guard.mjs <모드>` 를 부른다.

| 모드 | 시점 | 막는 것 |
|------|------|--------|
| `bash` | 실행 전 | 강제 push(`--force-with-lease` · `-fu` 같은 묶은 깃발 · `+참조` 포함) · 브랜치 강제 삭제(`-D` · `-d -f` · `--delete --force`) · 마이그레이션 되돌리기(`dbmate down` · `rollback` 포함) · 루트 · 홈 폴더 자체 삭제(`-rf` · `-fr` · `-r -f` · `~` · `$HOME` 포함, `/Users/<이름>/` 안쪽은 허용) · 무늬로 프로세스 끄기(`pkill -f` · `$(pgrep -f …)`). `bash -c '…'` · `eval "…"` 로 감싼 명령은 따옴표 안도 본다. **화면 훑기 보조(`author-scan`)에서만** playwright cli 로 브라우저를 움직이기 전에 그 세션에 GET · HEAD · OPTIONS 말고는 끊는(로그아웃 · 탈퇴 · 크롤러의 동작 낱말 주소는 GET 도) 가로채기를 걸고(못 걸면 막는다 · 건 세션은 임시 폴더 `scan-guard/` 표시로 다시 묻지 않고 open · close 가 지운다 · 표시는 playwright 세션 공간 단위라 같은 설치를 쓰는 다른 폴더가 같은 세션을 다시 열어도 지워진다), `guard.mjs` `못씀`(`run-code` · `route` · `unroute` · `network-state-set`) · 주소를 단 `open` · 같은 명령에서 연 세션 움직이기 · 한 명령에 세션 둘을 막는다(도메인/작성 §3.6 「★ 역방향」 훑기 규칙 · PRD-F9-27) |
| `tests` | 수정 후 | 작업 폴더 안 `tests/**` 의 주석 · `expect` 직접 호출 |
| `fanout` | 보조(Agent) 띄우기 전 | **작성 자식에서만**(`AUTHORING_GATE3_DIR` 이 있을 때) 케이스 작성 보조의 다섯 번째 묶음 · 같은 묶음 세 번째 띄우기(도메인/작성 §3.6 팬아웃). 프로시저로 쓰는 작성은 묶음 이름 머리(`화면 단계 — ` · `프로시저 단계 — `)로 갈라 단계마다 센다 |

단어 검사는 따로 `.claude/scripts/words-guard.mjs` 가 Write · Edit · MultiEdit · Artifact 직전에 돈다. 저장소 문서 · 코드(`tests/**` 제외)에 꺾쇠 따옴표가 든 줄이 추가되면 그것도 막는다(2026-12-01 사용자 — 기존 줄은 둔다). 시안 파일과 화면 문구에 docs/WORDS.md §1 「쓰지 않는 말」이 들어가면 막는다. `docs/` 문서는 이번에 늘어난 말만 막는다(2026-12-01 사용자 · 대상 · 제외 표시는 WORDS.md 「어디」 표).

exit 2 로 막고, stderr 에 적은 이유와 대안을 Claude 가 읽고 스스로 고친다.
배선과 구현이 어긋나면 `.claude/scripts/guard-wiring.test.mjs` 가 잡는다. 금지 명령 판정 정본은 `guard.mjs` 의 `isBanned()`.

설치 확인 — `exit=2` 와 차단 메시지가 나오면 정상이다.

```bash
echo '{"tool_input":{"command":"git push --force origin main"}}' | node .claude/scripts/guard.mjs bash; echo "exit=$?"
```

---

## pre-push

`.claude/hooks/pre-push`. 배선은 `git config core.hooksPath <루트>/.claude/hooks` 한 번이다(`docs/SETUP.md`) — 그 설정은 추적되지 않는다.
**절대경로라 작업 폴더에서 push 해도 main 체크아웃의 훅이 돈다.** 훅을 고친 PR 은 병합 뒤부터 적용된다.

### 차선 — 바뀐 만큼만 검사한다

판정 정본은 `.claude/scripts/lane.mjs` 다. 여기에 규칙을 옮겨 적지 않는다.

| 차선 | 언제 | 도는 검사 |
|------|------|----------|
| `docs` | 문서만 | `check:spec` |
| `spec` | 명세가 든 문서만 | `check:spec` |
| `cases` | 테스트만 (가벼운 길) | `typecheck` · `check:tests` (`tests/` · `docs/cases/` 가 바뀌었을 때) |
| `full` | 그 밖 | `typecheck` · `test:related`(변경된 코드 파일과 import 로 이어진 테스트) + `test:always` · `.claude/` 가 바뀌면 `check:workflow` · `check:secret-names` · `check:evidence-formats` · `tests/` · `docs/cases/` 가 바뀌었거나 무엇이 바뀌었는지 못 읽었으면 `check:tests` |

- **검사 전에 디스크가 올리는 커밋과 같은지 본다** (리뷰 L1). 검사는 디스크를 읽으므로 커밋 안 한 변경 · 새 파일이 있거나 올리는 커밋이 지금 꺼낸 커밋(HEAD)이 아니면 막는다 — 커밋하거나 치우고 다시 push
- `check:secret-names` 는 작성 에이전트 PR 의 CI 와 같은 검사고, `check:evidence-formats` 는 예전 CI 에만 있던 검사다(지금 CI 목록은 아래 「CI 와 병합 차단」) — 사람 PR 에는 CI 가 없어 둘 다 여기서 돈다 (리뷰 M2). 보류 케이스 막기(`check:tests -- --no-held`)는 초안 push 에는 보류가 정상이라(K13) 여기서 안 돌고, `/tpx` 4단계가 「검토 준비」 직전에 돈다 (2026-10-24 사용자)
- `test:related` 에는 변경된 코드 파일(`apps/` · `packages/` · `scripts/`)만 넘긴다. 화면 문구 표(`apps/admin/src/web/messages/**` · `messages.ts`)는 넘기지 않는다. 표 29건을 `messages.ts` 가 모으고 거의 모든 화면이 그 파일을 써서, 표 하나만 수정해도 테스트 576건이 같이 실행됐다(2026-12-01 실측). 한국어 화면은 표를 거치지 않고, 표와 화면 문구 대조는 `messages.test.ts`(`test:always`)가 매번 본다. `package.json` 도 넘기지 않는다. 넘기면 vitest 의 자동 재실행 조건에 걸려 전부 실행된다
- `package-lock.json` · `vitest.config.*` · `tsconfig` 가 변경되면 `npm test` 전체를 실행한다. 다만 무거운 검사 묶음(`vitest.config.ts` 의 `slow`. 시나리오 실행 · 작성 에이전트 git 흐름)은 lockfile 만 변경됐으면 `--changed` 로 변경된 코드와 import 로 이어진 것만 실행한다(`unit` · `db` 묶음은 전부). `vitest.config.*` · `tsconfig` 가 변경되면 묶음까지 전부다. 그래서 의존성 버전만 변경한 push 는 이 묶음을 거의 실행하지 않는다. 이 묶음이 직접 쓰는 의존성(Playwright · TypeScript)을 변경했으면 `npx vitest run --project slow` 를 손으로 한 번 실행한다 (2026-11-19)
- `package.json` 만 변경된 push(`test:always` 목록 수정)는 전체를 실행하지 않는다. 의존성이 변경되면 `package-lock.json` 도 같이 변경된다 (2026-12-01 · 2주에 7번 전체가 실행됐다)
- `db/` 가 변경되면 `db` 묶음(DB 검사)만 전부 실행하고, 단위 · 무거운 묶음은 `test:related` 로 변경된 코드와 이어진 것만 실행한다. migration 은 어떤 코드도 import 하지 않아 related 가 선택하지 못하는데, 표를 읽는 것은 DB 검사다. migration 파일을 직접 읽는 검사는 `test:always` 에 있다 (2026-12-01 · 전에는 마이그레이션 PR 마다 단위 테스트 800건이 더 실행됐다)
- 테스트가 Fail 나면 vitest json 보고서에서 Fail 난 파일만 읽어 worker 하나로 한 번 더 실행한다. Pass 면 넘어가고 `[pre-push] 다시 실행해서 Pass 난 파일` 줄(파일마다 누적 횟수)과 `.git/pre-push-flaky`(날짜 · 파일)에 남긴다. 누적이 쌓이는 파일은 진짜 결함(순서 · 경쟁)일 수 있어 따로 본다. 다시 실행해도 Fail 이거나, 어느 파일인지 못 읽거나, 출력에 Unhandled Errors 가 있으면(json 보고서에 안 실리고 어느 파일 것인지 모른다) 막는다 (2026-12-01 사용자 · 맥 부하로 흔들린 Fail 로 3주에 123번 막혔다)
- 무거운 검사(`cases` · `full` 차선)는 맥에서 한 번에 하나만 실행한다. 잠금은 훅 pid 를 가리키는 심볼릭 링크 `.git/pre-push.lock` 이다. 다른 작업 폴더의 검사가 실행 중이면 풀릴 때까지 대기하고(5초마다 확인), 30분이 넘으면 막는다. 잠금 주인이 pre-push 프로세스가 아니면(강제 종료 · pid 재사용) 남은 잠금이라 가져간다. 대기자 둘이 같이 가져가지 않게 `.git/pre-push.lock.takeover` 로 한 번에 하나만 가져간다 (2026-12-01 사용자 · 세션 여럿이 동시에 push 하면 CPU 를 나눠 써서 흔들렸다)
- **서버 · DB 코드(`apps/` 의 화면 밖 · `packages/` · `scripts/` · `db/`)나 위 설정 파일이 바뀌면 임시 DB 에서 DB 검사도 돈다** (2026-10-09). 개발 postgres(127.0.0.1 — 포트는 main 체크아웃 `.env` 의 `POSTGRES_PORT`, 비면 5434)에 `tp_prepush_<번호>` 를 만들고 `db/init` 의 `*.sh` · `*.sql`(postgres 이미지처럼 이름 차례로, 실패하면 막는다)과 마이그레이션을 건 뒤 `DATABASE_URL` 로 넘기고, 끝나면(실패해도) 지운다. 비밀번호는 main 체크아웃 `.env` 의 `POSTGRES_PASSWORD` · `GRAFANA_RO_PASSWORD` 이고 비면 `platform` · `grafana_ro` 다(docker compose 와 같다). **도커가 꺼져 있으면 막는다** — `docker compose up -d postgres` 뒤 다시 push. DB 검사는 `DATABASE_URL` 이 없으면 조용히 건너뛰므로 건너뛰지 않고 막는 쪽을 골랐다
- 단위 테스트는 동시에 돈다. `DATABASE_URL` 을 읽는 검사 파일만 한 프로세스에서 차례로 돈다(`vitest.config.ts` 의 `db` 묶음 — 저절로 고른다). 걸리는 시간은 여기 적지 않는다 — 검사가 늘며 조용히 틀려진다. 재려면 `npx vitest run --reporter=json --outputFile=<파일>` 의 파일별 시간을 본다
- 브랜치 삭제 push · 빈 시작 커밋은 검사 없이 지나간다. 입력이 비거나 diff 를 못 읽으면 `full` 이다(보수적)
- 원격 브랜치 머리가 이 훅을 통과한 커밋이고 그 뒤 바뀐 파일이 진행판(`docs/wbs.md`) 하나뿐이면 검사 없이 지나간다 — `/tpx` 4단계가 검사를 마친 브랜치에 진행판 체크만 더해 올릴 때 `full` 을 다시 돌지 않게 (2026-11-19 사용자). 통과한 커밋 번호는 `.git/pre-push-passed` 에 적는다. GitHub 「Update branch」 · `--no-verify` 로 올라간 머리 · 새 브랜치 · 다른 파일이 섞인 push 는 그대로 검사한다
- 훅은 검사 전에 git 이 넣어 준 `GIT_*` 환경 변수를 걷는다 — 임시 저장소를 만드는 검사가 이 저장소에 커밋한 사고가 두 번 있었다
- 동작은 `.claude/scripts/hook-contract.test.mjs` 가 임시 저장소에서 훅을 실제로 돌려 본다. 부하 대응(다시 실행 · 잠금 · 테스트 선택 규칙)은 `hook-load.test.mjs` 가 본다
- 급할 때 사람만 `git push --no-verify`

---

## CI 와 병합 차단

`.github/workflows/ci.yml` 은 **작성 에이전트 PR(`author-<번호>` 브랜치)에서만** 돈다 — `typecheck` · `check:tests -- --no-held` · `check:secret-names`. `--no-held` 는 남은 Fail 보류(`보류 — 남은 Fail(`)는 막지 않는다(2026-12-09 · [작성-케이스.md](spec/도메인/작성-케이스.md) "남은 Fail 보류는 막지 않는다").
에이전트는 사본 저장소에서 push 해 pre-push 를 안 거치므로 이 잡이 유일한 검사이고, 에이전트가 이 결과를 읽고 병합한다(`scripts/authoring-merge.ts` `CI판정`).
테스트만 바뀐 PR 이라 케이스를 실행하지는 않는다 — 병합 근거는 에이전트가 PR 본문에 싣는 관문 3(3회 실행) 기록이다(가벼운 길).

사람 PR 과 초안에서는 잡이 조건으로 건너뛰어진다. **GitHub 은 건너뛴 잡을 필수 체크 통과로 센다** — 사람 PR 은 기다림 없이 병합된다.

### main 보호 설정

필수 체크 이름은 `check` 하나이고 `ci.yml` 의 job 이름과 묶여 있다. **job 이름을 바꾸면 그 체크가 영영 안 떠서 모든 PR 이 잠긴다** — 보호 설정을 먼저 고친다.

```bash
# 보기
gh api repos/maxihan1/test-platform/branches/main/protection \
  -q '.required_status_checks.contexts, .enforce_admins.enabled'
# 걸기
printf '%s' '{"required_status_checks":{"strict":false,"contexts":["check"]},
"enforce_admins":false,"required_pull_request_reviews":null,"restrictions":null}' \
  | gh api -X PUT repos/maxihan1/test-platform/branches/main/protection --input -
# 지우기
gh api -X DELETE repos/maxihan1/test-platform/branches/main/protection
```

`enforce_admins` 가 꺼져 있어 소유자는 `gh pr merge <번호> --admin` 으로 뚫을 수 있다. `/tpx` 는 이 깃발을 쓰지 않는다.
