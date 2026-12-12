#!/bin/sh
# fun QA 4인 실제 플레이 — 토큰 한 번 · PC 한 번 할당으로 N회 한다. 회마다 게임을 다시 켜 enter4.ts 로 입장하고 고양이 넷의 real.ts 를 같이 띄운다(FQS-F4-03)
# 대신 PAT 는 한 계정에 3시간 10건이라 회마다 받지 않는다. 실행 예:
#   docker exec -d qahub-admin-1 sh -c "TOKEN_ACCOUNT=<계정> /app/measure/f4/run4.sh 3 > /artifacts/funqa-sync/run4.log 2>&1"
# 환경값: R_PLAN(기본 hell-ruins-4p.json) · R_SPEED(캣피 걷기 8). 맵 모델은 고요한 유적지로 고정이다. enter4.ts 가 그 맵으로만 들어가서다
cd "$(dirname "$0")"
mkdir -p /artifacts/funqa-sync /app/tests/cat/helpers && cp /tests/cat/helpers/*.ts /app/tests/cat/helpers/
T=$(npx tsx token.ts) || { echo "토큰 실패"; exit 2; }
export PLATFORM_APPIUM_TOKEN="$T" PLATFORM_APPIUM_URL="$DEVICE_FARM_URL" PLATFORM_GAME_LINK=farm PLATFORM_APPIUM_REQUESTED_BY="fun QA 4인 실제 플레이"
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
  DIR=/artifacts/funqa-sync/real4-$(date +%Y%m%d-%H%M%S)
  mkdir -p "$DIR"
  echo "== $N 회 입장 $(date +%T)"
  if ! timeout 300 npx tsx enter4.ts > "$DIR/enter.log" 2>&1; then echo "입장 실패: $(tail -2 "$DIR/enter.log")"; continue; fi
  tail -1 "$DIR/enter.log"
  for K in 0 1 2 3; do
    FUNQA_CAT=$K timeout 1800 npx tsx real.ts data/stages/ruins_lumi.json "data/${R_PLAN:-hell-ruins-4p.json}" 2 "쌍둥이 꽃,눈 버섯,불 꽃" 1 "${R_SPEED:-8}" "$DIR/cat$K.json" > "$DIR/cat$K.log" 2>&1 &
    eval "P$K=\$!"
  done
  # 웨이브 사이 확인은 0번만 누른다. 0번이 먼저 끝나면 셋이 받침대 앞에서 1800초를 기다리니 60초 뒤 끈다(timeout 이 받은 TERM 을 자식 묶음에 넘긴다)
  wait "$P0"
  for I in $(seq 60); do kill -0 "$P1" 2>/dev/null || kill -0 "$P2" 2>/dev/null || kill -0 "$P3" 2>/dev/null || break; sleep 1; done
  kill "$P1" "$P2" "$P3" 2>/dev/null
  wait
  for K in 0 1 2 3; do echo "고양이 $K: $(tail -1 "$DIR/cat$K.log")"; done
  echo "== $N 회 끝 $(date +%T) $DIR"
done
