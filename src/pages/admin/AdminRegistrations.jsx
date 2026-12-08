import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, RefreshCw, Users, CheckCircle2, Clock3, XCircle, ArrowLeft, Mail, Phone, GraduationCap } from "lucide-react";
import { supabase } from "../../lib/supabase";
import "./admin-registrations.css";

const FILTERS = [
  { id: "all", label: "Total Registrations", icon: Users },
  { id: "approved", label: "Approved Teams", icon: CheckCircle2 },
  { id: "pending", label: "Pending Teams", icon: Clock3 },
  { id: "rejected", label: "Rejected Teams", icon: XCircle },
];

const getStatus = (value) => {
  const status = String(value || "").trim().toLowerCase();
  if (status === "approved") return "approved";
  if (status === "rejected") return "rejected";
  return "pending";
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });
};

function AdminRegistrations({ refreshKey = 0 }) {
  const [registrations, setRegistrations] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data: role, error: roleError } = await supabase.rpc("get_my_staff_role");
      if (roleError || role !== "admin") {
        throw new Error("You are not authorized to view all registrations.");
      }

      const { data, error: queryError } = await supabase
        .from("registrations")
        .select("*");
      if (queryError) throw queryError;

      const rows = Array.isArray(data) ? data : [];
      rows.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
      setRegistrations(rows);
      setSelectedTeam((current) => current ? rows.find((row) => row.id === current.id) || null : null);
    } catch (err) {
      console.error("Unable to load registrations:", err);
      setError(err.message || "Unable to load registrations. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations, refreshKey]);

  const counts = useMemo(() => registrations.reduce((result, team) => {
    result[getStatus(team.status)] += 1;
    result.all += 1;
    return result;
  }, { all: 0, approved: 0, pending: 0, rejected: 0 }), [registrations]);

  const visibleTeams = useMemo(() => {
    const term = search.trim().toLowerCase();
    return registrations.filter((team) => {
      const matchesFilter = filter === "all" || getStatus(team.status) === filter;
      const matchesSearch = !term || [team.team_name, team.team_code, team.college_name, team.leader_name]
        .some((value) => String(value || "").toLowerCase().includes(term));
      return matchesFilter && matchesSearch;
    });
  }, [registrations, filter, search]);

  if (selectedTeam) {
    const allMembers = Array.isArray(selectedTeam.members) ? selectedTeam.members : [];
    const members = allMembers.filter((member) => member.role !== "leader");
    const status = getStatus(selectedTeam.status);
    return (
      <section className="registrations-workspace">
        <button type="button" className="registrations-back" onClick={() => setSelectedTeam(null)}>
          <ArrowLeft size={17} /> Back to registrations
        </button>
        <div className="registrations-detail-heading">
          <div>
            <span>TEAM REGISTRATION</span>
            <h2>{selectedTeam.team_name || "Unnamed team"}</h2>
            <p>{selectedTeam.team_code || "No team code"} · Registered {formatDate(selectedTeam.created_at)}</p>
          </div>
          <span className={`registrations-status ${status}`}>{status}</span>
        </div>
        <div className="registrations-detail-grid">
          <article><span>COLLEGE / INSTITUTION</span><strong>{selectedTeam.college_name || "Not available"}</strong></article>
          <article><span>TEAM CODE</span><strong>{selectedTeam.team_code || "Not available"}</strong></article>
          <article><span>PARTICIPANTS</span><strong>{allMembers.length || (selectedTeam.leader_name ? 1 : 0)}</strong></article>
          <article><span>REGISTRATION STATUS</span><strong className={`registrations-status-text ${status}`}>{status}</strong></article>
        </div>
        <div className="registrations-people-card">
          <div className="registrations-card-heading"><Users size={18} /><h3>Team Leader</h3></div>
          <div className="registrations-person">
            <strong>{selectedTeam.leader_name || "Name not available"}</strong>
            <span><Mail size={14} />{selectedTeam.leader_email || "Email not available"}</span>
            <span><Phone size={14} />{selectedTeam.leader_phone || "Phone not available"}</span>
          </div>
        </div>
        <div className="registrations-people-card">
          <div className="registrations-card-heading"><GraduationCap size={18} /><h3>Team Members</h3><small>{members.length}</small></div>
          {members.length ? <div className="registrations-member-list">{members.map((member, index) => (
            <div className="registrations-person" key={member.id || member.email || index}>
              <strong>{member.name || "Name not available"}</strong>
              <span><Mail size={14} />{member.email || "Email not available"}</span>
              <span><Phone size={14} />{member.phone || "Phone not available"}</span>
            </div>
          ))}</div> : <p className="registrations-empty">No additional member details are available.</p>}
        </div>
      </section>
    );
  }

  return (
    <section className="registrations-workspace">
      <div className="registrations-intro">
        <div><span>REGISTRATION MANAGEMENT</span><h2>Student Registrations</h2><p>View registered teams and track their approval status.</p></div>
        <button type="button" className="registrations-refresh" onClick={loadRegistrations} disabled={loading}>
          <RefreshCw size={16} className={loading ? "is-spinning" : ""} /> Refresh
        </button>
      </div>

      <div className="registrations-stats-grid">
        {FILTERS.map(({ id, label, icon: Icon }) => (
          <button type="button" key={id} className={`registrations-stat-card ${filter === id ? "active" : ""} ${id}`}
            onClick={() => setFilter(id)} aria-pressed={filter === id}>
            <span className="registrations-stat-icon"><Icon size={19} /></span>
            <span className="registrations-stat-label">{label}</span>
            <strong>{loading ? "—" : counts[id]}</strong>
            <small>{id === "all" ? "All submitted teams" : `Show ${label.toLowerCase()}`}</small>
          </button>
        ))}
      </div>

      {error && <div className="registrations-error" role="alert">{error}<button type="button" onClick={loadRegistrations}>Try again</button></div>}

      <div className="registrations-list-card">
        <div className="registrations-list-heading">
          <div><h3>{filter === "all" ? "All Registrations" : FILTERS.find((item) => item.id === filter)?.label}</h3><p>{visibleTeams.length} team{visibleTeams.length === 1 ? "" : "s"} found</p></div>
          <label className="registrations-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search team, code or college..." /></label>
        </div>

        {loading ? <div className="registrations-empty">Loading registrations…</div> :
          visibleTeams.length ? <div className="registrations-table-wrap"><table className="registrations-table">
            <thead><tr><th>TEAM</th><th>TEAM CODE</th><th>COLLEGE</th><th>REGISTERED</th><th>STATUS</th><th></th></tr></thead>
            <tbody>{visibleTeams.map((team) => {
              const status = getStatus(team.status);
              return <tr key={team.id || team.team_code}>
                <td><strong>{team.team_name || "Unnamed team"}</strong><small>{team.leader_name || "Leader not available"}</small></td>
                <td>{team.team_code || "—"}</td><td>{team.college_name || "—"}</td><td>{formatDate(team.created_at)}</td>
                <td><span className={`registrations-status ${status}`}>{status}</span></td>
                <td><button type="button" className="registrations-view-button" onClick={() => setSelectedTeam(team)}>View</button></td>
              </tr>;
            })}</tbody>
          </table></div> : <div className="registrations-empty">No registrations match this view.</div>}
      </div>
    </section>
  );
}

export default AdminRegistrations;
