BEGIN;
--;;
ALTER TABLE case_study
DROP COLUMN IF EXISTS plastic_pollution_challenges,
DROP COLUMN IF EXISTS interventions,
DROP COLUMN IF EXISTS success_stories,
DROP COLUMN IF EXISTS lessons_learned;
--;;
COMMIT;
