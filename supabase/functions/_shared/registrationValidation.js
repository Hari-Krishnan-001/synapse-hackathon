export function validateRegistrationRules({
  participantCount,
  paymentAmount,
  emails,
  minTeamSize = 4,
  maxTeamSize = 5,
  feePerPerson = 400,
}) {
  if (!Number.isInteger(participantCount) || participantCount < minTeamSize || participantCount > maxTeamSize) {
    return `A team must contain ${minTeamSize} or ${maxTeamSize} participants including the leader.`;
  }

  const expectedPayment = participantCount * feePerPerson;
  if (Number(paymentAmount) !== expectedPayment) {
    return `The registration fee must be ₹${expectedPayment} for a team of ${participantCount}.`;
  }

  if (!Array.isArray(emails) || emails.length !== participantCount) {
    return "Every participant must provide an email address.";
  }
  const normalizedEmails = emails.map((email) => String(email ?? "").trim().toLowerCase());
  if (normalizedEmails.some((email) => !email) || new Set(normalizedEmails).size !== normalizedEmails.length) {
    return "Each participant must use a different email address.";
  }

  return null;
}
