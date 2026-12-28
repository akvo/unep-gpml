BEGIN;
--;;
ALTER TABLE case_study
ADD COLUMN plastic_pollution_challenges TEXT,
ADD COLUMN interventions TEXT,
ADD COLUMN success_stories TEXT,
ADD COLUMN lessons_learned TEXT;
--;;
COMMIT;
