import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import "./admin-announcements.css";

function AdminAnnouncements({ user, refreshKey = 0 }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [announcements, setAnnouncements] = useState([]);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const checkAuthorization = async () => {
    const { data: authorized, error: authError } = await supabase.rpc("get_my_staff_role");

    if (authError || !["admin", "coordinator"].includes(authorized)) {
      throw new Error("You are not authorized to manage announcements.");
    }
  };

  const loadAnnouncements = async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .from("announcements")
        .select("id, title, content, created_by, is_published, created_at")
        .order("created_at", { ascending: false });

      if (fetchError) throw fetchError;

      setAnnouncements(data || []);
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to load announcements.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, [refreshKey]);

  const resetForm = () => {
    setTitle("");
    setContent("");
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle || !trimmedContent) {
      setError("Please enter both an announcement title and message.");
      setSuccess("");
      return;
    }

    if (!user?.id) {
      setError("Coordinator session is unavailable. Please log in again.");
      setSuccess("");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await checkAuthorization();

      if (editingId) {
        const { error: updateError } = await supabase
          .from("announcements")
          .update({
            title: trimmedTitle,
            content: trimmedContent,
            is_published: true,
            published_at: new Date().toISOString(),
          })
          .eq("id", editingId);

        if (updateError) throw updateError;

        setSuccess("Announcement updated and published successfully.");
      } else {
        const { error: insertError } = await supabase
          .from("announcements")
          .insert({
            title: trimmedTitle,
            content: trimmedContent,
            created_by: user.id,
            is_published: true,
            published_at: new Date().toISOString(),
          });

        if (insertError) throw insertError;

        setSuccess("Announcement published successfully.");
      }

      resetForm();
      await loadAnnouncements();
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to publish the announcement.");
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (announcement) => {
    setTitle(announcement.title || "");
    setContent(announcement.content || "");
    setEditingId(announcement.id);
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEditing = () => {
    resetForm();
    setError("");
    setSuccess("");
  };

  const requestDelete = (announcement) => {
    setError("");
    setSuccess("");
    setDeleteTarget(announcement);
  };

  const closeDeleteModal = () => {
    if (!deletingId) setDeleteTarget(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deletingId) return;

    setDeletingId(deleteTarget.id);
    setError("");
    setSuccess("");

    try {
      await checkAuthorization();

      const { error: deleteError } = await supabase
        .from("announcements")
        .delete()
        .eq("id", deleteTarget.id);

      if (deleteError) throw deleteError;

      if (editingId === deleteTarget.id) {
        resetForm();
      }

      setDeleteTarget(null);
      setSuccess("Announcement deleted successfully.");
      await loadAnnouncements();
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to delete the announcement.");
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (value) => {
    if (!value) return "";

    return new Date(value).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <section className="announcement-manager">
      <div className="announcement-manager-heading">
        <div>
          <span>PUBLIC COMMUNICATION</span>
          <h2>{editingId ? "EDIT ANNOUNCEMENT" : "PUBLISH ANNOUNCEMENT"}</h2>
          <p>
            Publish important hackathon updates instantly to the public announcements window.
          </p>
        </div>

        <div className="announcement-live-badge">
          <span />
          LIVE
        </div>
      </div>

      <form className="announcement-form" onSubmit={handleSubmit}>
        <div className="announcement-field">
          <label htmlFor="announcement-title">ANNOUNCEMENT TITLE</label>
          <input
            id="announcement-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Enter announcement title"
            maxLength={150}
            disabled={saving}
          />
        </div>

        <div className="announcement-field">
          <label htmlFor="announcement-content">MESSAGE</label>
          <textarea
            id="announcement-content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Write the announcement message..."
            rows={5}
            maxLength={2000}
            disabled={saving}
          />
        </div>

        <div className="announcement-form-actions">
          {editingId && (
            <button
              type="button"
              className="announcement-cancel-button"
              onClick={cancelEditing}
              disabled={saving}
            >
              CANCEL EDIT
            </button>
          )}

          <button
            type="submit"
            className="announcement-publish-button"
            disabled={saving}
          >
            {saving
              ? editingId
                ? "UPDATING..."
                : "PUBLISHING..."
              : editingId
                ? "UPDATE & PUBLISH"
                : "PUBLISH ANNOUNCEMENT"}
            {!saving && <span>→</span>}
          </button>
        </div>
      </form>

      {(error || success) && (
        <div
          className={`announcement-feedback ${error ? "is-error" : "is-success"}`}
          role={error ? "alert" : "status"}
        >
          {error || success}
        </div>
      )}

      <div className="announcement-history">
        <div className="announcement-history-heading">
          <div>
            <span>PUBLISHED UPDATES</span>
            <h3>ANNOUNCEMENT HISTORY</h3>
          </div>
          <strong>{announcements.length}</strong>
        </div>

        {loading ? (
          <div className="announcement-empty">LOADING ANNOUNCEMENTS...</div>
        ) : announcements.length === 0 ? (
          <div className="announcement-empty">NO ANNOUNCEMENTS PUBLISHED YET.</div>
        ) : (
          <div className="announcement-list">
            {announcements.map((announcement) => (
              <article className="announcement-item" key={announcement.id}>
                <div className="announcement-item-topline">
                  <span>{announcement.is_published ? "PUBLISHED" : "DRAFT"}</span>
                  <time>{formatDate(announcement.created_at)}</time>
                </div>

                <h4>{announcement.title}</h4>
                <p>{announcement.content}</p>

                <div className="announcement-item-actions">
                  <button
                    type="button"
                    onClick={() => startEditing(announcement)}
                  >
                    EDIT
                  </button>
                  <button
                    type="button"
                    className="danger"
                    onClick={() => requestDelete(announcement)}
                  >
                    DELETE
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {deleteTarget && (
        <div
          className="announcement-delete-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDeleteModal();
          }}
        >
          <div
            className="announcement-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="announcement-delete-title"
          >
            <div className="announcement-delete-icon">!</div>
            <span>REMOVE PUBLIC UPDATE</span>
            <h3 id="announcement-delete-title">Delete Announcement?</h3>
            <p>
              This will permanently remove the selected announcement from the public announcements list.
            </p>

            <div className="announcement-delete-actions">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={Boolean(deletingId)}
              >
                CANCEL
              </button>
              <button
                type="button"
                className="danger"
                onClick={confirmDelete}
                disabled={Boolean(deletingId)}
              >
                {deletingId ? "DELETING..." : "DELETE ANNOUNCEMENT"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default AdminAnnouncements;