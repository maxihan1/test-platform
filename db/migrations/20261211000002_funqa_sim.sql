-- fun QA 싱크 측정 도구(scripts/funqa-sync)의 시뮬 · 게임 데이터 표 여섯 (docs/spec/공통/4-데이터모델.md "fun QA 시뮬 · 게임 데이터 표" · FQS-F2-05)

-- migrate:up

-- 빌드마다 빌드에서 뽑은 값 전체와 맵 계산 재료. 맵 모델이 어느 빌드 값으로 만들어졌는지 남긴다
CREATE TABLE funqa_build_data (
  id           BIGSERIAL   PRIMARY KEY,
  service_id   BIGINT      NOT NULL REFERENCES service(id) ON DELETE CASCADE,
  build_id     BIGINT      UNIQUE REFERENCES app_build(id) ON DELETE SET NULL,   -- 서버가 오래된 빌드를 정리하면 비고 build_no 가 남는다
  build_no     TEXT        NOT NULL,   -- app_build.build_no 사본. 몬테카를로 --build 가 이 칸으로 찾는다
  build_values JSONB       NOT NULL CHECK (jsonb_typeof(build_values) = 'object'),   -- build.json 전체
  calc         JSONB       NOT NULL CHECK (jsonb_typeof(calc) = 'object'),           -- 파일 이름("calc/winter.json" · "plant-blocking.json") → 내용
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (service_id, build_no)
);

-- 빌드 · 맵마다 시뮬이 쓰는 모델과 걷기 격자. 같은 모델 · 격자는 한 줄(hash)
CREATE TABLE funqa_map_model (
  id            BIGSERIAL   PRIMARY KEY,
  service_id    BIGINT      NOT NULL REFERENCES service(id) ON DELETE CASCADE,
  build_data_id BIGINT      NOT NULL REFERENCES funqa_build_data(id) ON DELETE CASCADE,
  map           TEXT        NOT NULL,   -- 맵 키(winter)
  scene         TEXT        NOT NULL,   -- 게임 장면 이름(BossRoom3)
  name          TEXT        NOT NULL,   -- 처음 넣은 파일 이름(winter_lumi · rules_code2_lumi)
  source        TEXT        NOT NULL CHECK (source IN ('build', 'hand')),   -- build 빌드에서 만듦 · hand 손으로 수정
  model         JSONB       NOT NULL CHECK (jsonb_typeof(model) = 'object'),
  grid          JSONB       NOT NULL CHECK (jsonb_typeof(grid) = 'object'),   -- 장면격자 — 모델과 따로 읽어서 빠지기 쉬워 같이 둔다
  hash          TEXT        NOT NULL,   -- model · grid 의 SHA-256
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (build_data_id, hash)
);

-- 실제 플레이 기록과 측정 기록. 원본 JSON 은 통째로 둔다. 같은 빌드의 같은 파일은 한 줄
CREATE TABLE funqa_real_play (
  id         BIGSERIAL   PRIMARY KEY,
  service_id BIGINT      NOT NULL REFERENCES service(id) ON DELETE CASCADE,
  build_id   BIGINT      REFERENCES app_build(id) ON DELETE SET NULL,
  build_no   TEXT        NOT NULL,   -- app_build.build_no 사본
  kind       TEXT        NOT NULL CHECK (kind IN ('play', 'measure')),
  file       TEXT        NOT NULL,   -- 원래 파일 이름(real-out20.json)
  scene      TEXT,                   -- 기록에 맵이 없는 옛 기록은 NULL
  started_at TIMESTAMPTZ,            -- 기록의 시작 시각. 없는 측정 기록은 NULL
  data       JSONB       NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (service_id, build_no, file)
);

-- 작전. 같은 작전은 한 줄(hash)이고 이름은 처음 넣은 것
CREATE TABLE funqa_plan (
  id         BIGSERIAL   PRIMARY KEY,
  service_id BIGINT      NOT NULL REFERENCES service(id) ON DELETE CASCADE,
  name       TEXT        NOT NULL,
  plan       JSONB       NOT NULL CHECK (jsonb_typeof(plan) = 'object'),
  hash       TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (service_id, hash)
);

-- 시뮬 실행 한 번. 회차들이 어느 명령 · 커밋 · 엔진판 · 손 표본으로 나왔는지 남긴다
CREATE TABLE funqa_sim_batch (
  id             BIGSERIAL   PRIMARY KEY,
  service_id     BIGINT      NOT NULL REFERENCES service(id) ON DELETE CASCADE,
  started_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  command        TEXT        NOT NULL,   -- 명령과 옵션
  git_commit     TEXT,
  engine_version INTEGER     NOT NULL,   -- kit gameplay 엔진판
  hand_play_ids  BIGINT[]    NOT NULL DEFAULT '{}'   -- 손 표본으로 쓴 funqa_real_play 번호. 배열이라 외래 키를 걸지 않는다
);

-- 회차 한 줄. 클리어율 같은 집계는 저장하지 않고 이 줄에서 센다. 재현이면 비교한 실제 기록과 행동 기록을 같이 둔다
CREATE TABLE funqa_sim_round (
  id           BIGSERIAL   PRIMARY KEY,
  service_id   BIGINT      NOT NULL REFERENCES service(id) ON DELETE CASCADE,
  batch_id     BIGINT      NOT NULL REFERENCES funqa_sim_batch(id) ON DELETE CASCADE,
  map_model_id BIGINT      NOT NULL REFERENCES funqa_map_model(id) ON DELETE CASCADE,
  plan_id      BIGINT      NOT NULL REFERENCES funqa_plan(id) ON DELETE CASCADE,
  kind         TEXT        NOT NULL CHECK (kind IN ('montecarlo', 'replay')),
  team         TEXT[]      NOT NULL CHECK (cardinality(team) BETWEEN 1 AND 4),   -- 고양이 종류(루미 · 보보 · 캣피)
  roles        TEXT[],                -- 고양이마다 역할. 역할을 안 나눈 회차는 NULL
  hand         JSONB       NOT NULL CHECK (jsonb_typeof(hand) = 'object'),   -- 손 시간 · 걷기 속도
  seed         BIGINT      NOT NULL,   -- 회차 씨앗(보스 기절)
  win          BOOLEAN     NOT NULL,
  lost_wave    TEXT,
  lost_at      REAL,                   -- 진 시각(초)
  wave_hp      REAL[]      NOT NULL,   -- 웨이브마다 끝난 때 세계수
  real_play_id BIGINT      REFERENCES funqa_real_play(id) ON DELETE CASCADE,
  end_diff     REAL,                   -- 재현: 끝 시각 차이(초)
  sync         REAL,                   -- 재현: 싱크(0~1)
  actions      JSONB,                  -- 재현: 행동 기록
  CHECK ((kind = 'replay') = (real_play_id IS NOT NULL)),
  CHECK (kind = 'replay' OR (end_diff IS NULL AND sync IS NULL AND actions IS NULL))
);
CREATE INDEX ON funqa_sim_round (batch_id);
CREATE INDEX ON funqa_sim_round (map_model_id, plan_id);

-- migrate:down

DROP TABLE IF EXISTS funqa_sim_round;
DROP TABLE IF EXISTS funqa_sim_batch;
DROP TABLE IF EXISTS funqa_plan;
DROP TABLE IF EXISTS funqa_real_play;
DROP TABLE IF EXISTS funqa_map_model;
DROP TABLE IF EXISTS funqa_build_data;
