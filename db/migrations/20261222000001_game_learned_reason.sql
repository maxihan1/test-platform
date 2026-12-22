-- 게임 지도 배운 줄(learned.data)의 옛 칸 이름 `까닭` 을 `이유` 로 옮긴다 (도메인/게임-배우기 "칸 이름 변경" 계약 블록 · 2026-12-22 사용자)
-- 서버는 지도 글에 learned 를 그대로 찍어 다음 작성 AI 에게 보여 준다. 옛 칸 이름이 남으면 AI 가 그 단어를 따라 쓴다
-- 두 이름이 다 있으면 새 이름을 남긴다(scripts/authoring-old-keys.ts 와 같다). 코드는 이 뒤로도 옛 이름을 읽는다

-- migrate:up

UPDATE game_element
SET learned = jsonb_set(
      learned,
      '{data}',
      ((learned->'data') - '까닭'::text)
        || CASE WHEN (learned->'data') ? '이유' THEN '{}'::jsonb ELSE jsonb_build_object('이유', learned->'data'->'까닭') END
    ),
    updated_at = now()
WHERE jsonb_typeof(learned->'data') = 'object' AND (learned->'data') ? '까닭';

-- migrate:down

-- 옛 이름을 쓰던 줄은 STAGE(못 가는 이유)와 PLAY(회고)뿐이었다
UPDATE game_element
SET learned = jsonb_set(learned, '{data}', ((learned->'data') - '이유'::text) || jsonb_build_object('까닭', learned->'data'->'이유'))
WHERE kind IN ('STAGE', 'PLAY') AND jsonb_typeof(learned->'data') = 'object' AND (learned->'data') ? '이유';
