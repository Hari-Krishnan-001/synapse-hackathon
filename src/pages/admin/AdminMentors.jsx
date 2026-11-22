import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import "./admin-content.css";

const EMPTY_FORM = {
  name: "",
  role: "",
  image_url: "",
  bio: "",
  linkedin_url: "",
};

function AdminMentors() {
  const [mentors, setMentors] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);

  const [editingId, setEditingId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const checkCoordinator = async () => {
    const { data: authorized, error: authError } =
      await supabase.rpc("get_my_staff_role");

    if (authError || !["admin", "coordinator"].includes(authorized)) {
      throw new Error(
        "You are not authorized to manage mentors."
      );
    }
  };

  const loadMentors = async () => {
    setLoading(true);
    setError("");

    try {
      await checkCoordinator();

      const { data, error: fetchError } = await supabase
        .from("mentors")
        .select("id, name, role_title, photo_url, bio, display_order, is_published, created_at")
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (fetchError) {
        throw fetchError;
      }

      setMentors(data || []);
    } catch (err) {
      console.error(err);
      setError(
        err.message || "Unable to load mentors."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMentors();
  }, []);

  const clearMessages = () => {
    setError("");
    setSuccess("");
  };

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
    clearMessages();

    if (!form.name.trim()) {
      setError("Please enter the mentor name.");
      return;
    }

    if (!form.role.trim()) {
      setError("Please enter the mentor role.");
      return;
    }

    setSaving(true);

    try {
      await checkCoordinator();

      const mentorData = {
        name: form.name.trim(),
        role_title: form.role.trim(),
        photo_url: form.image_url.trim() || null,
        bio: form.bio.trim() || null,
      };

      if (editingId) {
        const { error: updateError } = await supabase
          .from("mentors")
          .update(mentorData)
          .eq("id", editingId);

        if (updateError) {
          throw updateError;
        }

        setSuccess("Mentor updated successfully.");
      } else {
        const { error: insertError } = await supabase
          .from("mentors")
          .insert(mentorData);

        if (insertError) {
          throw insertError;
        }

        setSuccess("Mentor added successfully.");
      }

      resetForm();
      await loadMentors();
    } catch (err) {
      console.error(err);
      setError(
        err.message || "Unable to save mentor."
      );
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (mentor) => {
    clearMessages();

    setEditingId(mentor.id);

    setForm({
      name: mentor.name || "",
      role: mentor.role_title || "",
      image_url: mentor.photo_url || "",
      bio: mentor.bio || "",
      linkedin_url: mentor.linkedin_url || "",
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const cancelEdit = () => {
    resetForm();
    clearMessages();
  };

  const requestDelete = (id) => {
    clearMessages();
    setDeleteId(id);
  };

  const cancelDelete = () => {
    if (deleting) return;
    setDeleteId(null);
  };

  const confirmDelete = async () => {
    if (!deleteId || deleting) return;

    setDeleting(true);
    clearMessages();

    try {
      await checkCoordinator();

      const { error: deleteError } = await supabase
        .from("mentors")
        .delete()
        .eq("id", deleteId);

      if (deleteError) {
        throw deleteError;
      }

      setDeleteId(null);
      setSuccess("Mentor deleted successfully.");

      if (editingId === deleteId) {
        resetForm();
      }

      await loadMentors();
    } catch (err) {
      console.error(err);
      setError(
        err.message || "Unable to delete mentor."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="admin-content-manager admin-mentors-manager">
      <div className="admin-content-heading">
        <div>
          <span>WEBSITE CONTENT</span>
          <h2>MENTORS</h2>
          <p>
            Add and manage mentors displayed on the public
            Synapse Hackathon website.
          </p>
        </div>

        <div className="admin-content-badge">
          {mentors.length} TOTAL
        </div>
      </div>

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

      <div className="admin-content-grid">
        <div className="admin-content-card admin-mentor-create">
          <div className="admin-content-card-heading">
            <span>01</span>
            <div>
              <h3>
                {editingId ? "EDIT MENTOR" : "ADD MENTOR"}
              </h3>
              <p>
                {editingId
                  ? "Update the mentor details."
                  : "Add a mentor to the public website."}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="admin-content-field">
              <label htmlFor="mentor-name">
                NAME
              </label>
              <input
                id="mentor-name"
                name="name"
                type="text"
                placeholder="Mentor name"
                value={form.name}
                onChange={handleChange}
                maxLength={120}
                disabled={saving}
              />
            </div>

            <div className="admin-content-field">
              <label htmlFor="mentor-role">
                ROLE
              </label>
              <input
                id="mentor-role"
                name="role"
                type="text"
                placeholder="e.g. SOFTWARE ENGINEER"
                value={form.role}
                onChange={handleChange}
                maxLength={120}
                disabled={saving}
              />
            </div>

            <div className="admin-content-field">
              <label htmlFor="mentor-image">
                IMAGE URL
              </label>
              <input
                id="mentor-image"
                name="image_url"
                type="url"
                placeholder="https://example.com/mentor.jpg"
                value={form.image_url}
                onChange={handleChange}
                disabled={saving}
              />
            </div>

            <div className="admin-content-field">
              <label htmlFor="mentor-linkedin">
                LINKEDIN URL
              </label>
              <input
                id="mentor-linkedin"
                name="linkedin_url"
                type="url"
                placeholder="https://www.linkedin.com/in/mentor"
                value={form.linkedin_url}
                onChange={handleChange}
                disabled={saving}
              />
            </div>

            <div className="admin-content-field">
              <label htmlFor="mentor-bio">
                BIO
              </label>
              <textarea
                id="mentor-bio"
                name="bio"
                placeholder="Short mentor bio or organization details"
                value={form.bio}
                onChange={handleChange}
                rows={5}
                maxLength={1000}
                disabled={saving}
              />
            </div>

            <div className="admin-mentor-form-actions">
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
                  ? "UPDATE MENTOR"
                  : "ADD MENTOR"}
                {!saving && <span>→</span>}
              </button>
            </div>
          </form>
        </div>

        <div className="admin-content-card admin-mentor-list">
          <div className="admin-content-card-heading">
            <span>02</span>
            <div>
              <h3>MENTOR LIST</h3>
              <p>
                Manage the mentors currently stored in Supabase.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="admin-content-empty">
              LOADING MENTORS...
            </div>
          ) : mentors.length === 0 ? (
            <div className="admin-content-empty">
              NO MENTORS YET.
            </div>
          ) : (
            <div className="admin-mentor-items">
              {mentors.map((mentor, index) => (
                <article
                  className="admin-mentor-item"
                  key={mentor.id}
                >
                  <div className="admin-mentor-number">
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  <div className="admin-mentor-image">
                    {mentor.image_url ? (
                      <img
                        src={mentor.image_url}
                        alt={mentor.name}
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <span>
                        {mentor.name
                          ?.charAt(0)
                          .toUpperCase() || "M"}
                      </span>
                    )}
                  </div>

                  <div className="admin-mentor-info">
                    <strong>{mentor.name}</strong>
                    <span>{mentor.role}</span>
                    {mentor.linkedin_url && (
                      <a
                        className="admin-mentor-linkedin"
                        href={mentor.linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        LINKEDIN ↗
                      </a>
                    )}
                    <p>
                      {mentor.bio || "No bio provided"}
                    </p>
                  </div>

                  <div className="admin-mentor-actions">
                    <button
                      type="button"
                      className="admin-content-secondary-button"
                      onClick={() => startEdit(mentor)}
                      disabled={saving || deleting}
                    >
                      EDIT
                    </button>

                    <button
                      type="button"
                      className="admin-content-danger-button"
                      onClick={() => requestDelete(mentor.id)}
                      disabled={saving || deleting}
                    >
                      DELETE
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {deleteId && (
        <div
          className="admin-mentor-confirm-overlay"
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
            className="admin-mentor-confirm"
            role="dialog"
            aria-modal="true"
          >
            <span>DELETE MENTOR</span>

            <h3>Are you sure?</h3>

            <p>
              This mentor will be removed from the public
              mentor list.
            </p>

            <div className="admin-mentor-confirm-actions">
              <button
                type="button"
                className="admin-content-secondary-button"
                onClick={cancelDelete}
                disabled={deleting}
              >
                CANCEL
              </button>

              <button
                type="button"
                className="admin-content-danger-button"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? "DELETING..." : "DELETE MENTOR"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default AdminMentors;