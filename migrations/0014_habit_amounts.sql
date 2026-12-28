-- Habits can record a number with each check-in, e.g. minutes studied.
-- unit: NULL = just tick it, 'min' = minutes, anything else is the word shown after the number ("glasses").
-- amount: NULL on days that were only ticked. Existing habits and check-ins keep working as before.
ALTER TABLE habits ADD COLUMN unit TEXT;
ALTER TABLE habit_checkins ADD COLUMN amount INTEGER;
