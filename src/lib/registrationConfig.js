// Keep these values synchronized with supabase/manual/01-role-and-registration.sql
// and supabase/functions/submit-registration/index.ts.
export const MIN_TEAM_SIZE = 4;
export const MAX_TEAM_SIZE = 5;
export const DEFAULT_TEAM_SIZE = MIN_TEAM_SIZE;
export const REGISTRATION_FEE_PER_PERSON = 400;

export function registrationFee(participantCount) {
  if (!Number.isInteger(participantCount) || participantCount < MIN_TEAM_SIZE || participantCount > MAX_TEAM_SIZE) {
    throw new RangeError(`A team must contain ${MIN_TEAM_SIZE} or ${MAX_TEAM_SIZE} participants.`);
  }
  return participantCount * REGISTRATION_FEE_PER_PERSON;
}
