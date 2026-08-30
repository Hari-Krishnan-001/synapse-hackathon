import { useState } from "react";
import {
  X,
  Plus,
  Trash2,
  Users,
  ArrowRight,
  MessageCircle,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import "../styles/registration.css";

const WHATSAPP_GROUP_URL =
  "https://chat.whatsapp.com/F6seXvDO7b21g2Mt2gRQJi?s=cl&p=a&ilr=0";

function RegistrationModal({ isOpen, onClose }) {
  const [teamName, setTeamName] = useState("");
  const [college, setCollege] = useState("");

  const [leader, setLeader] = useState({
    name: "",
    email: "",
    phone: "",
  });

  const [members, setMembers] = useState([
    {
      name: "",
      email: "",
      phone: "",
    },
    {
      name: "",
      email: "",
      phone: "",
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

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

  const addMember = () => {
    if (members.length < 3) {
      setMembers((previous) => [
        ...previous,
        {
          name: "",
          email: "",
          phone: "",
        },
      ]);
    }
  };

  const removeMember = (index) => {
    if (members.length > 2) {
      setMembers((previous) =>
        previous.filter((_, memberIndex) => memberIndex !== index)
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
    });

    setMembers([
      {
        name: "",
        email: "",
        phone: "",
      },
      {
        name: "",
        email: "",
        phone: "",
      },
    ]);

    setError("");
    setSuccess(false);
  };

  const handleClose = () => {
    if (loading) {
      return;
    }

    resetForm();
    onClose();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!teamName.trim()) {
      setError("Please enter a team name.");
      return;
    }

    if (!college.trim()) {
      setError("Please enter your college name.");
      return;
    }

    if (!leader.name.trim()) {
      setError("Please enter the team leader's name.");
      return;
    }

    if (!leader.email.trim()) {
      setError("Please enter the team leader's email.");
      return;
    }

    if (!leader.phone.trim()) {
      setError("Please enter the team leader's phone number.");
      return;
    }

    const incompleteMember = members.find(
      (member) =>
        !member.name.trim() ||
        !member.email.trim() ||
        !member.phone.trim()
    );

    if (incompleteMember) {
      setError("Please complete the details of all team members.");
      return;
    }

    setLoading(true);

    try {
      // Create the team
      const { data: team, error: teamError } = await supabase
        .from("teams")
        .insert({
          team_name: teamName.trim(),
          leader_name: leader.name.trim(),
          leader_email: leader.email.trim(),
          leader_phone: leader.phone.trim(),
          college: college.trim(),
        })
        .select("id")
        .single();

      if (teamError) {
        throw teamError;
      }

      // Leader + members = total participants
      const participants = [
        {
          team_id: team.id,
          name: leader.name.trim(),
          email: leader.email.trim(),
          phone: leader.phone.trim(),
          role: "leader",
        },
        ...members.map((member) => ({
          team_id: team.id,
          name: member.name.trim(),
          email: member.email.trim(),
          phone: member.phone.trim(),
          role: "member",
        })),
      ];

      const { error: participantError } = await supabase
        .from("participants")
        .insert(participants);

      if (participantError) {
        // Remove the team if participant insertion failed.
        await supabase
          .from("teams")
          .delete()
          .eq("id", team.id);

        throw participantError;
      }

      setSuccess(true);
    } catch (submissionError) {
      console.error("Registration error:", submissionError);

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
              Your team has been successfully registered for
              SYNAPSE Hackathon 2026.
            </p>

            <div className="registration-success-team">
              <span>TEAM</span>
              <strong>{teamName}</strong>
            </div>

            <div className="registration-success-team">
              <span>PARTICIPANTS</span>
              <strong>{members.length + 1}</strong>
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
                Build your team and secure your place at
                SYNAPSE 2026.
              </p>
            </div>

            <form
              className="registration-form"
              onSubmit={handleSubmit}
            >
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
                        setTeamName(event.target.value)
                      }
                      placeholder="Enter team name"
                      required
                    />
                  </label>

                  <label>
                    <span>College / Institution</span>
                    <input
                      type="text"
                      value={college}
                      onChange={(event) =>
                        setCollege(event.target.value)
                      }
                      placeholder="Enter college name"
                      required
                    />
                  </label>
                </div>
              </section>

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
              </section>

              <section className="registration-section">
                <div className="registration-members-heading">
                  <div className="registration-section-title">
                    <Users size={18} />
                    <span>
                      TEAM MEMBERS ({members.length + 1}/4)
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
                  A team must have 3–4 participants including
                  the team leader.
                </p>

                <div className="registration-members">
                  {members.map((member, index) => (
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
                              removeMember(index)
                            }
                            aria-label={`Remove member ${
                              index + 2
                            }`}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>

                      <div className="registration-grid">
                        <label>
                          <span>Full Name</span>
                          <input
                            type="text"
                            value={member.name}
                            onChange={(event) =>
                              updateMember(
                                index,
                                "name",
                                event.target.value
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
                            onChange={(event) =>
                              updateMember(
                                index,
                                "email",
                                event.target.value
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
                            onChange={(event) =>
                              updateMember(
                                index,
                                "phone",
                                event.target.value
                              )
                            }
                            placeholder="Phone number"
                            required
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {error && (
                <div className="registration-error">
                  {error}
                </div>
              )}

              <div className="registration-footer">
                <div className="registration-count">
                  <span>Total Participants</span>
                  <strong>{members.length + 1}</strong>
                </div>

                <button
                  type="submit"
                  className="registration-submit"
                  disabled={loading}
                >
                  {loading
                    ? "Registering..."
                    : "Complete Registration"}

                  {!loading && <ArrowRight size={18} />}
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