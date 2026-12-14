#!/bin/sh
# fun QA 싱크 측정 — admin 컨테이너 안에서 토큰을 한 번 받아 VISION PC 를 잡고 CAT 을 켠 뒤 실제 플레이를 N회(첫 인자 · 기본 1) 하고 반드시 놓는다. 회마다 게임을 다시 켠다.
# 결과는 배포 뒤에도 남는 /artifacts/funqa-sync/ 에 쓴다. 실행 예:
#   docker exec -d qahub-admin-1 sh -c "TOKEN_ACCOUNT=<계정> /app/scripts/funqa-sync/run.sh 3 > /artifacts/funqa-sync/run.log 2>&1"
# 실행마다 대신 PAT 를 1건 받는다 — Auth 는 한 계정에 3시간 10건까지고 지우는 API 가 없어, 짧게 여러 번 돌리면 그 계정의 정식 실행이 토큰을 못 받는다.
# 환경값: TOKEN_ACCOUNT(필수 · 대신 PAT 를 받을 계정) · R_MODEL · R_PLAN(data/ 아래 파일 이름 · 휴리스틱 결과 montecarlo-1p-heuristic.json 이면 모델 맵의 작전 · 다른 맵은 R_MODEL=stages/winter2_lumi.json 처럼 · 맵은 모델이 정한다) · R_CHAR(빌드 캐릭터 번호) · R_CARDS · R_HAND(손 시간 배수) · R_SPEED(걷기 속도)
cd "$(dirname "$0")"
mkdir -p /artifacts/funqa-sync
# CAT 도우미는 컨테이너에 붙은 /tests 에서 가져온다 — /tests 는 /app 밖이라 거기서는 @platform/kit 을 못 찾아 /app/tests 로 복사한다
mkdir -p /app/tests/cat/helpers && cp /tests/cat/helpers/*.ts /app/tests/cat/helpers/
T=$(npx tsx token.ts) || { echo "토큰 실패"; exit 2; }
export PLATFORM_APPIUM_TOKEN="$T" PLATFORM_APPIUM_URL="$DEVICE_FARM_URL" PLATFORM_GAME_LINK=farm PLATFORM_APPIUM_REQUESTED_BY="fun QA 싱크 실제 플레이 측정"
unset T
release_pc() { npx control-cli -s=g close >/dev/null 2>&1; npx control-cli release 2>&1 | tail -2; }
trap release_pc EXIT
npx control-cli hold --pc --minutes 120 2>&1 | tail -1
SERIAL=$(cat .control-cli/held 2>/dev/null | head -1 | tr -d '[:space:]')
[ -n "$SERIAL" ] || exit 3
export PLATFORM_DEVICE_UDID="$SERIAL"
for N in $(seq 1 "${1:-1}"); do
  npx control-cli -s=g close >/dev/null 2>&1
  npx control-cli -s=g open --app "Cats Go" 2>&1 | head -1
  OUT=/artifacts/funqa-sync/real-out-$(date +%Y%m%d-%H%M%S).json
  echo "== $N 회 실제 플레이 시작 $(date +%T)"
  timeout 1000 npx tsx real.ts "data/${R_MODEL:-rules_code2_lumi.json}" "data/${R_PLAN:-best_upgrade_focus_lumi.json}" "${R_CHAR:-0}" "${R_CARDS:-쌍둥이 꽃,불 꽃,아기별꽃}" "${R_HAND:-1}" "${R_SPEED:-6}" "$OUT" 2>&1 | tail -6
  echo "== $N 회 끝 $(date +%T) $OUT"
done
