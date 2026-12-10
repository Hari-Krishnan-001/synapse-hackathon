import { useCallback, useEffect, useState } from "react";
import { Download, FileSpreadsheet, RefreshCw, Users, CheckCircle2, XCircle } from "lucide-react";
import { supabase } from "../../lib/supabase";
import "./admin-downloads.css";

const PAGE_SIZE = 1000;
const MEMBER_SLOTS = 4;

const EXPORTS = [
  {
    id: "all",
    title: "Registration Team Data",
    description: "Download every submitted team with leader and all member contact details.",
    filename: "synapse-registration-teams",
    icon: Users,
    tone: "pink",
  },
  {
    id: "approved",
    title: "Approved Team Data",
    description: "Download the list of teams approved for participation.",
    filename: "synapse-approved-teams",
    icon: CheckCircle2,
    tone: "green",
  },
  {
    id: "rejected",
    title: "Rejected Team Data",
    description: "Download the list of registrations marked as rejected.",
    filename: "synapse-rejected-teams",
    icon: XCircle,
    tone: "red",
  },
];

const normalize = (value) => String(value ?? "").trim();
const normalizeEmail = (value) => normalize(value).toLowerCase();

function getTeamMembers(team) {
  const participants = Array.isArray(team.members) ? team.members : [];
  const leaderEmail = normalizeEmail(team.leader_email);
  return participants.filter((person) => {
    const role = normalize(person?.role).toLowerCase();
    const email = normalizeEmail(person?.email);
    return role !== "leader" && !(leaderEmail && email === leaderEmail);
  });
}

function csvCell(value) {
  let text = normalize(value);
  // Prevent spreadsheet formula execution when CSVs are opened in Excel or Sheets.
  if (/^[=+@\-\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

function buildCsv(headers, rows) {
  return "\uFEFF" + [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

function downloadCsv(filename, content) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename + "-" + new Date().toISOString().slice(0, 10) + ".csv";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getRegistrationHeaders() {
  const headers = [
    "Team Code", "Team Name", "College Name",
    "Leader Name", "Leader Email", "Leader Phone Number",
  ];
  for (let index = 1; index <= MEMBER_SLOTS; index += 1) {
    headers.push("Member " + index + " Name", "Member " + index + " Email", "Member " + index + " Phone Number");
  }
  return headers;
}

function getRegistrationRow(team) {
  const members = getTeamMembers(team);
  const row = [
    team.team_code, team.team_name, team.college_name,
    team.leader_name, team.leader_email, team.leader_phone,
  ];
  for (let index = 0; index < MEMBER_SLOTS; index += 1) {
    const member = members[index];
    row.push(member?.name, member?.email, member?.phone);
  }
  return row;
}

function getStatusRows(teams, status) {
  return teams.filter((team) => normalize(team.status).toLowerCase() === status);
}

function AdminDownloads({ refreshKey = 0 }) {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState("");
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadTeams = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data: role, error: roleError } = await supabase.rpc("get_my_staff_role");
      if (roleError || role !== "admin") {
        throw new Error("Only an administrator can download registration data.");
      }

      const allRows = [];
      for (let offset = 0; ; offset += PAGE_SIZE) {
        const { data, error: queryError } = await supabase
          .from("registrations")
          .select("team_code, team_name, college_name, leader_name, leader_email, leader_phone, members, status")
          .order("created_at", { ascending: true })
          .range(offset, offset + PAGE_SIZE - 1);
        if (queryError) throw queryError;
        const page = Array.isArray(data) ? data : [];
        allRows.push(...page);
        if (page.length < PAGE_SIZE) break;
      }

      setTeams(allRows);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Unable to load export data:", err);
      setError(err.message || "Unable to load registration data. Please try again.");
      setTeams([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTeams();
  }, [loadTeams, refreshKey]);

  const counts = {
    all: teams.length,
    approved: getStatusRows(teams, "approved").length,
    rejected: getStatusRows(teams, "rejected").length,
  };

  const handleDownload = (type) => {
    if (loading || downloading) return;
    setError("");
    setDownloading(type);
    try {
      const selected = type === "all" ? teams : getStatusRows(teams, type);
      let headers;
      let rows;
      if (type === "all") {
        headers = getRegistrationHeaders();
        rows = selected.map(getRegistrationRow);
      } else {
        headers = ["Team Code", "Team Name", "College Name", "Leader Name", "Leader Email"];
        rows = selected.map((team) => [
          team.team_code, team.team_name, team.college_name,
          team.leader_name, team.leader_email,
        ]);
      }

      const config = EXPORTS.find((item) => item.id === type);
      downloadCsv(config.filename, buildCsv(headers, rows));
    } catch (err) {
      console.error("Unable to create CSV export:", err);
      setError("Unable to create the CSV file. Please try again.");
    } finally {
      setDownloading("");
    }
  };

  return (
    <section className="admin-downloads">
      <div className="admin-downloads-intro">
        <div>
          <span>DATA EXPORT CENTER</span>
          <h2>Download Team Data</h2>
          <p>Export registration records as CSV files that open in Google Sheets, Microsoft Excel, and other spreadsheet apps.</p>
        </div>
        <div className="admin-downloads-updated">
          <FileSpreadsheet size={18} />
          <span>{loading ? "Loading records…" : lastUpdated ? "Data loaded " + lastUpdated.toLocaleTimeString() : "No data loaded"}</span>
        </div>
      </div>

      <div className="admin-downloads-summary">
        <div><span>Total registrations</span><strong>{loading ? "—" : counts.all}</strong></div>
        <div><span>Approved teams</span><strong>{loading ? "—" : counts.approved}</strong></div>
        <div><span>Rejected teams</span><strong>{loading ? "—" : counts.rejected}</strong></div>
      </div>

      {error && <div className="admin-downloads-error" role="alert">{error}</div>}

      <div className="admin-downloads-grid">
        {EXPORTS.map(({ id, title, description, icon: Icon, tone }) => (
          <article className={"admin-download-card " + tone} key={id}>
            <div className="admin-download-card-top">
              <span className="admin-download-icon"><Icon size={21} /></span>
              <span className="admin-download-format">CSV FILE</span>
            </div>
            <div className="admin-download-card-copy">
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
            <div className="admin-download-card-footer">
              <span>{loading ? "…" : counts[id] + " team" + (counts[id] === 1 ? "" : "s")}</span>
              <button type="button" onClick={() => handleDownload(id)} disabled={loading || Boolean(downloading) || Boolean(error)}>
                <Download size={16} />
                <span>{downloading === id ? "Preparing…" : "Download CSV"}</span>
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="admin-downloads-note">
        <FileSpreadsheet size={18} />
        <p><strong>Google Sheets compatible.</strong> Each download is a UTF-8 CSV file with separate columns for each participant. Open Google Sheets and choose <em>File → Import → Upload</em> to import it.</p>
      </div>

      <div className="admin-downloads-actions">
        <button type="button" onClick={loadTeams} disabled={loading}>
          <RefreshCw size={15} className={loading ? "is-spinning" : ""} />
          {loading ? "Refreshing data…" : "Refresh data"}
        </button>
      </div>
    </section>
  );
}

export default AdminDownloads;
