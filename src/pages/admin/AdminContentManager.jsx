import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import "./admin-content.css";

const EMPTY_FORM = {
  name: "",
  logo_url: "",
  website_url: "",
};

function AdminContentManager({ refreshKey = 0 }) {
  const [sponsors, setSponsors] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);

  const [editingId, setEditingId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSponsors = async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .from("sponsors")
        .select("*")
        .order("created_at", {
          ascending: false,
        });

      if (fetchError) {
        throw fetchError;
      }

      setSponsors(data || []);
    } catch (err) {
      console.error(err);
      setError(
        err.message || "Unable to load sponsors."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSponsors();
  }, [refreshKey]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Please enter the sponsor name.");
      return;
    }

    setSaving(true);

    try {
      const {
        data: authorized,
        error: authError,
      } = await supabase.rpc("get_my_staff_role");

      if (authError || !["admin", "coordinator"].includes(authorized)) {
        throw new Error(
          "You are not authorized to manage sponsors."
        );
      }

      const sponsorData = {
        name: form.name.trim(),
        logo_url: form.logo_url.trim() || null,
        website_url:
          form.website_url.trim() || null,
        is_published: true,
      };

      if (editingId) {
        const { error: updateError } = await supabase
          .from("sponsors")
          .update(sponsorData)
          .eq("id", editingId);

        if (updateError) {
          throw updateError;
        }

        setSuccess("Sponsor updated successfully.");
      } else {
        const { error: insertError } = await supabase
          .from("sponsors")
          .insert(sponsorData);

        if (insertError) {
          throw insertError;
        }

        setSuccess("Sponsor added successfully.");
      }

      resetForm();
      await loadSponsors();
    } catch (err) {
      console.error(err);

      setError(
        err.message || "Unable to save sponsor."
      );
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (sponsor) => {
    setError("");
    setSuccess("");

    setEditingId(sponsor.id);

    setForm({
      name: sponsor.name || "",
      logo_url: sponsor.logo_url || "",
      website_url: sponsor.website_url || "",
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const cancelEdit = () => {
    resetForm();
    setError("");
    setSuccess("");
  };

  const requestDelete = (id) => {
    setError("");
    setSuccess("");
    setDeleteId(id);
  };

  const cancelDelete = () => {
    if (deleting) return;

    setDeleteId(null);
  };

  const confirmDelete = async () => {
    if (!deleteId || deleting) return;

    setDeleting(true);
    setError("");
    setSuccess("");

    try {
      const {
        data: authorized,
        error: authError,
      } = await supabase.rpc("get_my_staff_role");

      if (authError || !["admin", "coordinator"].includes(authorized)) {
        throw new Error(
          "You are not authorized to manage sponsors."
        );
      }

      const { error: deleteError } = await supabase
        .from("sponsors")
        .delete()
        .eq("id", deleteId);

      if (deleteError) {
        throw deleteError;
      }

      setDeleteId(null);
      setSuccess("Sponsor deleted successfully.");

      await loadSponsors();
    } catch (err) {
      console.error(err);

      setError(
        err.message || "Unable to delete sponsor."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="admin-content-manager">
      {/* HEADER */}
      <div className="admin-content-heading">
        <div>
          <span className="admin-content-heading-eyebrow">
            WEBSITE CONTENT
          </span>

          <h2>SPONSORS</h2>

          <p>
            Add and manage sponsors displayed on the
            public Synapse Hackathon website.
          </p>
        </div>

        <div className="admin-content-badge">
          <strong>{sponsors.length}</strong>
          <span>SPONSORS</span>
        </div>
      </div>

      {/* MESSAGES */}
      {error && (
        <div
          className="admin-content-message admin-content-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          className="admin-content-message admin-content-success"
          role="status"
        >
          {success}
        </div>
      )}

      {/* FORM */}
      <div className="admin-content-card admin-sponsor-create">
        <div className="admin-content-card-heading">
          <span>
            {editingId
              ? "EDIT SPONSOR"
              : "ADD NEW SPONSOR"}
          </span>

          <h3>
            {editingId
              ? "Update Sponsor"
              : "Sponsor Details"}
          </h3>
        </div>

        <form
          className="admin-sponsor-form"
          onSubmit={handleSubmit}
        >
          <div className="admin-content-field">
            <label htmlFor="sponsor-name">
              SPONSOR NAME
            </label>

            <input
              id="sponsor-name"
              name="name"
              type="text"
              placeholder="Enter sponsor name"
              value={form.name}
              onChange={handleChange}
              disabled={saving}
            />
          </div>

          <div className="admin-content-field">
            <label htmlFor="sponsor-logo">
              LOGO URL
            </label>

            <input
              id="sponsor-logo"
              name="logo_url"
              type="url"
              placeholder="https://example.com/logo.png"
              value={form.logo_url}
              onChange={handleChange}
              disabled={saving}
            />
          </div>

          <div className="admin-content-field">
            <label htmlFor="sponsor-website">
              WEBSITE URL
            </label>

            <input
              id="sponsor-website"
              name="website_url"
              type="url"
              placeholder="https://example.com"
              value={form.website_url}
              onChange={handleChange}
              disabled={saving}
            />
          </div>

          <div className="admin-sponsor-form-actions">
            {editingId && (
              <button
                type="button"
                className="admin-content-secondary-button"
                onClick={cancelEdit}
                disabled={saving}
              >
                CANCEL
              </button>
            )}

            <button
              type="submit"
              className="admin-content-primary-button"
              disabled={saving}
            >
              {saving
                ? "SAVING..."
                : editingId
                ? "UPDATE SPONSOR"
                : "ADD SPONSOR"}

              {!saving && <span>→</span>}
            </button>
          </div>
        </form>
      </div>

      {/* SPONSOR LIST */}
      <div className="admin-content-card admin-sponsor-list">
        <div className="admin-content-card-heading admin-sponsor-list-heading">
          <div>
            <span>CURRENT SPONSORS</span>
            <h3>Manage Sponsors</h3>
          </div>

          <button
            type="button"
            className="admin-content-primary-small"
            onClick={loadSponsors}
            disabled={loading}
          >
            {loading ? "LOADING..." : "REFRESH ↻"}
          </button>
        </div>

        {loading ? (
          <div className="admin-content-empty">
            Loading sponsors...
          </div>
        ) : sponsors.length === 0 ? (
          <div className="admin-content-empty">
            <strong>NO SPONSORS YET</strong>
            <span>
              Add the first sponsor using the form above.
            </span>
          </div>
        ) : (
          <div className="admin-sponsor-items">
            {sponsors.map((sponsor, index) => (
              <div
                className="admin-sponsor-item"
                key={sponsor.id}
              >
                <div className="admin-sponsor-number">
                  {String(index + 1).padStart(2, "0")}
                </div>

                <div className="admin-sponsor-logo">
                  {sponsor.logo_url ? (
                    <img
                      src={sponsor.logo_url}
                      alt={sponsor.name}
                      onError={(event) => {
                        event.currentTarget.style.display =
                          "none";
                      }}
                    />
                  ) : (
                    <span>
                      {sponsor.name
                        .charAt(0)
                        .toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="admin-sponsor-info">
                  <strong>{sponsor.name}</strong>

                  {sponsor.website_url ? (
                    <a
                      href={sponsor.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {sponsor.website_url}
                    </a>
                  ) : (
                    <span>
                      No website provided
                    </span>
                  )}
                </div>

                <div className="admin-sponsor-actions">
                  <button
                    type="button"
                    className="admin-content-secondary-button"
                    onClick={() => startEdit(sponsor)}
                  >
                    EDIT
                  </button>

                  <button
                    type="button"
                    className="admin-content-danger-button"
                    onClick={() =>
                      requestDelete(sponsor.id)
                    }
                  >
                    DELETE
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* DELETE CONFIRMATION */}
      {deleteId && (
        <div
          className="admin-sponsor-confirm-overlay"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !deleting
            ) {
              cancelDelete();
            }
          }}
        >
          <div
            className="admin-sponsor-confirm"
            role="dialog"
            aria-modal="true"
          >
            <span className="admin-sponsor-confirm-label">
              DELETE SPONSOR
            </span>

            <h3>Are you sure?</h3>

            <p>
              This sponsor will be removed from the
              sponsor management list.
            </p>

            <div className="admin-sponsor-confirm-actions">
              <button
                type="button"
                onClick={cancelDelete}
                disabled={deleting}
              >
                CANCEL
              </button>

              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting
                  ? "DELETING..."
                  : "DELETE SPONSOR"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default AdminContentManager;