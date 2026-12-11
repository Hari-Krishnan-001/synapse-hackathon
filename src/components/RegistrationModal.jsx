import { useEffect, useRef, useState } from "react";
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
  Mail,
  ShieldCheck,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import "../styles/registration.css";

const REGISTRATION_FEE_PER_PERSON = 400;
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

  const [members, setMembers] = useState(
    Array.from({ length: 4 }, () => ({
      name: "",
      email: "",
      phone: "",
      idCard: null,
    }))
  );
  const [teamSize, setTeamSize] = useState(4);

  const [transactionId, setTransactionId] = useState("");
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [paymentConfirmShake, setPaymentConfirmShake] = useState(false);
  const [paymentScreenshot, setPaymentScreenshot] = useState(null);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [generatedTeamCode, setGeneratedTeamCode] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [siteConfig, setSiteConfig] = useState(null);
  const modalRef = useRef(null);
  const submissionRef = useRef({ fingerprint: "", key: "" });

  useEffect(() => {
    if (success && modalRef.current) {
      modalRef.current.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [success]);

  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;
    supabase.from("site_contact_config").select("*").eq("id", "synapse").maybeSingle()
      .then(({ data, error: configError }) => {
        if (active && !configError) setSiteConfig(data);
      });
    return () => { active = false; };
  }, [isOpen]);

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

  const totalParticipants = teamSize;
  const activeMembers = members.slice(0, teamSize - 1);
  const totalAmount =
    totalParticipants * REGISTRATION_FEE_PER_PERSON;

  const isValidIndianPhone = (value) => /^[6-9]\d{9}$/.test(String(value || "").replace(/\D/g, ""));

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

  // Teams can register with four or five participants, including the leader.

  const copyUpiId = async () => {
    try {
      if (!siteConfig?.upi_id) throw new Error("Payment details are not available.");
      await navigator.clipboard.writeText(siteConfig.upi_id);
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

    setMembers(Array.from({ length: 4 }, () => ({ name: "", email: "", phone: "", idCard: null })));
    setTeamSize(4);

    setTransactionId("");
    setPaymentCompleted(false);
    setPaymentScreenshot(null);

    setError("");
    setSuccess(false);
    setGeneratedTeamCode("");
    setCopied(false);
    submissionRef.current = { fingerprint: "", key: "" };
    try { sessionStorage.removeItem("synapse-registration-idempotency"); } catch {}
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

    if (!siteConfig?.upi_id || !siteConfig?.payment_qr_url) {
      setError("Payment details are temporarily unavailable. Please try again later.");
      return;
    }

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

    if (!leader.email.trim()) {
      setError(
        "Please enter the team leader's email."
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

    const participantEmails = [leader.email, ...activeMembers.map((member) => member.email)]
      .map((email) => String(email || "").trim().toLowerCase());
    const emailPattern = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
    if (participantEmails.some((email) => !emailPattern.test(email))) {
      setError("Please enter a valid email address for every participant.");
      return;
    }
    if (new Set(participantEmails).size !== participantEmails.length) {
      setError("Each participant must use a unique email address. Duplicate emails are not allowed.");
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
      setPaymentConfirmShake(false);
      window.setTimeout(() => setPaymentConfirmShake(true), 20);
      setError(
        "Please complete the payment and confirm it below."
      );
      return;
    }

    setLoading(true);

    try {
      const registrationPayload = {
        teamName: teamName.trim(),
        college: college.trim(),
        leaderName: leader.name.trim(),
        leaderEmail: leader.email.trim(),
        leaderPhone: leader.phone.trim(),
        transactionId: transactionId.trim(),
        paymentAmount: totalAmount,
        members: activeMembers.map(({ name, email, phone }) => ({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
        })),
      };
      const fileFingerprint = [leader.idCard, ...activeMembers.map((member) => member.idCard), paymentScreenshot]
        .map((file) => file ? { name: file.name, size: file.size, type: file.type, lastModified: file.lastModified } : null);
      const fingerprintSource = JSON.stringify({ ...registrationPayload, files: fileFingerprint });
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(fingerprintSource));
      const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
      let savedSubmission = null;
      try {
        savedSubmission = JSON.parse(sessionStorage.getItem("synapse-registration-idempotency") || "null");
      } catch {
        savedSubmission = null;
      }
      if (savedSubmission?.fingerprint === fingerprint && savedSubmission?.key) {
        submissionRef.current = savedSubmission;
      } else if (!submissionRef.current.key || submissionRef.current.fingerprint !== fingerprint) {
        submissionRef.current = { fingerprint, key: crypto.randomUUID() };
      }
      try {
        sessionStorage.setItem("synapse-registration-idempotency", JSON.stringify(submissionRef.current));
      } catch {
        // The in-memory key still protects retries when session storage is unavailable.
      }

      const formData = new FormData();
      formData.append("payload", JSON.stringify(registrationPayload));
      formData.append("idempotencyKey", submissionRef.current.key);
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
      submissionRef.current = { fingerprint: "", key: "" };
      try { sessionStorage.removeItem("synapse-registration-idempotency"); } catch {}
      setSuccess(true);
      window.dispatchEvent(new CustomEvent("registration-complete"));
    } catch (submissionError) {
      console.error(
        "Registration error:",
        submissionError
      );

      setError(
        submissionError?.message ||
          "Registration failed. Please try again."
      );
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
      <div ref={modalRef} className={success ? "registration-modal registration-modal-success" : "registration-modal"}>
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
            <div className="registration-success-hero">
              <div className="registration-success-icon">
                <Check size={34} strokeWidth={2.4} />
              </div>
              <p className="registration-eyebrow">SYNAPSE '27 · REGISTRATION CONFIRMED</p>
              <h2>You're officially in!</h2>
              <p className="registration-success-lead">
                Your team registration has been received successfully.
                Get ready to build, innovate, and make an impact.
              </p>
              <div className="registration-email-notice" role="status">
                <span className="registration-email-icon"><ShieldCheck size={17} /></span>
                <span>
                  Keep your team code safe. You will need it when contacting the SYNAPSE event team.
                </span>
              </div>
            </div>

            <div className="registration-success-summary">
              <div className="registration-success-summary-heading">
                <div>
                  <span className="registration-success-kicker">REGISTRATION SUMMARY</span>
                  <h3>{teamName}</h3>
                  <p>{college}</p>
                </div>
                <div className="registration-team-code">
                  <span>TEAM CODE</span>
                  <strong>{generatedTeamCode}</strong>
                </div>
              </div>

              <div className="registration-success-metrics">
                <div className="registration-success-metric">
                  <span>TEAM SIZE</span>
                  <strong>{totalParticipants}</strong>
                  <small>Participants</small>
                </div>
                <div className="registration-success-metric">
                  <span>REGISTRATION FEE</span>
                  <strong>₹{totalAmount.toLocaleString("en-IN")}</strong>
                  <small>₹400 per participant</small>
                </div>
                <div className="registration-success-metric registration-payment-state">
                  <span>PAYMENT STATUS</span>
                  <strong><Check size={15} /> SUBMITTED</strong>
                  <small>Awaiting verification</small>
                </div>
              </div>

              <div className="registration-success-members">
                <div className="registration-success-members-heading">
                  <div>
                    <span className="registration-success-kicker">THE TEAM</span>
                    <h4>Participant details</h4>
                  </div>
                  <span className="registration-member-count">{totalParticipants} MEMBERS</span>
                </div>
                <div className="registration-success-member-list">
                  <div className="registration-success-member leader-member">
                    <span className="registration-member-avatar">L</span>
                    <span className="registration-member-name">
                      <strong>{leader.name}</strong>
                      <small>Team Leader</small>
                    </span>
                    <span className="registration-member-role">LEADER</span>
                  </div>
                  {activeMembers.map((member, index) => (
                    <div className="registration-success-member" key={index}>
                      <span className="registration-member-avatar">{member.name.trim().charAt(0).toUpperCase()}</span>
                      <span className="registration-member-name">
                        <strong>{member.name}</strong>
                        <small>Team Member {index + 1}</small>
                      </span>
                      <span className="registration-member-role">MEMBER</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="registration-success-footer">
              <p><ShieldCheck size={16} /> Keep your team code safe for future communication.</p>
              <div className="registration-success-actions">
                {siteConfig?.whatsapp_group_url && (
                  <a
                    href={siteConfig.whatsapp_group_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="registration-whatsapp-button"
                  >
                    <MessageCircle size={18} />
                    Join WhatsApp Group
                    <ArrowRight size={18} />
                  </a>
                )}
                <button
                  type="button"
                  className="registration-submit"
                  onClick={handleClose}
                >
                  Done <ArrowRight size={18} />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="registration-header">
              <p className="registration-eyebrow">
                SYNAPSE HACKATHON 2026
              </p>

              <h2 id="registration-title">
                Register Your Team
              </h2>

              <p>
                Build your team and secure your place
                at SYNAPSE 2026. Registration fee: ₹400 per participant.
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
                          event.target.value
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
                      placeholder="Leader name"
                      required
                    />
                  </label>

                  <label>
                    <span>Email</span>

                    <input
                      type="email"
                      value={leader.email}
                      onChange={(event) =>
                        updateLeader(
                          "email",
                          event.target.value
                        )
                      }
                      placeholder="leader@example.com"
                      required
                    />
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

              {/* TEAM SIZE */}
              <section className="registration-section">
                <div className="registration-section-title">
                  <Users size={18} />
                  <span>TEAM SIZE</span>
                </div>
                <p className="registration-helper">
                  Select whether your team has 4 or 5 participants, including the team leader.
                </p>
                <div className="registration-team-size-options" role="group" aria-label="Select team size">
                  {[4, 5].map((size) => (
                    <button
                      key={size}
                      type="button"
                      className={`registration-team-size-option ${teamSize === size ? "active" : ""}`}
                      aria-pressed={teamSize === size}
                      onClick={() => {
                        setTeamSize(size);
                        setError("");
                      }}
                    >
                      <strong>{size} Members</strong>
                      <span>{size === 4 ? "1 leader + 3 members" : "1 leader + 4 members"}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* TEAM MEMBERS */}
              <section className="registration-section">
                <div className="registration-members-heading">
                  <div className="registration-section-title">
                    <Users size={18} />

                    <span>
                      TEAM MEMBERS ({activeMembers.length})
                    </span>
                  </div>


                </div>

                <p className="registration-helper">
                  Choose a team size of 4 or 5 participants, including the team leader. Each participant must provide their details and ID proof.
                </p>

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
                                  event.target.value
                                )
                              }
                              placeholder="Member name"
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
                                  event.target.value
                                )
                              }
                              placeholder="member@example.com"
                              required
                            />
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
                      src={siteConfig?.payment_qr_url || ""}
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
                          {siteConfig?.upi_id || "Loading payment details…"}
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
                        {siteConfig?.upi_payee_name || "Payment account"}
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
                      onChange={(event) => {
                        setPaymentCompleted(event.target.checked);
                        setPaymentConfirmShake(false);
                      }}
                    />

                    <span
                      className={paymentConfirmShake ? "registration-payment-confirm-text is-shaking" : "registration-payment-confirm-text"}
                      aria-live="polite"
                    >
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

      {loading && (
        <div
          className="registration-saving-overlay"
          role="status"
          aria-live="polite"
          aria-label="Saving registration documents"
        >
          <div className="registration-saving-popup">
            <span className="registration-saving-spinner" aria-hidden="true" />
            <p>Please wait, we are saving your documents for future verifications.</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default RegistrationModal;