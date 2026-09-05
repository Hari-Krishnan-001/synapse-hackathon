import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import AdminAnnouncements from "./AdminAnnouncements";
import AdminContentManager from "./AdminContentManager";
import AdminMentors from "./AdminMentors";
import "./admin.css";

const STORAGE_BUCKET = "registration-documents";
const RATE_PER_PARTICIPANT = 110;

function AdminDashboard({ user, onLogout }) {
  const [teamCode, setTeamCode] = useState("");
  const [team, setTeam] = useState(null);
  const [members, setMembers] = useState([]);

  const [loading, setLoading] = useState(false);
  const [approving, setApproving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Approval confirmation modal
  const [showApprovalModal, setShowApprovalModal] =
    useState(false);

  // Document preview modal
  const [previewDocument, setPreviewDocument] =
    useState(null);

  /*
   * =========================================================
   * STORAGE
   * =========================================================
   */

  const getSignedUrl = async (path) => {
    if (!path) return null;

    try {
      const { data, error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .createSignedUrl(path, 60 * 60);

      if (error) {
        console.error(
          "Unable to create signed URL:",
          error
        );

        return null;
      }

      return data?.signedUrl || null;
    } catch (err) {
      console.error("Storage URL error:", err);
      return null;
    }
  };

  /*
   * =========================================================
   * LOAD DOCUMENT URLS
   * =========================================================
   */

  const loadDocumentUrls = async (
    teamData,
    participantData
  ) => {
    /*
     * Leader ID proof
     */
    const leaderIdCardUrl = await getSignedUrl(
      teamData.leader_id_card_path
    );

    /*
     * Team member ID proofs
     */
    const updatedMembers = await Promise.all(
      (participantData || []).map(async (member) => {
        const idCardUrl = await getSignedUrl(
          member.id_card_path
        );

        return {
          ...member,
          idCardUrl,
        };
      })
    );

    /*
     * Payment screenshot
     *
     * payment_screenshot_path is the primary field.
     * payment_screenshot remains a fallback.
     */
    const paymentScreenshotPath =
      teamData.payment_screenshot_path ||
      teamData.payment_screenshot ||
      null;

    const paymentScreenshotUrl =
      await getSignedUrl(paymentScreenshotPath);

    return {
      leaderIdCardUrl,
      paymentScreenshotUrl,
      updatedMembers,
    };
  };

  /*
   * =========================================================
   * SEARCH TEAM
   * =========================================================
   */

  const searchTeam = async (e) => {
    e?.preventDefault();

    const code = teamCode.trim().toUpperCase();

    if (!code) {
      setError("Please enter a Team Code.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");
    setTeam(null);
    setMembers([]);
    setPreviewDocument(null);

    try {
      /*
       * Authorization check
       */
      const {
        data: authorized,
        error: authError,
      } = await supabase.rpc(
        "is_authorized_coordinator"
      );

      if (authError || !authorized) {
        throw new Error(
          "You are not authorized to access coordinator data."
        );
      }

      /*
       * Find team
       */
      const {
        data: teamData,
        error: teamError,
      } = await supabase
        .from("teams")
        .select("*")
        .eq("team_code", code)
        .maybeSingle();

      if (teamError) {
        throw teamError;
      }

      if (!teamData) {
        throw new Error(
          `No team found with Team Code "${code}".`
        );
      }

      /*
       * Get team members
       */
      const {
        data: participantData,
        error: participantError,
      } = await supabase
        .from("participants")
        .select("*")
        .eq("team_id", teamData.id)
        .order("created_at", {
          ascending: true,
        });

      if (participantError) {
        throw participantError;
      }

      /*
       * Generate signed document URLs
       */
      const {
        leaderIdCardUrl,
        paymentScreenshotUrl,
        updatedMembers,
      } = await loadDocumentUrls(
        teamData,
        participantData || []
      );

      /*
       * Combine database data + signed URLs
       */
      const completeTeam = {
        ...teamData,
        leaderIdCardUrl,
        paymentScreenshotUrl,
      };

      setTeam(completeTeam);
      setMembers(updatedMembers);
    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Unable to search for the team."
      );
    } finally {
      setLoading(false);
    }
  };

  /*
   * =========================================================
   * APPROVAL VALIDATION
   * =========================================================
   */

  const validateTeamForApproval = () => {
    if (!team || !user) {
      return false;
    }

    const participantCount = members.length;

    const expectedAmount =
      participantCount *
      RATE_PER_PARTICIPANT;

    /*
     * Team must contain 3 or 4 members.
     */
    if (
      participantCount < 3 ||
      participantCount > 4
    ) {
      setError(
        "A team must have 3 or 4 participants before approval."
      );

      return false;
    }

    /*
     * Leader ID proof.
     */
    if (!team.leader_id_card_path) {
      setError(
        "Leader ID proof has not been uploaded. Verify it before approval."
      );

      return false;
    }

    /*
     * Member ID proofs.
     */
    const missingMemberId = members.find(
      (member) => !member.id_card_path
    );

    if (missingMemberId) {
      setError(
        `ID proof is missing for ${
          missingMemberId.name ||
          "a team member"
        }.`
      );

      return false;
    }

    /*
     * Transaction ID.
     */
    if (!team.transaction_id) {
      setError(
        "Payment Transaction ID has not been submitted."
      );

      return false;
    }

    /*
     * Payment screenshot.
     */
    const paymentScreenshotPath =
      team.payment_screenshot_path ||
      team.payment_screenshot ||
      null;

    if (!paymentScreenshotPath) {
      setError(
        "Payment screenshot has not been uploaded."
      );

      return false;
    }

    /*
     * Payment amount.
     */
    const paymentAmount = Number(
      team.payment_amount || 0
    );

    if (paymentAmount !== expectedAmount) {
      setError(
        `Payment amount does not match. Expected ₹${expectedAmount}, but submitted amount is ₹${paymentAmount}.`
      );

      return false;
    }

    return true;
  };

  /*
   * =========================================================
   * OPEN APPROVAL MODAL
   * =========================================================
   */

  const approveTeam = () => {
    if (!validateTeamForApproval()) {
      return;
    }

    setError("");
    setSuccess("");

    setShowApprovalModal(true);
  };

  /*
   * =========================================================
   * CLOSE APPROVAL MODAL
   * =========================================================
   */

  const closeApprovalModal = () => {
    if (approving) return;

    setShowApprovalModal(false);
  };

  /*
   * =========================================================
   * DOCUMENT PREVIEW
   * =========================================================
   */

  const openDocumentPreview = (
    url,
    title,
    type = "ID PROOF"
  ) => {
    if (!url) return;

    setPreviewDocument({
      url,
      title,
      type,
    });
  };

  const closeDocumentPreview = () => {
    setPreviewDocument(null);
  };

  /*
   * =========================================================
   * ESC KEY + BODY SCROLL LOCK
   * =========================================================
   */

  useEffect(() => {
    const modalOpen =
      showApprovalModal || Boolean(previewDocument);

    if (!modalOpen) {
      document.body.style.overflow = "";
      return;
    }

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;

      if (previewDocument) {
        closeDocumentPreview();
        return;
      }

      if (showApprovalModal && !approving) {
        closeApprovalModal();
      }
    };

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );

      document.body.style.overflow = "";
    };
  }, [
    showApprovalModal,
    previewDocument,
    approving,
  ]);

  /*
   * =========================================================
   * FINAL APPROVAL
   * =========================================================
   */

  const confirmApproval = async () => {
    if (!team || !user || approving) return;

    setApproving(true);
    setError("");
    setSuccess("");

    try {
      /*
       * Verify coordinator authorization again.
       */
      const {
        data: authorized,
        error: authError,
      } = await supabase.rpc(
        "is_authorized_coordinator"
      );

      if (authError || !authorized) {
        throw new Error(
          "You are not authorized to approve teams."
        );
      }

      /*
       * Check if team is already approved.
       */
      const {
        data: existingApproval,
        error: existingError,
      } = await supabase
        .from("approved_teams")
        .select(
          "id, team_code, approved_at"
        )
        .eq("team_id", team.id)
        .maybeSingle();

      if (existingError) {
        throw existingError;
      }

      if (existingApproval) {
        setTeam((previous) => ({
          ...previous,
          status: "approved",
        }));

        setShowApprovalModal(false);

        setSuccess(
          "This team has already been approved."
        );

        return;
      }

      /*
       * Create approved_teams record.
       */
      const {
        error: approvalError,
      } = await supabase
        .from("approved_teams")
        .insert({
          team_id: team.id,
          team_code: team.team_code,
          approved_by: user.id,
        });

      if (approvalError) {
        throw approvalError;
      }

      /*
       * Update team status.
       */
      const {
        error: statusError,
      } = await supabase
        .from("teams")
        .update({
          status: "approved",
        })
        .eq("id", team.id);

      if (statusError) {
        throw statusError;
      }

      /*
       * Update UI.
       */
      setTeam((previous) => ({
        ...previous,
        status: "approved",
      }));

      setShowApprovalModal(false);

      setSuccess(
        `${team.team_name} has been approved successfully.`
      );
    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Unable to approve the team."
      );
    } finally {
      setApproving(false);
    }
  };

  /*
   * =========================================================
   * LOGOUT
   * =========================================================
   */

  const handleLogout = async () => {
    await supabase.auth.signOut();

    if (onLogout) {
      onLogout();
    }
  };

  /*
   * =========================================================
   * CALCULATIONS
   * =========================================================
   */

  const participantCount = members.length;

  const expectedAmount =
    participantCount *
    RATE_PER_PARTICIPANT;

  const paymentAmountEntered = Number(
    team?.payment_amount || 0
  );

  const paymentMatches =
    paymentAmountEntered > 0
      ? paymentAmountEntered ===
        expectedAmount
      : null;

  /*
   * =========================================================
   * RENDER
   * =========================================================
   */

  return (
    <div className="admin-dashboard">

      {/* =====================================================
          HEADER
      ===================================================== */}

      <header className="admin-dashboard-header">

        <div className="admin-brand">

          <img
            src="/images/logo.png"
            alt="Synapse"
          />

          <div>
            <strong>SYNAPSE</strong>

            <span>
              COORDINATOR PANEL
            </span>
          </div>

        </div>

        <div className="admin-header-right">

          <div className="admin-user">

            <span>
              AUTHORIZED COORDINATOR
            </span>

            <strong>
              {user?.email}
            </strong>

          </div>

          <button
            type="button"
            className="admin-logout-button"
            onClick={handleLogout}
          >
            LOGOUT
          </button>

        </div>

      </header>


      {/* =====================================================
          MAIN
      ===================================================== */}

      <main className="admin-dashboard-main">

        <div className="admin-page-heading">

          <div>

            <span>
              HACKATHON CHECK-IN
            </span>

            <h1>
              TEAM VERIFICATION
            </h1>

            <p>
              Search a registered team and review
              their registration before approving
              participation.
            </p>

          </div>

        </div>


        <AdminAnnouncements user={user} />

        <AdminContentManager />

        <AdminMentors />


        {/* =================================================
            SEARCH
        ================================================= */}

        <section className="admin-search-card">

          <form onSubmit={searchTeam}>

            <div className="admin-search-input">

              <label htmlFor="team-code">
                TEAM CODE
              </label>

              <input
                id="team-code"
                type="text"
                placeholder="Enter Team Code (e.g. SYN-0001)"
                value={teamCode}
                onChange={(e) =>
                  setTeamCode(
                    e.target.value.toUpperCase()
                  )
                }
                autoComplete="off"
              />

            </div>

            <button
              type="submit"
              disabled={loading}
              className="admin-search-button"
            >
              {loading
                ? "SEARCHING..."
                : "SEARCH TEAM"}

              {!loading && (
                <span>→</span>
              )}
            </button>

          </form>

        </section>


        {/* =================================================
            MESSAGES
        ================================================= */}

        {error && (
          <div
            className="admin-message admin-message-error"
            role="alert"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            className="admin-message admin-message-success"
            role="status"
          >
            {success}
          </div>
        )}


        {/* =================================================
            TEAM DETAILS
        ================================================= */}

        {team && (
          <section className="admin-team-section">

            {/* TEAM HEADER */}

            <div className="admin-section-heading">

              <div>

                <span>
                  REGISTRATION DETAILS
                </span>

                <h2>
                  {team.team_name}
                </h2>

              </div>

              <div
                className={`admin-status ${
                  team.status === "approved"
                    ? "approved"
                    : ""
                }`}
              >
                {team.status === "approved"
                  ? "APPROVED"
                  : "PENDING"}
              </div>

            </div>


            {/* BASIC DETAILS */}

            <div className="admin-details-grid">

              <div className="admin-detail-card">

                <span>
                  TEAM CODE
                </span>

                <strong>
                  {team.team_code}
                </strong>

              </div>

              <div className="admin-detail-card">

                <span>
                  COLLEGE / INSTITUTION
                </span>

                <strong>
                  {team.college ||
                    "Not available"}
                </strong>

              </div>

              <div className="admin-detail-card">

                <span>
                  TEAM NAME
                </span>

                <strong>
                  {team.team_name}
                </strong>

              </div>

              <div className="admin-detail-card">

                <span>
                  PARTICIPANTS
                </span>

                <strong>
                  {participantCount}
                </strong>

              </div>

              <div className="admin-detail-card">

                <span>
                  REGISTRATION STATUS
                </span>

                <strong>
                  {team.status ||
                    "PENDING"}
                </strong>

              </div>

              <div className="admin-detail-card">

                <span>
                  REGISTRATION FEE
                </span>

                <strong>
                  ₹{RATE_PER_PARTICIPANT} / PARTICIPANT
                </strong>

              </div>

            </div>


            {/* =================================================
                TEAM LEADER
            ================================================= */}

            <div className="admin-info-block">

              <div className="admin-block-heading">

                <span>
                  01
                </span>

                <h3>
                  TEAM LEADER
                </h3>

              </div>

              <div className="admin-person-grid">

                <div>

                  <span>
                    NAME
                  </span>

                  <strong>
                    {team.leader_name ||
                      "Not available"}
                  </strong>

                </div>

                <div>

                  <span>
                    EMAIL
                  </span>

                  <strong>
                    {team.leader_email ||
                      "Not available"}
                  </strong>

                </div>

                <div>

                  <span>
                    PHONE
                  </span>

                  <strong>
                    {team.leader_phone ||
                      "Not available"}
                  </strong>

                </div>

                <div>

                  <span>
                    ID PROOF
                  </span>

                  {team.leaderIdCardUrl ? (

                    <button
                      type="button"
                      className="admin-document-button"
                      onClick={() =>
                        openDocumentPreview(
                          team.leaderIdCardUrl,
                          "Team Leader ID Proof",
                          "LEADER ID PROOF"
                        )
                      }
                    >
                      VIEW ID PROOF ↗
                    </button>

                  ) : (

                    <strong className="admin-document-missing">
                      Not uploaded
                    </strong>

                  )}

                </div>

              </div>

            </div>


            {/* =================================================
                TEAM MEMBERS
            ================================================= */}

            <div className="admin-info-block">

              <div className="admin-block-heading">

                <span>
                  02
                </span>

                <h3>
                  TEAM MEMBERS ({participantCount})
                </h3>

              </div>

              {members.length === 0 ? (

                <p className="admin-empty">
                  No members found.
                </p>

              ) : (

                <div className="admin-members">

                  {members.map(
                    (member, index) => (

                      <div
                        className="admin-member-card"
                        key={member.id}
                      >

                        <div className="admin-member-number">
                          {String(
                            index + 1
                          ).padStart(2, "0")}
                        </div>

                        <div>

                          <span>
                            NAME
                          </span>

                          <strong>
                            {member.name ||
                              "Not available"}
                          </strong>

                        </div>

                        <div>

                          <span>
                            EMAIL
                          </span>

                          <strong>
                            {member.email ||
                              "Not available"}
                          </strong>

                        </div>

                        <div>

                          <span>
                            PHONE
                          </span>

                          <strong>
                            {member.phone ||
                              "Not available"}
                          </strong>

                        </div>

                        <div>

                          <span>
                            ID PROOF
                          </span>

                          {member.idCardUrl ? (

                            <button
                              type="button"
                              className="admin-document-button"
                              onClick={() =>
                                openDocumentPreview(
                                  member.idCardUrl,
                                  `${member.name || "Member"} ID Proof`,
                                  "MEMBER ID PROOF"
                                )
                              }
                            >
                              VIEW ID PROOF ↗
                            </button>

                          ) : (

                            <strong className="admin-document-missing">
                              Not uploaded
                            </strong>

                          )}

                        </div>

                      </div>

                    )
                  )}

                </div>

              )}

            </div>


            {/* =================================================
                PAYMENT
            ================================================= */}

            <div className="admin-info-block">

              <div className="admin-block-heading">

                <span>
                  03
                </span>

                <h3>
                  PAYMENT
                </h3>

              </div>


              <div className="admin-payment-summary">

                <div className="admin-payment-stat">

                  <span>
                    TOTAL PARTICIPANTS
                  </span>

                  <strong>
                    {participantCount}
                  </strong>

                </div>

                <div className="admin-payment-stat">

                  <span>
                    RATE PER PARTICIPANT
                  </span>

                  <strong>
                    ₹{RATE_PER_PARTICIPANT}
                  </strong>

                </div>

                <div className="admin-payment-stat admin-payment-total">

                  <span>
                    EXPECTED TOTAL
                  </span>

                  <strong>
                    ₹{expectedAmount}
                  </strong>

                </div>

              </div>


              <div className="admin-payment-grid">

                <div>

                  <span>
                    TRANSACTION ID
                  </span>

                  <strong>
                    {team.transaction_id ||
                      "Not available"}
                  </strong>

                </div>


                <div>

                  <span>
                    PAYMENT SCREENSHOT
                  </span>

                  {team.paymentScreenshotUrl ? (

                    <button
                      type="button"
                      className="admin-document-button"
                      onClick={() =>
                        openDocumentPreview(
                          team.paymentScreenshotUrl,
                          "Payment Screenshot",
                          "PAYMENT SCREENSHOT"
                        )
                      }
                    >
                      VIEW PAYMENT SCREENSHOT ↗
                    </button>

                  ) : (

                    <strong className="admin-document-missing">
                      Not uploaded
                    </strong>

                  )}

                </div>


                {team.payment_amount !==
                  undefined &&
                  team.payment_amount !==
                  null && (

                    <div>

                      <span>
                        SUBMITTED AMOUNT
                      </span>

                      <strong>
                        ₹{team.payment_amount}
                      </strong>

                    </div>

                  )}


                <div>

                  <span>
                    PAYMENT CHECK
                  </span>

                  <strong
                    className={
                      paymentMatches === true
                        ? "admin-payment-valid"
                        : paymentMatches === false
                        ? "admin-payment-invalid"
                        : ""
                    }
                  >
                    {paymentMatches === true
                      ? "AMOUNT MATCHES"
                      : paymentMatches === false
                      ? `AMOUNT MISMATCH — EXPECTED ₹${expectedAmount}`
                      : "VERIFY PAYMENT"}
                  </strong>

                </div>

              </div>


              <div className="admin-payment-verification">

                <div>

                  <span>
                    AMOUNT TO VERIFY
                  </span>

                  <strong>
                    ₹{expectedAmount}
                  </strong>

                </div>

                <div>

                  <span>
                    CALCULATION
                  </span>

                  <strong>
                    {participantCount} × ₹
                    {RATE_PER_PARTICIPANT} = ₹
                    {expectedAmount}
                  </strong>

                </div>

              </div>

            </div>


            {/* =================================================
                FINAL APPROVAL
            ================================================= */}

            <div className="admin-approval">

              {team.status === "approved" ? (

                <div className="admin-approved-state">

                  <strong>
                    ✓ TEAM APPROVED
                  </strong>

                  <span>
                    This team is officially
                    participating in Synapse
                    Hackathon 2026.
                  </span>

                </div>

              ) : (

                <>

                  <div>

                    <span>
                      FINAL CHECK
                    </span>

                    <h3>
                      Approve this team for
                      participation?
                    </h3>

                    <p>
                      Verify the submitted team
                      details, every participant's
                      ID proof, transaction ID,
                      payment screenshot and
                      payment amount before
                      approval.
                    </p>

                  </div>

                  <button
                    type="button"
                    className="admin-approve-button"
                    onClick={approveTeam}
                    disabled={approving}
                  >
                    APPROVE TEAM

                    <span>
                      ✓
                    </span>
                  </button>

                </>

              )}

            </div>

          </section>
        )}

      </main>


      {/* =====================================================
          APPROVAL CONFIRMATION MODAL
      ===================================================== */}

      {showApprovalModal && team && (

        <div
          className="admin-modal-overlay"
          onMouseDown={(e) => {
            if (
              e.target === e.currentTarget &&
              !approving
            ) {
              closeApprovalModal();
            }
          }}
        >

          <div
            className="admin-approval-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="approval-modal-title"
            aria-describedby="approval-modal-description"
          >

            <div className="admin-modal-header">

              <div className="admin-modal-icon">
                ✓
              </div>

              <button
                type="button"
                className="admin-modal-close"
                onClick={closeApprovalModal}
                disabled={approving}
                aria-label="Close approval dialog"
              >
                ×
              </button>

            </div>


            <div className="admin-modal-content">

              <span className="admin-modal-eyebrow">
                FINAL VERIFICATION
              </span>

              <h2 id="approval-modal-title">
                Approve Team?
              </h2>

              <p
                id="approval-modal-description"
                className="admin-modal-description"
              >
                You are about to approve this team
                for Synapse Hackathon 2026.
              </p>


              <div className="admin-modal-summary">

                <div className="admin-modal-summary-row">

                  <span>
                    TEAM
                  </span>

                  <strong>
                    {team.team_name}
                  </strong>

                </div>

                <div className="admin-modal-summary-row">

                  <span>
                    TEAM CODE
                  </span>

                  <strong>
                    {team.team_code}
                  </strong>

                </div>

                <div className="admin-modal-summary-row">

                  <span>
                    PARTICIPANTS
                  </span>

                  <strong>
                    ✓ {participantCount} registered
                  </strong>

                </div>

                <div className="admin-modal-summary-row">

                  <span>
                    EXPECTED PAYMENT
                  </span>

                  <strong>
                    ✓ ₹{expectedAmount}
                  </strong>

                </div>

                <div className="admin-modal-summary-row">

                  <span>
                    TRANSACTION ID
                  </span>

                  <strong>
                    ✓ {team.transaction_id}
                  </strong>

                </div>

                <div className="admin-modal-summary-row">

                  <span>
                    PAYMENT AMOUNT
                  </span>

                  <strong>
                    ✓ ₹{team.payment_amount}
                  </strong>

                </div>

              </div>


              <div className="admin-modal-warning">

                <span>
                  !
                </span>

                <p>
                  Make sure all ID proofs,
                  transaction details, payment
                  screenshot and payment amount
                  have been verified before
                  approving.
                </p>

              </div>

            </div>


            <div className="admin-modal-actions">

              <button
                type="button"
                className="admin-modal-cancel"
                onClick={closeApprovalModal}
                disabled={approving}
              >
                CANCEL
              </button>

              <button
                type="button"
                className="admin-modal-confirm"
                onClick={confirmApproval}
                disabled={approving}
              >
                {approving
                  ? "APPROVING..."
                  : "APPROVE TEAM"}

                {!approving && (
                  <span>
                    ✓
                  </span>
                )}

              </button>

            </div>

          </div>

        </div>

      )}


      {/* =====================================================
          DOCUMENT PREVIEW MODAL
      ===================================================== */}

      {previewDocument && (

        <div
          className="admin-document-preview-overlay"
          onMouseDown={(e) => {
            if (
              e.target === e.currentTarget
            ) {
              closeDocumentPreview();
            }
          }}
        >

          <div
            className="admin-document-preview-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="document-preview-title"
          >

            {/* PREVIEW HEADER */}

            <div className="admin-document-preview-header">

              <div>

                <span>
                  {previewDocument.type}
                </span>

                <h2 id="document-preview-title">
                  {previewDocument.title}
                </h2>

              </div>

              <button
                type="button"
                className="admin-document-preview-close"
                onClick={closeDocumentPreview}
                aria-label="Close document preview"
              >
                ×
              </button>

            </div>


            {/* IMAGE */}

            <div className="admin-document-preview-body">

              <img
                src={previewDocument.url}
                alt={previewDocument.title}
              />

            </div>


            {/* FOOTER */}

            <div className="admin-document-preview-footer">

              <span>
                SECURE DOCUMENT PREVIEW
              </span>

              <button
                type="button"
                className="admin-document-preview-done"
                onClick={closeDocumentPreview}
              >
                CLOSE
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}

export default AdminDashboard;