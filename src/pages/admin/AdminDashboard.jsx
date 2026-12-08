import { useEffect, useState } from "react";
import { LayoutDashboard, ShieldCheck, Megaphone, Handshake, GraduationCap, LogOut, Menu, X, ArrowLeft, ClipboardList, RefreshCw } from "lucide-react";
import { supabase } from "../../lib/supabase";
import AdminAnnouncements from "./AdminAnnouncements";
import AdminContentManager from "./AdminContentManager";
import AdminMentors from "./AdminMentors";
import AdminRegistrations from "./AdminRegistrations";
import "./admin.css";

const STORAGE_BUCKET = "registration-documents";
// Keep synchronized with src/lib/registrationConfig.js and the Edge Function.
const REQUIRED_TEAM_SIZE = 4;
const RATE_PER_PARTICIPANT = 400;

function AdminDashboard({ user, staffRole, onLogout }) {
  const [teamCode, setTeamCode] = useState("");
  const [activeSection, setActiveSection] = useState("team-verification");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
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

  useEffect(() => {
    if (!staffRole) return;
    setActiveSection(staffRole === "admin" ? "overview" : "team-verification");
  }, [staffRole, user?.id]);

  useEffect(() => {
    if (staffRole) setActiveSection(staffRole === "admin" ? "overview" : "team-verification");
  }, [staffRole]);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      if (activeSection === "team-verification") {
        if (teamCode.trim()) await searchTeam();
        else { setTeam(null); setMembers([]); setError(""); setSuccess(""); }
      } else if (activeSection === "overview") {
        const { data, error } = await supabase.rpc("get_my_staff_role");
        if (error) throw error;
        setStaffRole(data || null);
      } else {
        setRefreshKey((value) => value + 1);
      }
    } catch (err) {
      setError(err.message || "Unable to refresh this section.");
    } finally {
      setRefreshing(false);
    }
  };

  const navigateTo = (section) => {
    const adminSections = ["overview", "registrations", "team-verification", "announcements", "sponsors", "mentors"];
    if (!adminSections.includes(section) || (staffRole !== "admin" && section !== "team-verification")) {
      setActiveSection(staffRole === "admin" ? "overview" : "team-verification");
      setMobileNavOpen(false);
      return;
    }
    setActiveSection(section);
    setMobileNavOpen(false);
    setError("");
    setSuccess("");
  };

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
      teamData.members?.find((member) => member.role === "leader")?.id_card_path
    );

    /*
     * Team member ID proofs
     */
    const updatedMembers = await Promise.all(
      (participantData || []).filter((member) => member.role !== "leader").map(async (member) => {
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
    const paymentScreenshotPath = teamData.payment_screenshot_path || null;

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
    if (!code) { setError("Please enter a Team Code."); return; }
    setLoading(true); setError(""); setSuccess(""); setTeam(null); setMembers([]); setPreviewDocument(null);
    try {
      if (!["admin", "coordinator"].includes(staffRole)) {
        throw new Error("You are not authorized to verify teams.");
      }
      const { data, error: teamError } = await supabase.rpc("get_team_for_verification", { p_team_code: code });
      if (teamError) throw teamError;
      const teamData = Array.isArray(data) ? data[0] : data;
      if (!teamData) throw new Error(`No team found with Team Code "${code}".`);

      const participantData = Array.isArray(teamData.members) ? teamData.members : [];
      const { leaderIdCardUrl, paymentScreenshotUrl, updatedMembers } =
        await loadDocumentUrls(teamData, participantData);
      setTeam({ ...teamData, leaderIdCardUrl, paymentScreenshotUrl });
      setMembers(updatedMembers);
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to search for the team.");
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
    if (!team || !user) return false;
    const participantCount = members.length + 1;
    if (participantCount !== REQUIRED_TEAM_SIZE) {
      setError(`A team must have exactly ${REQUIRED_TEAM_SIZE} participants before approval.`);
      return false;
    }
    if (!team.leaderIdCardUrl || members.some((member) => !member.idCardUrl)) {
      setError("One or more participant ID proofs are unavailable. Verify the documents before approval.");
      return false;
    }
    if (!team.payment_transaction_id) {
      setError("Payment Transaction ID has not been submitted.");
      return false;
    }
    if (!team.payment_screenshot_path || !team.paymentScreenshotUrl) {
      setError("Payment screenshot has not been uploaded or cannot be opened.");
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
      showApprovalModal || showRejectModal || Boolean(previewDocument);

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

      if (showRejectModal && !rejecting) { setShowRejectModal(false); return; }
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
    showRejectModal,
    rejecting,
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
    setApproving(true); setError(""); setSuccess("");
    try {
      if (!["admin", "coordinator"].includes(staffRole)) {
        throw new Error("You are not authorized to approve teams.");
      }
      const { error: approvalError } = await supabase.rpc(
        "approve_synapse_team",
        { p_team_code: team.team_code }
      );
      if (approvalError) throw approvalError;
      setTeam((previous) => ({ ...previous, status: "approved", reviewed_by: user.id, reviewed_at: new Date().toISOString() }));
      setShowApprovalModal(false);
      setSuccess(`${team.team_name} has been approved successfully.`);
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to approve the team.");
    } finally {
      setApproving(false);
    }
  };

  /*
   * =========================================================
   * LOGOUT
   * =========================================================
   */

  const confirmRejection = async () => {
    if (!team || rejecting || team.status !== "pending") return;
    setRejecting(true); setError(""); setSuccess("");
    try {
      const { error: rejectError } = await supabase.rpc("reject_synapse_team", { p_team_code: team.team_code, p_reason: rejectReason.trim() || null });
      if (rejectError) throw rejectError;
      setTeam((previous) => ({ ...previous, status: "rejected", rejection_reason: rejectReason.trim() || null, reviewed_by: user.id, reviewed_at: new Date().toISOString() }));
      setShowRejectModal(false); setRejectReason("");
      setSuccess(`${team.team_name} has been rejected.`);
    } catch (err) {
      setError(err.message || "Unable to reject this team.");
    } finally { setRejecting(false); }
  };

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

  const participantCount = team ? members.length + 1 : 0;

  const expectedAmount = participantCount * RATE_PER_PARTICIPANT;

  const paymentMatches = null;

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
              {staffRole === "admin" ? "ADMIN PANEL" : "COORDINATOR PANEL"}
            </span>
          </div>

        </div>

        <div className="admin-header-right">

          <div className="admin-user">

            <span>
              {staffRole === "admin" ? "AUTHORIZED ADMIN" : "AUTHORIZED COORDINATOR"}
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

      <div className="syn-admin-layout">
        <aside className={`syn-admin-sidebar ${mobileNavOpen ? "is-open" : ""}`}>
          <div className="syn-admin-sidebar-heading"><span>WORKSPACE</span><button type="button" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation"><X /></button></div>
          <nav aria-label="Admin navigation">
            {staffRole === "admin" && <button className={activeSection === "overview" ? "active" : ""} onClick={() => navigateTo("overview")}><LayoutDashboard /><span>Overview</span></button>}
            {staffRole === "admin" && <button className={activeSection === "registrations" ? "active" : ""} onClick={() => navigateTo("registrations")}><ClipboardList /><span>Registrations</span></button>}
            <button className={activeSection === "team-verification" ? "active" : ""} onClick={() => navigateTo("team-verification")}><ShieldCheck /><span>Team Verification</span></button>
            {staffRole === "admin" && <>
              <button className={activeSection === "announcements" ? "active" : ""} onClick={() => navigateTo("announcements")}><Megaphone /><span>Announcements</span></button>
              <button className={activeSection === "sponsors" ? "active" : ""} onClick={() => navigateTo("sponsors")}><Handshake /><span>Sponsors</span></button>
              <button className={activeSection === "mentors" ? "active" : ""} onClick={() => navigateTo("mentors")}><GraduationCap /><span>Mentors</span></button>
            </>}
          </nav>
          <div className="syn-admin-sidebar-footer"><span>SECURE STAFF AREA</span><button type="button" onClick={handleLogout}><LogOut />Logout</button></div>
        </aside>
        {mobileNavOpen && <button className="syn-admin-nav-backdrop" type="button" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
        <div className="syn-admin-content-area">
          <button type="button" className="syn-admin-mobile-menu" onClick={() => setMobileNavOpen(true)}><Menu /> Menu</button>
      <main className="admin-dashboard-main">

        <div className="admin-page-heading">
          <div>
            <span>{activeSection === "overview" ? "ADMINISTRATION" : "SYNAPSE MANAGEMENT"}</span>
            <h1>{({ overview: "OVERVIEW", "team-verification": "TEAM VERIFICATION", announcements: "ANNOUNCEMENTS", sponsors: "SPONSORS", mentors: "MENTORS", registrations: "REGISTRATIONS" })[activeSection]}</h1>
            <p>{({ overview: "Your central workspace for managing the hackathon.", "team-verification": "Search a registered team and review their registration before approving participation.", announcements: "Create and manage announcements displayed on the public website.", sponsors: "Manage sponsor and partner information.", mentors: "Manage mentor profiles and information.", registrations: "View student registrations and monitor team approval status." })[activeSection]}</p>
          </div>
          <div className="admin-page-actions">
            <button type="button" className="syn-admin-refresh" onClick={handleRefresh} disabled={refreshing || loading || approving}>
              <RefreshCw size={16} className={refreshing ? "is-spinning" : ""} />
              <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
          {activeSection !== (staffRole === "admin" ? "overview" : "team-verification") && (
            <button
              type="button"
              className="syn-admin-back-dashboard"
              onClick={() => navigateTo(staffRole === "admin" ? "overview" : "team-verification")}
              aria-label="Back to dashboard"
            >
              <ArrowLeft size={17} />
              <span>Back to Dashboard</span>
            </button>
          )}
          </div>
        </div>


        {activeSection === "overview" && staffRole === "admin" && (
          <section className="syn-admin-overview">
            <div className="syn-admin-welcome">
              <span>CONTROL CENTER</span>
              <h2>Welcome back, Administrator.</h2>
              <p>Manage registrations and keep the SYNAPSE experience up to date.</p>
            </div>
            <div className="syn-admin-quick-grid">
              <button type="button" onClick={() => navigateTo("registrations")}><ClipboardList /><span><strong>Registrations</strong><small>View all student registrations and team statuses</small></span><b>→</b></button>
              <button type="button" onClick={() => navigateTo("team-verification")}><ShieldCheck /><span><strong>Team Verification</strong><small>Review registrations and approve eligible teams</small></span><b>→</b></button>
              <button type="button" onClick={() => navigateTo("announcements")}><Megaphone /><span><strong>Announcements</strong><small>Publish and manage website updates</small></span><b>→</b></button>
              <button type="button" onClick={() => navigateTo("sponsors")}><Handshake /><span><strong>Sponsors</strong><small>Manage partners and sponsor information</small></span><b>→</b></button>
              <button type="button" onClick={() => navigateTo("mentors")}><GraduationCap /><span><strong>Mentors</strong><small>Manage mentor profiles and details</small></span><b>→</b></button>
            </div>
          </section>
        )}

        {activeSection === "registrations" && staffRole === "admin" && <AdminRegistrations refreshKey={refreshKey} />}
        {activeSection === "announcements" && staffRole === "admin" && <AdminAnnouncements user={user} refreshKey={refreshKey} />}
        {activeSection === "sponsors" && staffRole === "admin" && <AdminContentManager refreshKey={refreshKey} />}
        {activeSection === "mentors" && staffRole === "admin" && <AdminMentors refreshKey={refreshKey} />}


        {activeSection === "team-verification" && (
          <>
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
                placeholder="Enter Team Code (e.g. SYN-A001)"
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
                  {team.college_name ||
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
                        key={member.email || index}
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
                    {team.payment_transaction_id ||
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


                {expectedAmount !==
                  undefined &&
                  expectedAmount !==
                  null && (

                    <div>

                      <span>
                        SUBMITTED AMOUNT
                      </span>

                      <strong>
                        ₹{expectedAmount}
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
                    "MANUAL PAYMENT VERIFICATION REQUIRED"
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

              {team.status === "approved" || team.status === "rejected" ? (

                <div className="admin-approved-state">

                  <strong>
                    {team.status === "approved" ? "✓ TEAM APPROVED" : "✕ TEAM REJECTED"}
                  </strong>

                  <span>
                    {team.status === "approved" ? "This team is officially participating in SYNAPSE Hackathon 2027." : (team.rejection_reason || "This team was rejected after verification.")}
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
                  <button type="button" className="admin-reject-button" onClick={() => setShowRejectModal(true)} disabled={approving || rejecting}>REJECT TEAM</button>
                </>

              )}

            </div>

          </section>
        )}

          </>
        )}
      </main>
        </div>
      </div>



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
                    ✓ {team.payment_transaction_id}
                  </strong>

                </div>

                <div className="admin-modal-summary-row">

                  <span>
                    AMOUNT TO VERIFY
                  </span>

                  <strong>
                    ₹{expectedAmount} (check screenshot)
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

      {showRejectModal && team && (
        <div className="admin-modal-overlay" role="presentation">
          <section className="admin-approval-modal" role="dialog" aria-modal="true" aria-labelledby="reject-modal-title">
            <div className="admin-modal-content">
              <span className="admin-modal-eyebrow">TEAM REVIEW</span>
              <h2 id="reject-modal-title">Reject this team?</h2>
              <p className="admin-modal-description">This will mark {team.team_code} as rejected. Only pending teams can be rejected.</p>
              <label className="admin-rejection-reason-label" htmlFor="rejection-reason">Reason (optional)</label>
              <textarea id="rejection-reason" value={rejectReason} maxLength={1000} onChange={(event) => setRejectReason(event.target.value)} placeholder="Add a reason (optional)" rows={4} />
            </div>
            <div className="admin-modal-actions">
              <button type="button" className="admin-modal-cancel" onClick={() => setShowRejectModal(false)} disabled={rejecting}>CANCEL</button>
              <button type="button" className="admin-modal-confirm admin-reject-confirm" onClick={confirmRejection} disabled={rejecting}>{rejecting ? "REJECTING..." : "CONFIRM REJECTION"}</button>
            </div>
          </section>
        </div>
      )}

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