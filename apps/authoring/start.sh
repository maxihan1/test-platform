#!/bin/sh
# 작성 에이전트 컨테이너 시작 — root 확인 · 비밀값 확인 · 에이전트·호스트 git 설정 · 부품 맞추기(호스트 uid) · 에이전트 실행 (SPEC 공통/6 §9)
set -e

deny() { echo "[거부] $1" >&2; exit 1; }

# git·gh 설정. 에이전트(root)의 집과 호스트 uid 의 집에 한 벌씩 — 서버 저장소에 쓰는 git 은 호스트 uid 로 돈다
git_setup() {
  # 저장소 주인이 다른 uid 라 git 이 「남의 폴더」라며 거부한다
  git config --global --add safe.directory '*'
  git config --global user.name "${AUTHORING_GIT_NAME:-test-platform authoring}"
  git config --global user.email "${AUTHORING_GIT_EMAIL:-authoring@test-platform.invalid}"
  # push·fetch 는 GH_TOKEN 으로 한다. 자식에게는 자식환경이 빈 credential.helper 와 가짜 토큰을 준다
  gh auth setup-git
  # 서버 저장소 원격이 ssh(git@github.com:…)여도 https 로 돌린다 — 컨테이너에는 ssh 키가 없다
  git config --global url."https://github.com/".insteadOf "git@github.com:"
  git config --global --add url."https://github.com/".insteadOf "ssh://git@github.com/"
}

# 호스트 uid 로 다시 불린 경우 — 그 집에 설정만 하고 끝낸다
if [ "${1:-}" = git-setup ]; then
  cd /
  git_setup
  exit 0
fi

# **root 로 켠다** (2026-09-24) — 자식 claude 를 다른 uid 로 띄워야 /proc/<pid>/environ 으로 에이전트의 토큰을 못 읽는다
[ "$(id -u)" = 0 ] || deny "root 로 켜야 한다 — docker-compose.yml 의 author 에 user: 가 있으면 지워라 (docs/SETUP.md §8)"
case "${HOST_UID:-}" in ''|*[!0-9]*) deny "HOST_UID 가 숫자가 아니다 — 서버 저장소 주인의 id -u 를 .env 에 적어라" ;; esac
HOST_GID="${HOST_GID:-$HOST_UID}"
case "$HOST_GID" in *[!0-9]*) deny "HOST_GID 가 숫자가 아니다 — 서버 저장소 주인의 id -g 를 .env 에 적어라" ;; esac
case "${AUTHORING_CHILD_UID:-}" in ''|*[!0-9]*) deny "AUTHORING_CHILD_UID 가 숫자가 아니다 — 비우면 자식이 root 로 돈다" ;; esac
# 호스트 uid 로 도는 것에는 에이전트·Claude 토큰 · API 크레딧 키를 안 넘긴다 — 도커 호스트의 같은 uid 가 environ 을 읽고, 부품 설치 스크립트는 남의 코드다.
# GitHub 토큰은 git 설정(gh auth setup-git)에 필요해 남기고, 부품 맞추기에서는 따로 뺀다
as_host() {
  setpriv --reuid="$HOST_UID" --regid="$HOST_GID" --clear-groups \
    env -u AUTHORING_AGENT_TOKEN -u CLAUDE_CODE_OAUTH_TOKEN -u AUTHORING_CREDIT_KEY HOME="$HOST_HOME" TMPDIR=/tmp "$@"
}

# 켤 때마다 비우고 시작한다 — 재시작하면 남은 .gitconfig 에 insteadOf 가 겹쳐 git config 가 죽고(set -e),
# 앞에서 남긴 설정이 다음으로 이어지지 않는다
export HOME=/tmp/author-home
export HOST_HOME=/tmp/author-host-home
rm -rf "$HOME" "$HOST_HOME"
mkdir -p "$HOME/.claude" "$HOME/tmp" "$HOST_HOME"
chmod 700 "$HOME"
# root 의 임시 자리를 공용 /tmp 밖에 둔다 — 자식이 /tmp 에 심은 것(node_modules·캐시)을 root 가 줍지 않게
export TMPDIR="$HOME/tmp"
chown "$HOST_UID:$HOST_GID" "$HOST_HOME"
chmod 700 "$HOST_HOME"
# 설정은 저장소 밖에서 한다 — git 은 --global 이어도 지금 폴더의 저장소를 먼저 찾고, 거기가 깨져 있으면 죽는다
cd /

# 구독 토큰인지 모양으로 본다 — API 키(sk-ant-api…)면 실비로 청구된다. 추가 비용 0 이 전제다
case "${CLAUDE_CODE_OAUTH_TOKEN:-}" in
  sk-ant-oat*) ;;
  *) deny "CLAUDE_CODE_OAUTH_TOKEN 이 구독 토큰(sk-ant-oat…)이 아니다. claude setup-token 으로 만든 값을 .env 에 넣어라 (docs/SETUP.md §8)" ;;
esac
[ -n "${GH_TOKEN:-}" ] || deny "GH_TOKEN 이 비어 있다. PR 열기·병합 권한 토큰을 .env 에 넣어라 (docs/SETUP.md §8)"
[ -n "${AUTHORING_AGENT_TOKEN:-}" ] || deny "AUTHORING_AGENT_TOKEN 이 비어 있다. 설정 > 계정 > 작성 계정 > 에이전트 토큰 [발급] 값을 .env 에 넣어라"

git_setup
as_host /usr/local/bin/authoring-start git-setup

# fun QA 전용 컨테이너(author-funqa)는 서버 저장소를 /origin 에 읽기 전용으로 붙인다. 서버 저장소는 1분마다 업데이트되는데(pull timer · 반영 뒤 당기기)
# 측정은 맵마다 프로세스를 띄우며 코드를 다시 읽는다 — 켤 때 버전으로 끝까지 실행하게 /repo 에 한 벌 복사한다 (SPEC 공통/6 §9)
if [ -e /origin/.git ]; then
  find /repo -mindepth 1 -maxdepth 1 ! -name node_modules -exec rm -rf {} +
  git init -q -b main /repo
  git -C /repo fetch -q /origin HEAD
  git -C /repo reset -q --hard FETCH_HEAD
  git -C /repo remote add origin "$(git -C /origin remote get-url origin)"
  echo "[작성] 서버 저장소를 복사했다 — $(git -C /repo log -1 --format='%h %s')"
fi

# 선행검사가 사용자 설정 자리에서 셸이 열려 있는지 본다. 자식은 작업마다 새 집에 따로 받는다
printf '{"permissions":{"allow":["Bash(*)"]}}\n' > "$HOME/.claude/settings.json"

# 부품은 호스트 uid 소유 0755 — 자식 uid 가 부품에 못 쓴다(쓰면 다음에 켤 때 root 가 그 코드를 돌린다)
chown "$HOST_UID:$HOST_GID" /repo/node_modules
chmod 755 /repo/node_modules
# lock 이 바뀌었으면 부품을 다시 맞춘다 — 볼륨은 처음 한 번만 채워져 이전 버전이 남는다 (2026-09-23 계획 검토)
new_sha=$(sha256sum /repo/package-lock.json | cut -d' ' -f1)
old_sha=$(cat /repo/node_modules/.lock-sha256 2>/dev/null || true)
if [ "$new_sha" != "$old_sha" ]; then
  echo "[작성] 부품을 맞춘다 (package-lock 이 바뀌었다) — 처음엔 1~2분 걸린다"
  # 부품의 설치 스크립트가 돈다 — GitHub 토큰도 빼고 돌린다
  as_host env -u GH_TOKEN sh -c 'cd /repo && npm ci --no-audit --no-fund'
  as_host sh -c "echo $new_sha > /repo/node_modules/.lock-sha256"
fi

echo "[작성] Claude CLI $(claude --version 2>/dev/null || echo '없음') — 켜면 에이전트가 ${AUTHORING_CLAUDE_VERSION:-stable} 로 올린다(끄려면 AUTHORING_CLAUDE_AUTOUPDATE=0)"
mkdir -p /work
chmod 755 /work
cd /repo
# npx 를 거치면 npm · sh · tsx 프로세스가 앞에 더 떠 메모리를 잡는다 (SPEC 공통/6 §9).
# npx 가 앞에 붙여 주던 부품 명령 자리는 그대로 둔다 — 자식 세션이 PATH 를 물려받아 tsc · playwright 를 이름만으로 부를 수 있었다
export PATH="/repo/node_modules/.bin:$PATH"
exec node --import tsx scripts/authoring-agent.ts
