import { useState } from "react";
import {
  X,
  Plus,
  Trash2,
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

const WHATSAPP_GROUP_URL =
  "https://chat.whatsapp.com/F6seXvDO7b21g2Mt2gRQJi?s=cl&p=a&ilr=0";

const UPI_ID = "917736053914@federal";
const REGISTRATION_FEE_PER_PERSON = 110;
const STORAGE_BUCKET = "registration-documents";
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
      idCard: null,
    },
    {
      name: "",
      email: "",
      phone: "",
      idCard: null,
    },
  ]);

  const [transactionId, setTransactionId] = useState("");
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [paymentScreenshot, setPaymentScreenshot] = useState(null);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const totalParticipants = members.length + 1;
  const totalAmount =
    totalParticipants * REGISTRATION_FEE_PER_PERSON;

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

  const addMember = () => {
    if (members.length < 3) {
      setMembers((previous) => [
        ...previous,
        {
          name: "",
          email: "",
          phone: "",
          idCard: null,
        },
      ]);
    }
  };

  const removeMember = (index) => {
    if (members.length > 2) {
      setMembers((previous) =>
        previous.filter(
          (_, memberIndex) => memberIndex !== index
        )
      );
    }
  };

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
        idCard: null,
      },
      {
        name: "",
        email: "",
        phone: "",
        idCard: null,
      },
    ]);

    setTransactionId("");
    setPaymentCompleted(false);
    setPaymentScreenshot(null);

    setError("");
    setSuccess(false);
    setCopied(false);
  };

  const handleClose = () => {
    if (loading) {
      return;
    }

    resetForm();
    onClose();
  };

  const uploadDocument = async (
    file,
    teamId,
    folder,
    fileLabel
  ) => {
    if (!file) {
      throw new Error(
        `${fileLabel} is required.`
      );
    }

    const extension =
      file.name.includes(".")
        ? file.name.split(".").pop().toLowerCase()
        : "bin";

    const safeFileName = `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 10)}.${extension}`;

    const filePath = `${teamId}/${folder}/${safeFileName}`;

    const { error: uploadError } =
      await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

    if (uploadError) {
      throw uploadError;
    }

    return filePath;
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

    if (!leader.email.trim()) {
      setError(
        "Please enter the team leader's email."
      );
      return;
    }

    if (!leader.phone.trim()) {
      setError(
        "Please enter the team leader's phone number."
      );
      return;
    }

    if (!leader.idCard) {
      setError(
        "Please upload the team leader's ID proof."
      );
      return;
    }

    const incompleteMember = members.find(
      (member) =>
        !member.name.trim() ||
        !member.email.trim() ||
        !member.phone.trim()
    );

    if (incompleteMember) {
      setError(
        "Please complete the details of all team members."
      );
      return;
    }

    const missingMemberId = members.find(
      (member) => !member.idCard
    );

    if (missingMemberId) {
      const missingIndex = members.findIndex(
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

    setLoading(true);

    let createdTeamId = null;

    try {
      /*
       * ---------------------------------------------------
       * 1. CREATE TEAM
       * ---------------------------------------------------
       */

      const { data: team, error: teamError } =
        await supabase
          .from("teams")
          .insert({
            team_name: teamName.trim(),
            leader_name: leader.name.trim(),
            leader_email: leader.email.trim(),
            leader_phone: leader.phone.trim(),
            college: college.trim(),
            transaction_id: transactionId.trim(),
            payment_amount: totalAmount,
          })
          .select("id")
          .single();

      if (teamError) {
        throw teamError;
      }

      createdTeamId = team.id;

      /*
       * ---------------------------------------------------
       * 2. UPLOAD LEADER ID PROOF
       * ---------------------------------------------------
       */

      const leaderIdPath =
        await uploadDocument(
          leader.idCard,
          team.id,
          "leader-id",
          "Leader ID proof"
        );

      /*
       * ---------------------------------------------------
       * 3. UPLOAD MEMBER ID PROOFS
       * ---------------------------------------------------
       */

      const memberIdPaths = [];

      for (
        let index = 0;
        index < members.length;
        index += 1
      ) {
        const member = members[index];

        const memberIdPath =
          await uploadDocument(
            member.idCard,
            team.id,
            `member-${index + 2}-id`,
            `Member ${index + 2} ID proof`
          );

        memberIdPaths.push(memberIdPath);
      }

      /*
       * ---------------------------------------------------
       * 4. UPLOAD PAYMENT SCREENSHOT
       * ---------------------------------------------------
       */

      const paymentScreenshotPath =
        await uploadDocument(
          paymentScreenshot,
          team.id,
          "payment",
          "Payment screenshot"
        );

      /*
       * ---------------------------------------------------
       * 5. SAVE TEAM DOCUMENT PATHS
       * ---------------------------------------------------
       */

      const { error: teamUpdateError } =
        await supabase
          .from("teams")
          .update({
            leader_id_card_path: leaderIdPath,
            payment_screenshot_path:
              paymentScreenshotPath,
            payment_amount: totalAmount,
            transaction_id:
              transactionId.trim(),
          })
          .eq("id", team.id);

      if (teamUpdateError) {
        throw teamUpdateError;
      }

      /*
       * ---------------------------------------------------
       * 6. CREATE PARTICIPANTS
       * ---------------------------------------------------
       */

      const participants = [
        {
          team_id: team.id,
          name: leader.name.trim(),
          email: leader.email.trim(),
          phone: leader.phone.trim(),
          role: "leader",
          id_card_path: leaderIdPath,
        },

        ...members.map(
          (member, index) => ({
            team_id: team.id,
            name: member.name.trim(),
            email: member.email.trim(),
            phone: member.phone.trim(),
            role: "member",
            id_card_path:
              memberIdPaths[index],
          })
        ),
      ];

      const { error: participantError } =
        await supabase
          .from("participants")
          .insert(participants);

      if (participantError) {
        await supabase
          .from("teams")
          .delete()
          .eq("id", team.id);

        throw participantError;
      }

      /*
       * ---------------------------------------------------
       * 7. SUCCESS
       * ---------------------------------------------------
       */

      setSuccess(true);
    } catch (submissionError) {
      console.error(
        "Registration error:",
        submissionError
      );

      if (createdTeamId) {
        await supabase
          .from("teams")
          .delete()
          .eq("id", createdTeamId);
      }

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
              2026.
            </p>

            <div className="registration-success-team">
              <span>TEAM</span>
              <strong>{teamName}</strong>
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
                SYNAPSE HACKATHON 2026
              </p>

              <h2 id="registration-title">
                Register Your Team
              </h2>

              <p>
                Build your team and secure your place
                at SYNAPSE 2026.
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
                      value={leader.phone}
                      onChange={(event) =>
                        updateLeader(
                          "phone",
                          event.target.value
                        )
                      }
                      placeholder="Phone number"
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
                      {members.length + 1}/4)
                    </span>
                  </div>

                  {members.length < 3 && (
                    <button
                      type="button"
                      className="add-member-button"
                      onClick={addMember}
                    >
                      <Plus size={16} />
                      Add Member
                    </button>
                  )}
                </div>

                <p className="registration-helper">
                  A team must have 3–4 participants
                  including the team leader.
                </p>

                <div className="registration-members">
                  {members.map(
                    (member, index) => (
                      <div
                        className="registration-member"
                        key={index}
                      >
                        <div className="registration-member-top">
                          <strong>
                            Member {index + 2}
                          </strong>

                          {members.length > 2 && (
                            <button
                              type="button"
                              className="remove-member-button"
                              onClick={() =>
                                removeMember(
                                  index
                                )
                              }
                              aria-label={`Remove Member ${
                                index + 2
                              }`}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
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
                                  event.target
                                    .value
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
                                  event.target
                                    .value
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
                              value={member.phone}
                              onChange={(
                                event
                              ) =>
                                updateMember(
                                  index,
                                  "phone",
                                  event.target
                                    .value
                                )
                              }
                              placeholder="Phone number"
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