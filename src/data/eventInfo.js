import { MIN_TEAM_SIZE, MAX_TEAM_SIZE, REGISTRATION_FEE_PER_PERSON, registrationFee } from "../lib/registrationConfig";

export const eventFacts = {
  date: "09–10 January 2027",
  startTime: "12:00 AM IST",
  venue: "College of Engineering Perumon",
  address: "Perumon, Kollam, Kerala, India",
  duration: "24 hours",
  mode: "Offline",
  teamSize: `${MIN_TEAM_SIZE} or ${MAX_TEAM_SIZE} participants per team, including the leader`,
  registrationFee: `Rs ${REGISTRATION_FEE_PER_PERSON} per participant (Rs ${registrationFee(MIN_TEAM_SIZE).toLocaleString("en-IN")} for ${MIN_TEAM_SIZE}, Rs ${registrationFee(MAX_TEAM_SIZE).toLocaleString("en-IN")} for ${MAX_TEAM_SIZE})`,
  prizePool: "₹45,000",
};

// PLACEHOLDER - replace with real details
export const prizeBreakdown = [
  { place: "1st Prize", amount: "₹25,000", note: "PLACEHOLDER award description" },
  { place: "2nd Prize", amount: "₹12,000", note: "PLACEHOLDER award description" },
  { place: "3rd Prize", amount: "₹8,000", note: "PLACEHOLDER award description" },
];

// PLACEHOLDER - replace with real details
export const eventTracks = [
  { title: "AI & Machine Learning", description: "Build useful, responsible intelligent experiences." },
  { title: "Sustainable Technology", description: "Create practical solutions for a greener future." },
  { title: "Healthcare Innovation", description: "Improve access, awareness, and wellbeing through technology." },
  { title: "Open Innovation", description: "Explore original ideas beyond the listed themes." },
];

// PLACEHOLDER - replace with real details
export const scheduleHighlights = [
  { time: "12:00 AM", title: "Check-in & Opening", description: "Participant check-in and event kickoff." },
  { time: "01:00 AM", title: "Problem Briefing", description: "Track briefing and team planning." },
  { time: "06:00 AM", title: "Mentor Connect", description: "Guidance and progress discussions." },
  { time: "04:00 PM", title: "Prototype Review", description: "Initial solution review and feedback." },
  { time: "11:00 PM", title: "Final Submission", description: "Submit the final project and presentation." },
];

// PLACEHOLDER - replace with real details
export const judgingCriteria = [
  { title: "Innovation", weight: "30%", description: "Originality and creative problem-solving." },
  { title: "Technical Execution", weight: "30%", description: "Working implementation and technical quality." },
  { title: "Impact", weight: "25%", description: "Relevance, usefulness, and potential impact." },
  { title: "Presentation", weight: "15%", description: "Clarity of the demo and communication." },
];

// PLACEHOLDER - replace with real details
export const eventContact = {
  name: "Event Coordination Team",
  email: "cep.synapse.2027@gmail.com",
  phone: "+91 00000 00000",
};

// PLACEHOLDER - replace with real details
export const instructions = [
  { title: "Eligibility", points: ["Open to students from recognised institutions.", "Participants must carry a valid student ID.", "All team members must complete registration.", "Follow the event team's eligibility updates."] },
  { title: "Team Formation", points: [`Teams must have ${MIN_TEAM_SIZE} or ${MAX_TEAM_SIZE} members per team, including the leader.`, "Choose one member as the team leader.", "Every participant must submit accurate details.", "Team changes require organiser approval."] },
  { title: "Registration & Payment", points: ["Submit the online team registration form.", "Enter valid contact details for every participant.", `Pay Rs ${REGISTRATION_FEE_PER_PERSON} per participant (Rs ${registrationFee(MIN_TEAM_SIZE).toLocaleString("en-IN")} for ${MIN_TEAM_SIZE}, Rs ${registrationFee(MAX_TEAM_SIZE).toLocaleString("en-IN")} for ${MAX_TEAM_SIZE}) using the displayed payment method.`, "Upload the transaction reference and payment proof.", "Upload the requested participant ID documents."] },
  { title: "What to Bring", points: ["A laptop for development and demonstration.", "Laptop charger and any required adapters.", "Valid college or institutional ID card.", "Personal essentials and any permitted peripherals."] },
  { title: "Rules & Code of Conduct", points: ["Treat participants, mentors, judges, and volunteers respectfully.", "Follow venue safety and organiser instructions.", "Do not disrupt other teams or event activities.", "Use only permitted equipment and resources."] },
  { title: "Do's & Don'ts", points: ["Do collaborate and ask mentors for guidance.", "Do keep regular backups of your project.", "Don't access another team's devices or work.", "Don't misrepresent your contribution or results."] },
  { title: "Plagiarism & Prior Work", points: ["Your submitted solution must be created during the event.", "Clearly disclose any permitted open-source libraries or assets.", "Do not submit copied projects or another team's work.", "Be ready to explain your implementation and contributions."] },
  { title: "Submission & Judging", points: ["Submit the project before the announced deadline.", "Include source code and a working demonstration.", "Prepare a concise explanation of the problem and solution.", "Judges will assess projects using the published criteria."] },
  { title: "Need Help?", points: ["Contact the event coordination team for assistance.", "Ask a nearby volunteer for venue or logistics support.", "Use the contact details in the Event Details panel.", "Follow official event announcements for updates."] },
];
