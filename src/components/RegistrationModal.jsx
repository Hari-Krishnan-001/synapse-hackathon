import { useEffect, useState } from "react";
import {
  X,
  Users,
  ArrowRight,
  MessageCircle,
  CreditCard,
  Copy,
  Check,
  Upload,
  FileText,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import "../styles/registration.css";
import { MIN_TEAM_SIZE, MAX_TEAM_SIZE, DEFAULT_TEAM_SIZE, REGISTRATION_FEE_PER_PERSON, registrationFee } from "../lib/registrationConfig";

const WHATSAPP_GROUP_URL =
  "https://chat.whatsapp.com/F6seXvDO7b21g2Mt2gRQJi?s=cl&p=a&ilr=0";

const UPI_ID = "917736053914@federal";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function RegistrationModal({ isOpen, onClose }) {
  const [teamName, setTeamName] = useState("");
  const [college, setCollege] = useState("");

  const [leader, setLeader] = useState({
    name: "",
    email: "",
    phone: "",
    idCard: null,
  });

  const [members, setMembers] = useState([
  {
    name: "",
    email: "",
    phone: "",
    idCard: null
  },
  {
    name: "",
    email: "",
    phone: "",
    idCard: null
  },
  {
    name: "",
    email: "",
    phone: "",
    idCard: null
  },
  {
    name: "",
    email: "",
    phone: "",
    idCard: null
  }
]);
  const [teamSize, setTeamSize] = useState(DEFAULT_TEAM_SIZE);

  const [transactionId, setTransactionId] = useState("");
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [paymentScreenshot, setPaymentScreenshot] = useState(null);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [generatedTeamCode, setGeneratedTeamCode] = useState("");
  const [error, setError] = useState("");
  const [emailErrors, setEmailErrors] = useState({});

  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;

    const scrollY = window.scrollY;
    const body = document.body;
    const html = document.documentElement;
    const previousBodyStyles = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
    };
    const previousHtmlStyles = {
      overflow: html.style.overflow,
      overscrollBehavior: html.style.overscrollBehavior,
    };

    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";

    return () => {
      Object.assign(body.style, previousBodyStyles);
      Object.assign(html.style, previousHtmlStyles);
      window.scrollTo(0, scrollY);
    };
  }, [isOpen]);

  const activeMembers = members.slice(0, teamSize - 1);
  const totalParticipants = teamSize;
  const totalAmount = registrationFee(totalParticipants);

  const isValidIndianPhone = (value) => /^[6-9]\d{9}$/.test(String(value || "").replace(/\D/g, ""));
  const getEmailError = (value) => {
    if (!value.trim()) return "Email address is required.";
    if (value !== value.trim()) return "Remove spaces before or after the email address.";
    const normalized = value.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(normalized)) return "Invalid email format. Use name@example.com.";
    const domain = normalized.split("@")[1];
    if (!domain || domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) return "Invalid email domain.";
    return "";
  };
  const validateEmailField = (key, value) => setEmailErrors((previous) => ({ ...previous, [key]: getEmailError(value) }));
  const getTeamEmailErrors = () => {
    const entries = [["leader", leader.email], ...activeMembers.map((member, index) => [String(index), member.email])];
    const errors = {};
    entries.forEach(([key, value]) => { const issue = getEmailError(value); if (issue) errors[key] = issue; });
    const seen = new Set();
    entries.forEach(([key, value]) => {
      const normalized = value.trim().toLowerCase();
      if (!normalized) return;
      if (seen.has(normalized)) errors[key] = "This email is already used by another participant in this team.";
      else seen.add(normalized);
    });
    return errors;
  };

  if (!isOpen) {
    return null;
  }

  const updateLeader = (field, value) => {
    setLeader((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const updateMember = (index, field, value) => {
    setMembers((previous) =>
      previous.map((member, memberIndex) =>
        memberIndex === index
          ? {
              ...member,
              [field]: value,
            }
          : member
      )
    );
  };

  const validateFile = (file, label) => {
    if (!file) {
      return false;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError(
        `${label} must be 5 MB or smaller.`
      );
      return false;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError(
        `${label} must be a JPG, PNG, WEBP, or PDF file.`
      );
      return false;
    }

    return true;
  };

  const handleLeaderFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!validateFile(file, "Leader ID proof")) {
      event.target.value = "";
      return;
    }

    setError("");

    setLeader((previous) => ({
      ...previous,
      idCard: file,
    }));
  };

  const handleMemberFileChange = (index, event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (
      !validateFile(
        file,
        `Member ${index + 2} ID proof`
      )
    ) {
      event.target.value = "";
      return;
    }

    setError("");

    updateMember(index, "idCard", file);
  };

  const handlePaymentScreenshotChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (
      !validateFile(
        file,
        "Payment screenshot"
      )
    ) {
      event.target.value = "";
      return;
    }

    setError("");
    setPaymentScreenshot(file);
  };

  // Three participant records are required; the fourth member record is optional for a five-person team.

  const copyUpiId = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (copyError) {
      console.error(
        "Unable to copy UPI ID:",
        copyError
      );

      setError(
        "Unable to copy the UPI ID. Please copy it manually."
      );
    }
  };

  const resetForm = () => {
    setTeamName("");
    setCollege("");

    setLeader({
      name: "",
      email: "",
      phone: "",
      idCard: null,
    });

    setMembers([
  {
    name: "",
    email: "",
    phone: "",
    idCard: null
  },
  {
    name: "",
    email: "",
    phone: "",
    idCard: null
  },
  {
    name: "",
    email: "",
    phone: "",
    idCard: null
  },
  {
    name: "",
    email: "",
    phone: "",
    idCard: null
  }
]);
    setTeamSize(DEFAULT_TEAM_SIZE);

    setTransactionId("");
    setPaymentCompleted(false);
    setPaymentScreenshot(null);

    setError("");
    setEmailErrors({});
    setSuccess(false);
    setGeneratedTeamCode("");
    setCopied(false);
  };

  const handleClose = () => {
    if (loading) {
      return;
    }

    resetForm();
    onClose();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!teamName.trim()) {
      setError("Please enter a team name.");
      return;
    }

    if (!college.trim()) {
      setError(
        "Please enter your college name."
      );
      return;
    }

    if (!leader.name.trim()) {
      setError(
        "Please enter the team leader's name."
      );
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(leader.email.trim())) {
      setError(
        "Please enter a valid email address for the team leader."
      );
      return;
    }

    if (!isValidIndianPhone(leader.phone)) {
      setError("Enter a valid 10-digit Indian mobile number for the team leader (starting with 6–9).");
      return;
    }

    if (!leader.idCard) {
      setError(
        "Please upload the team leader's ID proof."
      );
      return;
    }

    const currentEmailErrors = getTeamEmailErrors();
    setEmailErrors(currentEmailErrors);
    if (Object.keys(currentEmailErrors).length) {
      setError("Please correct the highlighted email fields.");
      return;
    }

    const incompleteMember = activeMembers.find(
      (member) =>
        !member.name.trim() ||
        !member.email.trim() ||
        !member.phone.trim()
    );

    if (incompleteMember) {
      setError("Please complete the details of all team members.");
      return;
    }

    const invalidMemberIndex = activeMembers.findIndex((member) => !isValidIndianPhone(member.phone));
    if (invalidMemberIndex !== -1) {
      setError(`Enter a valid 10-digit Indian mobile number for Member ${invalidMemberIndex + 2} (starting with 6–9).`);
      return;
    }

    const missingMemberId = activeMembers.find(
      (member) => !member.idCard
    );

    if (missingMemberId) {
      const missingIndex = activeMembers.findIndex(
        (member) => !member.idCard
      );

      setError(
        `Please upload the ID proof for Member ${
          missingIndex + 2
        }.`
      );
      return;
    }

    if (!paymentScreenshot) {
      setError(
        "Please upload the payment screenshot."
      );
      return;
    }

    if (!transactionId.trim()) {
      setError(
        "Please enter your payment transaction ID."
      );
      return;
    }

    if (!paymentCompleted) {
      setError(
        "Please complete the payment and confirm it below."
      );
      return;
    }

    if (loading) return;
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("payload", JSON.stringify({
        teamName: teamName.trim(),
        college: college.trim(),
        leaderName: leader.name.trim(),
        leaderEmail: leader.email.trim().toLowerCase(),
        leaderPhone: leader.phone.trim(),
        transactionId: transactionId.trim(),
        paymentAmount: totalAmount,
        members: activeMembers.map(({ name, email, phone }) => ({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
        })),
      }));
      formData.append("leaderId", leader.idCard);
      activeMembers.forEach((member, index) => {
        formData.append(`memberId${index}`, member.idCard);
      });
      formData.append("paymentScreenshot", paymentScreenshot);

      const { data, error: functionError } = await supabase.functions.invoke(
        "submit-registration",
        { body: formData }
      );

      if (functionError) {
        let message = functionError.message || "Registration failed.";
        try {
          const response = functionError.context;
          if (response && typeof response.json === "function") {
            const body = await response.json();
            if (body?.error) message = body.error;
          }
        } catch {
          // Keep the original function error.
        }
        throw new Error(message);
      }

      if (!data?.success || !data?.teamCode) {
        throw new Error(data?.error || "The server did not confirm registration.");
      }

      setGeneratedTeamCode(data.teamCode);
      setSuccess(true);
      window.dispatchEvent(new CustomEvent("registration-complete"));
    } catch (submissionError) {
      console.error(
        "Registration error:",
        submissionError
      );

      const submissionMessage = submissionError?.message || "Registration failed. Please try again.";
      setError(submissionMessage);
      const duplicateMatch = submissionMessage.match(/Email (.+) is already registered/i);
      if (duplicateMatch) {
        const duplicateEmail = duplicateMatch[1].trim().toLowerCase();
        const nextEmailErrors = {};
        if (leader.email.trim().toLowerCase() === duplicateEmail) nextEmailErrors.leader = "This email is already registered with another team.";
        members.forEach((member, index) => {
          if (member.email.trim().toLowerCase() === duplicateEmail) nextEmailErrors[String(index)] = "This email is already registered with another team.";
        });
        setEmailErrors(nextEmailErrors);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="registration-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="registration-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className="registration-modal">
        <button
          type="button"
          className="registration-close"
          aria-label="Close registration"
          onClick={handleClose}
        >
          <X size={21} />
        </button>

        {success ? (
          <div className="registration-success">
            <div className="registration-success-icon">
              ✓
            </div>

            <p className="registration-eyebrow">
              REGISTRATION COMPLETE
            </p>

            <h2>You're in!</h2>

            <p>
              Your team has been successfully
              registered for SYNAPSE Hackathon
              2027.
            </p>

            <div className="registration-success-team">
              <span>TEAM</span>
              <strong>{teamName}</strong>
            </div>

            <div className="registration-success-team">
              <span>TEAM CODE</span>
              <strong>{generatedTeamCode}</strong>
            </div>

            <div className="registration-success-team">
              <span>PARTICIPANTS</span>
              <strong>{totalParticipants}</strong>
            </div>

            <div className="registration-success-team">
              <span>PAYMENT</span>
              <strong>₹{totalAmount}</strong>
            </div>

            <div className="registration-success-team">
              <span>PAYMENT STATUS</span>
              <strong>SUBMITTED</strong>
            </div>

            <div className="registration-success-actions">
              <a
                href={WHATSAPP_GROUP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="registration-whatsapp-button"
              >
                <MessageCircle size={18} />
                Join WhatsApp Group
                <ArrowRight size={18} />
              </a>

              <button
                type="button"
                className="registration-submit"
                onClick={handleClose}
              >
                Done
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="registration-header">
              <p className="registration-eyebrow">
                SYNAPSE HACKATHON 2027
              </p>

              <h2 id="registration-title">
                Register Your Team
              </h2>

              <p>
                Build your team and secure your place
                at SYNAPSE 2027. Registration fee: ₹400 per participant.
              </p>
            </div>

            <form
              className="registration-form"
              onSubmit={handleSubmit}
            >
              {/* TEAM DETAILS */}
              <section className="registration-section">
                <div className="registration-section-title">
                  <Users size={18} />
                  <span>TEAM DETAILS</span>
                </div>

                <div className="registration-grid">
                  <label>
                    <span>Team Name</span>

                    <input
                      type="text"
                      value={teamName}
                      onChange={(event) =>
                        setTeamName(
                          event.target.value.replace(/\D/g, "").slice(0, 10)
                        )
                      }
                      placeholder="Enter team name"
                      required
                    />
                  </label>

                  <label>
                    <span>
                      College / Institution
                    </span>

                    <input
                      type="text"
                      value={college}
                      onChange={(event) =>
                        setCollege(
                          event.target.value
                        )
                      }
                      placeholder="Enter college name"
                      required
                    />
                  </label>
                </div>
              </section>

              {/* TEAM LEADER */}
              <section className="registration-section">
                <div className="registration-section-title">
                  <Users size={18} />
                  <span>TEAM LEADER</span>
                </div>

                <div className="registration-grid">
                  <label>
                    <span>Full Name</span>

                    <input
                      type="text"
                      value={leader.name}
                      onChange={(event) =>
                        updateLeader(
                          "name",
                          event.target.value
                        )
                      }
                      placeholder="Leader name" maxLength={100}
                      required
                    />
                  </label>

                  <label>
                    <span>Email</span>

                    <input
                      type="email"
                      value={leader.email}
                      onChange={(event) => {
                        updateLeader("email", event.target.value);
                        validateEmailField("leader", event.target.value);
                      }}
                      onBlur={() => validateEmailField("leader", leader.email)}
                      placeholder="leader@example.com" maxLength={254}
                      autoCapitalize="none" autoCorrect="off" spellCheck={false}
                      aria-invalid={Boolean(emailErrors.leader)}
                      aria-describedby={emailErrors.leader ? "leader-email-error" : undefined}
                      required
                    />
                    {emailErrors.leader && <small id="leader-email-error" className="registration-field-error" role="alert">{emailErrors.leader}</small>}
                  </label>

                  <label>
                    <span>Phone</span>

                    <input
                      type="tel"
                      inputMode="numeric"
                      pattern="[6-9][0-9]{9}"
                      minLength={10}
                      maxLength={10}
                      value={leader.phone}
                      onChange={(event) =>
                        updateLeader(
                          "phone",
                          event.target.value.replace(/\D/g, "").slice(0, 10)
                        )
                      }
                      placeholder="10-digit mobile number"
                      required
                    />
                  </label>
                </div>

                {/* LEADER ID */}
                <div className="registration-upload-field">
                  <label>
                    <span>
                      Leader ID Proof{" "}
                      <b>*</b>
                    </span>

                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      onChange={
                        handleLeaderFileChange
                      }
                      required
                    />

                    <div className="registration-upload-box">
                      <Upload size={18} />

                      <div>
                        <strong>
                          {leader.idCard
                            ? leader.idCard.name
                            : "Upload Leader ID Proof"}
                        </strong>

                        <small>
                          JPG, PNG, WEBP or PDF •
                          Max 5 MB
                        </small>
                      </div>
                    </div>
                  </label>
                </div>
              </section>

              {/* TEAM MEMBERS */}
              <section className="registration-section">
                <div className="registration-members-heading">
                  <div className="registration-section-title">
                    <Users size={18} />

                    <span>
                      TEAM MEMBERS (
                      {totalParticipants}/5)
                    </span>
                  </div>


                </div>

                <p className="registration-helper">
                  Teams must have {MIN_TEAM_SIZE} or {MAX_TEAM_SIZE} participants in total, including the team leader.
                </p>
                {teamSize === MIN_TEAM_SIZE ? (
                  <button
                    type="button"
                    className="registration-team-size-option"
                    onClick={() => { setTeamSize(MAX_TEAM_SIZE); setError(""); setEmailErrors({}); }}
                  >
                    + Add 5th participant
                  </button>
                ) : (
                  <button
                    type="button"
                    className="registration-team-size-option"
                    onClick={() => { setMembers((previous) => previous.map((member, index) => index === MAX_TEAM_SIZE - 2 ? { name: "", email: "", phone: "", idCard: null } : member)); setTeamSize(MIN_TEAM_SIZE); setError(""); setEmailErrors({}); }}
                  >
                    − Remove 5th participant
                  </button>
                )}

                <div className="registration-members">
                  {activeMembers.map(
                    (member, index) => (
                      <div
                        className="registration-member"
                        key={index}
                      >
                        <div className="registration-member-top">
                          <strong>
                            Member {index + 2}
                          </strong>
                        </div>

                        <div className="registration-grid">
                          <label>
                            <span>
                              Full Name
                            </span>

                            <input
                              type="text"
                              value={member.name}
                              onChange={(
                                event
                              ) =>
                                updateMember(
                                  index,
                                  "name",
                                  event.target.value.slice(0, 100)
                                )
                              }
                              placeholder="Member name"
                              maxLength={100}
                              required
                            />
                          </label>

                          <label>
                            <span>Email</span>

                            <input
                              type="email"
                              value={member.email}
                              onChange={(
                                event
                              ) =>
                                updateMember(
                                  index,
                                  "email",
                                  event.target.value.slice(0, 254)
                                )
                              }
                              placeholder="member@example.com" maxLength={254}
                              required
                            />
                          {emailErrors[String(index)] && <small className="registration-field-error" role="alert">{emailErrors[String(index)]}</small>}
                              </label>

                          <label>
                            <span>Phone</span>

                            <input
                              type="tel"
                              inputMode="numeric"
                              pattern="[6-9][0-9]{9}"
                              minLength={10}
                              maxLength={10}
                              value={member.phone}
                              onChange={(
                                event
                              ) =>
                                updateMember(
                                  index,
                                  "phone",
                                  event.target.value.replace(/\D/g, "").slice(0, 10)
                                )
                              }
                              placeholder="10-digit mobile number"
                              required
                            />
                          </label>
                        </div>

                        {/* MEMBER ID */}
                        <div className="registration-upload-field">
                          <label>
                            <span>
                              ID Proof{" "}
                              <b>*</b>
                            </span>

                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,.pdf"
                              onChange={(event) =>
                                handleMemberFileChange(
                                  index,
                                  event
                                )
                              }
                              required
                            />

                            <div className="registration-upload-box">
                              <Upload size={18} />

                              <div>
                                <strong>
                                  {member.idCard
                                    ? member
                                        .idCard
                                        .name
                                    : `Upload Member ${
                                        index + 2
                                      } ID Proof`}
                                </strong>

                                <small>
                                  JPG, PNG, WEBP or
                                  PDF • Max 5 MB
                                </small>
                              </div>
                            </div>
                          </label>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </section>

              {/* PAYMENT SECTION */}
              <section className="registration-section registration-payment-section">
                <div className="registration-section-title">
                  <CreditCard size={18} />
                  <span>PAYMENT</span>
                </div>

                <p className="registration-helper">
                  Complete the payment using the QR
                  code below and upload the payment
                  screenshot with your transaction ID.
                </p>

                {/* TOTAL AMOUNT */}
                <div className="registration-payment-amount">
                  <div>
                    <span>
                      REGISTRATION FEE
                    </span>

                    <strong>
                      ₹{REGISTRATION_FEE_PER_PERSON}
                      <small>/ participant</small>
                    </strong>
                  </div>

                  <div>
                    <span>
                      TOTAL FOR {totalParticipants}{" "}
                      PARTICIPANTS
                    </span>

                    <strong>
                      ₹{totalAmount}
                    </strong>
                  </div>
                </div>

                <div className="registration-payment-card">
                  <div className="registration-payment-qr">
                    <img
                      src="/payment-qr.png"
                      alt="Synapse Hackathon UPI Payment QR Code"
                    />
                  </div>

                  <div className="registration-payment-info">
                    <span className="registration-payment-label">
                      PAY USING ANY UPI APP
                    </span>

                    <div className="registration-upi-box">
                      <div>
                        <span>UPI ID</span>

                        <strong>
                          {UPI_ID}
                        </strong>
                      </div>

                      <button
                        type="button"
                        className="registration-copy-button"
                        onClick={copyUpiId}
                        aria-label="Copy UPI ID"
                      >
                        {copied ? (
                          <>
                            <Check size={16} />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy size={16} />
                            Copy
                          </>
                        )}
                      </button>
                    </div>

                    <p className="registration-payment-name">
                      Account Name:{" "}
                      <strong>
                        HARIKRISHNAN US
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="registration-payment-fields">
                  {/* TRANSACTION ID */}
                  <label>
                    <span>
                      Transaction ID{" "}
                      <b>*</b>
                    </span>

                    <input
                      type="text"
                      value={transactionId}
                      onChange={(event) =>
                        setTransactionId(
                          event.target.value
                        )
                      }
                      placeholder="Enter payment transaction ID"
                      autoComplete="off"
                      required
                    />
                  </label>

                  {/* PAYMENT SCREENSHOT */}
                  <div className="registration-upload-field">
                    <label>
                      <span>
                        Payment Screenshot{" "}
                        <b>*</b>
                      </span>

                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,.pdf"
                        onChange={
                          handlePaymentScreenshotChange
                        }
                        required
                      />

                      <div className="registration-upload-box">
                        {paymentScreenshot ? (
                          <FileText size={18} />
                        ) : (
                          <Upload size={18} />
                        )}

                        <div>
                          <strong>
                            {paymentScreenshot
                              ? paymentScreenshot.name
                              : "Upload Payment Screenshot"}
                          </strong>

                          <small>
                            JPG, PNG, WEBP or PDF •
                            Max 5 MB
                          </small>
                        </div>
                      </div>
                    </label>
                  </div>

                  {/* CONFIRMATION */}
                  <label className="registration-payment-confirm">
                    <input
                      type="checkbox"
                      checked={paymentCompleted}
                      onChange={(event) =>
                        setPaymentCompleted(
                          event.target.checked
                        )
                      }
                    />

                    <span>
                      I have completed the payment
                      of{" "}
                      <strong>
                        ₹{totalAmount}
                      </strong>{" "}
                      and entered the correct
                      transaction ID.
                    </span>
                  </label>
                </div>
              </section>

              {error && (
                <div className="registration-error">
                  {error}
                </div>
              )}

              {/* FOOTER */}
              <div className="registration-footer">
                <div className="registration-count">
                  <span>
                    Total Participants
                  </span>

                  <strong>
                    {totalParticipants}
                  </strong>

                  <small>
                    Total Amount: ₹{totalAmount}
                  </small>
                </div>

                <button
                  type="submit"
                  className="registration-submit"
                  disabled={loading}
                >
                  {loading
                    ? "Registering..."
                    : "Complete Registration"}

                  {!loading && (
                    <ArrowRight size={18} />
                  )}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default RegistrationModal;