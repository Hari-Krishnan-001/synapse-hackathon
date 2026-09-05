import { useEffect, useState } from "react";
import { X, Megaphone } from "lucide-react";
import { supabase } from "../lib/supabase";
import "../styles/announcements-modal.css";

function AnnouncementsModal({ isOpen, onClose }) {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    let mounted = true;

    const loadAnnouncements = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from("announcements")
        .select("id, title, content, created_at")
        .eq("is_published", true)
        .order("created_at", {
          ascending: false,
        });

      if (error) {
        console.error(
          "Unable to load announcements:",
          error
        );

        if (mounted) {
          setAnnouncements([]);
          setLoading(false);
        }

        return;
      }

      if (mounted) {
        setAnnouncements(data || []);
        setLoading(false);
      }
    };

    loadAnnouncements();

    const channel = supabase
      .channel("public-announcements-modal")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "announcements",
        },
        () => {
          loadAnnouncements();
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="announcements-modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget
        ) {
          onClose();
        }
      }}
    >
      <div
        className="announcements-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="announcements-modal-title"
      >
        <div className="announcements-modal-header">
          <div className="announcements-modal-heading">
            <div className="announcements-modal-icon">
              <Megaphone size={15} />
            </div>

            <div>
              <span>LATEST UPDATES</span>
              <h2 id="announcements-modal-title">
                ANNOUNCEMENTS
              </h2>
            </div>
          </div>

          <button
            type="button"
            className="announcements-modal-close"
            onClick={onClose}
            aria-label="Close announcements"
          >
            <X size={17} />
          </button>
        </div>

        <div className="announcements-modal-content">
          {loading ? (
            <div className="announcements-modal-state">
              LOADING ANNOUNCEMENTS...
            </div>
          ) : announcements.length === 0 ? (
            <div className="announcements-modal-state">
              NO ANNOUNCEMENTS YET.
            </div>
          ) : (
            <div className="announcements-modal-list">
              {announcements.map(
                (announcement, index) => (
                  <article
                    className="announcements-modal-item"
                    key={announcement.id}
                  >
                    <div className="announcements-modal-number">
                      {String(index + 1).padStart(
                        2,
                        "0"
                      )}
                    </div>

                    <div className="announcements-modal-item-body">
                      <div className="announcements-modal-meta">
                        <span>ANNOUNCEMENT</span>
                        <time>
                          {new Date(
                            announcement.created_at
                          ).toLocaleDateString(
                            "en-IN",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            }
                          )}
                        </time>
                      </div>

                      <h3>
                        {announcement.title}
                      </h3>

                      <p>
                        {announcement.content}
                      </p>
                    </div>
                  </article>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AnnouncementsModal;
