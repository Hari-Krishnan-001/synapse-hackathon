import { useEffect, useState } from "react";
import { LayoutDashboard, ShieldCheck, Megaphone, Handshake, GraduationCap, LogOut, Menu, X, ArrowLeft, ClipboardList, RefreshCw, Download } from "lucide-react";
import { supabase } from "../../lib/supabase";
import AdminAnnouncements from "./AdminAnnouncements";
import AdminContentManager from "./AdminContentManager";
import AdminMentors from "./AdminMentors";
import AdminRegistrations from "./AdminRegistrations";
import AdminDownloads from "./AdminDownloads";
import "./admin.css";

const STORAGE_BUCKET = "registration-documents";
const RATE_PER_PARTICIPANT = 400;

function AdminDashboard({ user, onLogout }) {
  const [teamCode, setTeamCode] = useState("");
  const [activeSection, setActiveSection] = useState("team-verification");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [staffRole, setStaffRole] = useState(null);
  const [team, setTeam] = useState(null);
  const [members, setMembers] = useState([]);

  const [loading, setLoading] = useState(false);
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Approval confirmation modal
  const [showApprovalModal, setShowApprovalModal] =
    useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);

  // Document preview modal
  const [previewDocument, setPreviewDocument] =
    useState(null);

  useEffect(() => {
    let active = true;
    const loadStaffRole = async () => {
      const { data, error } = await supabase.rpc("get_my_staff_role");
      if (!error && active) setStaffRole(data || null);
    };
    loadStaffRole();
    return () => { active = false; };
  }, [user?.id]);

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
      const { data: staffRole, error: authError } = await supabase.rpc("get_my_staff_role");
      if (authError || !["admin", "coordinator"].includes(staffRole)) {
        throw new Error("You are not authorized to access registration data.");
      }
      const { data, error: verificationError } = await supabase.functions.invoke(
        "get-team-verification",
        { body: { teamCode: code } }
      );
      if (verificationError) {
        let message = verificationError.message || "Unable to retrieve this team.";
        try {
          const response = verificationError.context;
          if (response && typeof response.json === "function") {
            const body = await response.json();
            if (body?.error) message = body.error;
          }
        } catch {
          // Keep the original function error.
        }
        throw new Error(message);
      }
      if (!data?.success || !data.team) {
        throw new Error(data?.error || `No team found with Team Code "${code}".`);
      }
      setTeam(data.team);
      setMembers(Array.isArray(data.members) ? data.members : []);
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
    if (participantCount < 4 || participantCount > 5) {
      setError("A team must have 4 or 5 participants including the leader before approval.");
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

  const openRejectModal = () => {
    if (!team || team.status !== "pending" || rejecting) return;
    setError("");
    setSuccess("");
    setShowRejectModal(true);
  };

  const closeRejectModal = () => {
    if (rejecting) return;
    setShowRejectModal(false);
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

      if (showApprovalModal && !approving) {
        closeApprovalModal();
        return;
      }

      if (showRejectModal && !rejecting) {
        closeRejectModal();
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
    previewDocument,
    approving,
    rejecting,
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
      const { data: staffRole, error: authError } = await supabase.rpc("get_my_staff_role");
      if (authError || staffRole !== "admin") {
        throw new Error("Only an administrator can approve teams.");
      }
      const { error: approvalError } = await supabase.rpc(
        "approve_synapse_team",
        { p_team_code: team.team_code }
      );
      if (approvalError) throw approvalError;
      setTeam((previous) => ({ ...previous, status: "approved" }));
      setShowApprovalModal(false);
      setSuccess(`${team.team_name} has been approved successfully.`);
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to approve the team.");
    } finally {
      setApproving(false);
    }
  };

  const confirmRejection = async () => {
    if (!team || !user || rejecting || team.status !== "pending") return;
    setRejecting(true);
    setError("");
    setSuccess("");

    try {
      const { data: staffRole, error: authError } = await supabase.rpc("get_my_staff_role");
      if (authError || staffRole !== "admin") {
        throw new Error("Only an administrator can reject teams.");
      }

      const { error: rejectionError } = await supabase.rpc(
        "reject_synapse_team",
        { p_team_code: team.team_code }
      );
      if (rejectionError) throw rejectionError;

      setTeam((previous) => ({ ...previous, status: "rejected" }));
      setShowRejectModal(false);
      setSuccess(`${team.team_name} has been rejected.`);
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to reject the team.");
    } finally {
      setRejecting(false);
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

      <div className="syn-admin-layout">
        <aside className={`syn-admin-sidebar ${mobileNavOpen ? "is-open" : ""}`}>
          <div className="syn-admin-sidebar-heading"><span>WORKSPACE</span><button type="button" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation"><X /></button></div>
          <nav aria-label="Admin navigation">
            {staffRole === "admin" && <button className={activeSection === "overview" ? "active" : ""} onClick={() => navigateTo("overview")}><LayoutDashboard /><span>Overview</span></button>}
            {staffRole === "admin" && <button className={activeSection === "registrations" ? "active" : ""} onClick={() => navigateTo("registrations")}><ClipboardList /><span>Registrations</span></button>}
            {staffRole === "admin" && <button className={activeSection === "downloads" ? "active" : ""} onClick={() => navigateTo("downloads")}><Download /><span>Download</span></button>}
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
            <h1>{({ overview: "OVERVIEW", "team-verification": "TEAM VERIFICATION", announcements: "ANNOUNCEMENTS", sponsors: "SPONSORS", mentors: "MENTORS", registrations: "REGISTRATIONS", downloads: "DOWNLOAD" })[activeSection]}</h1>
            <p>{({ overview: "Your central workspace for managing the hackathon.", "team-verification": "Search a registered team and review their registration before approving participation.", announcements: "Create and manage announcements displayed on the public website.", sponsors: "Manage sponsor and partner information.", mentors: "Manage mentor profiles and information.", registrations: "View student registrations and monitor team approval status.", downloads: "Export registration, approved team, and rejected team data as CSV files." })[activeSection]}</p>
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
              <button type="button" onClick={() => navigateTo("downloads")}><Download /><span><strong>Download</strong><small>Export registration, approved and rejected team data</small></span><b>→</b></button>
              <button type="button" onClick={() => navigateTo("team-verification")}><ShieldCheck /><span><strong>Team Verification</strong><small>Review registrations and approve eligible teams</small></span><b>→</b></button>
              <button type="button" onClick={() => navigateTo("announcements")}><Megaphone /><span><strong>Announcements</strong><small>Publish and manage website updates</small></span><b>→</b></button>
              <button type="button" onClick={() => navigateTo("sponsors")}><Handshake /><span><strong>Sponsors</strong><small>Manage partners and sponsor information</small></span><b>→</b></button>
              <button type="button" onClick={() => navigateTo("mentors")}><GraduationCap /><span><strong>Mentors</strong><small>Manage mentor profiles and details</small></span><b>→</b></button>
            </div>
          </section>
        )}

        {activeSection === "registrations" && staffRole === "admin" && <AdminRegistrations refreshKey={refreshKey} />}
        {activeSection === "downloads" && staffRole === "admin" && <AdminDownloads refreshKey={refreshKey} />}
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
                    : team.status === "rejected"
                    ? "rejected"
                    : ""
                }`}
              >
                {(team.status || "pending").toUpperCase()}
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

            {staffRole === "admin" ? (
            <div className="admin-approval">

              {team.status === "approved" ? (

                <div className="admin-approved-state">
                  <strong>✓ TEAM APPROVED</strong>
                  <span>This team is officially participating in Synapse Hackathon 2027.</span>
                </div>

              ) : team.status === "rejected" ? (

                <div className="admin-rejected-state">
                  <strong>✕ TEAM REJECTED</strong>
                  <span>This registration has been rejected and recorded.</span>
                </div>

              ) : (

                <>
                  <div>
                    <span>FINAL CHECK</span>
                    <h3>Verify this team's participation?</h3>
                    <p>
                      Approve only after verifying participant details, ID proofs,
                      transaction ID, payment screenshot and payment amount. You can
                      also reject this registration if it does not meet the requirements.
                    </p>
                  </div>

                  <div className="admin-approval-actions">
                    <button
                      type="button"
                      className="admin-reject-button"
                      onClick={openRejectModal}
                      disabled={approving || rejecting}
                    >
                      REJECT TEAM <span>✕</span>
                    </button>
                    <button
                      type="button"
                      className="admin-approve-button"
                      onClick={approveTeam}
                      disabled={approving || rejecting}
                    >
                      APPROVE TEAM <span>✓</span>
                    </button>
                  </div>
                </>

              )}

            </div>
            ) : (
              <div className="admin-readonly-note" role="status">
                <strong>READ-ONLY TEAM VERIFICATION</strong>
                <span>You can review participant details, ID proofs and payment evidence. Only an administrator can approve or reject this team.</span>
              </div>
            )}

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

      {staffRole === "admin" && showRejectModal && team && (
        <div
          className="admin-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !rejecting) closeRejectModal();
          }}
        >
          <div
            className="admin-approval-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-modal-title"
            aria-describedby="reject-modal-description"
          >
            <div className="admin-modal-header">
              <div className="admin-modal-icon admin-reject-modal-icon">!</div>
              <button
                type="button"
                className="admin-modal-close"
                onClick={closeRejectModal}
                disabled={rejecting}
                aria-label="Close rejection dialog"
              >
                ×
              </button>
            </div>

            <div className="admin-modal-content">
              <span className="admin-modal-eyebrow admin-reject-eyebrow">CONFIRM REJECTION</span>
              <h2 id="reject-modal-title">Reject this team?</h2>
              <p id="reject-modal-description" className="admin-modal-description">
                This will mark the registration as rejected and add it to the
                Rejected Teams record. The team will no longer appear as pending
                or approved.
              </p>
              <div className="admin-modal-summary">
                <div className="admin-modal-summary-row">
                  <span>TEAM</span><strong>{team.team_name}</strong>
                </div>
                <div className="admin-modal-summary-row">
                  <span>TEAM CODE</span><strong>{team.team_code}</strong>
                </div>
                <div className="admin-modal-summary-row">
                  <span>PARTICIPANTS</span><strong>{participantCount} registered</strong>
                </div>
              </div>
              <div className="admin-modal-warning admin-reject-warning">
                <span>!</span>
                <p>Please confirm that you have reviewed this registration before rejecting it.</p>
              </div>
            </div>

            <div className="admin-modal-actions">
              <button type="button" className="admin-modal-cancel" onClick={closeRejectModal} disabled={rejecting}>
                CANCEL
              </button>
              <button
                type="button"
                className="admin-modal-confirm admin-modal-reject-confirm"
                onClick={confirmRejection}
                disabled={rejecting}
              >
                {rejecting ? "REJECTING..." : "REJECT TEAM"}
                {!rejecting && <span>✕</span>}
              </button>
            </div>
          </div>
        </div>
      )}

      {staffRole === "admin" && showApprovalModal && team && (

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