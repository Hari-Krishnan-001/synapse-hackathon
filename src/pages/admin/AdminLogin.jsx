import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { supabase } from "../../lib/supabase";
import "./admin.css";

function AdminLogin({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleBack = () => {
    // Return to the public homepage using the existing hash navigation.
    window.location.hash = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        throw new Error("Invalid email or password.");
      }

      if (!data.user) {
        throw new Error("Unable to sign in. Please try again.");
      }

      // Keep the existing server-side staff-role authorization check.
      const { data: staffRole, error: authorizationError } =
        await supabase.rpc("get_my_staff_role");

      if (authorizationError || !["admin", "coordinator"].includes(staffRole)) {
        await supabase.auth.signOut();
        throw new Error(
          "This account is not authorized for the SYNAPSE dashboard."
        );
      }

      onLogin?.(data.user, staffRole);
    } catch (err) {
      setError(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="admin-login-page admin-login-modern">
      <button
        type="button"
        className="admin-login-back"
        onClick={handleBack}
        aria-label="Go back to the SYNAPSE website"
      >
        <ArrowLeft size={17} />
        <span>BACK TO WEBSITE</span>
      </button>

      <div className="admin-login-shell">
        <section className="admin-login-showcase" aria-label="SYNAPSE staff portal">
          <div className="admin-login-showcase-top">
            <img src="/images/logo.png" alt="SYNAPSE" />
            <span>HACKATHON 2027</span>
          </div>

          <div className="admin-login-showcase-copy">
            <span className="admin-login-eyebrow">BEHIND THE INNOVATION</span>
            <h1>THE PEOPLE<br />WHO MAKE IT<br /><em>HAPPEN.</em></h1>
            <p>
              One secure space to coordinate, manage, and move SYNAPSE forward.
            </p>
          </div>

          <div className="admin-login-showcase-footer">
            <span className="admin-login-showcase-line" />
            <span>IDEAS CONNECT. FUTURE UNFOLDS.</span>
          </div>
          <div className="admin-login-orbit admin-login-orbit-one" />
          <div className="admin-login-orbit admin-login-orbit-two" />
        </section>

        <section className="admin-login-panel">
          <div className="admin-login-panel-heading">
            <div className="admin-login-panel-icon">
              <LockKeyhole size={21} />
            </div>
            <span className="admin-login-panel-kicker">SECURE ACCESS PORTAL</span>
            <h2>Welcome back<span>.</span></h2>
            <p>Sign in with your authorized staff account to continue.</p>
          </div>

          <form className="admin-login-form-modern" onSubmit={handleLogin}>
            <div className="admin-login-field">
              <label htmlFor="admin-email">EMAIL ADDRESS</label>
              <input
                id="admin-email"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
                autoCapitalize="none"
                spellCheck="false"
              />
            </div>

            <div className="admin-login-field">
              <label htmlFor="admin-password">PASSWORD</label>
              <div className="admin-login-password-wrap">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="admin-login-password-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  <span>{showPassword ? "HIDE" : "SHOW"}</span>
                </button>
              </div>
            </div>

            {error && (
              <div className="admin-login-error" role="alert" aria-live="polite">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="admin-login-submit"
              disabled={loading}
            >
              <span>{loading ? "VERIFYING ACCESS..." : "SIGN IN TO DASHBOARD"}</span>
              {!loading && <ArrowLeft className="admin-login-submit-arrow" size={18} />}
            </button>
          </form>

          <div className="admin-login-panel-foot">
            <ShieldCheck size={16} />
            <span>ENCRYPTED AUTHENTICATION · AUTHORIZED STAFF ONLY</span>
          </div>
        </section>
      </div>

      <p className="admin-login-copyright">© 2027 SYNAPSE HACKATHON · STAFF PORTAL</p>
    </main>
  );
}

export default AdminLogin;
