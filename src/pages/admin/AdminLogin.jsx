import { useState } from "react";
import { supabase } from "../../lib/supabase";
import "./admin.css";

function AdminLogin({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      // Sign in through Supabase Auth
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

      // Check whether the logged-in user is an authorized coordinator
      const { data: authorized, error: authorizationError } =
        await supabase.rpc("is_authorized_coordinator");

      if (authorizationError) {
        await supabase.auth.signOut();
        throw new Error(
          "Unable to verify coordinator authorization."
        );
      }

      if (!authorized) {
        await supabase.auth.signOut();
        throw new Error(
          "You are not authorized to access the coordinator dashboard."
        );
      }

      // Login successful
      if (onLogin) {
        onLogin(data.user);
      }
    } catch (err) {
      setError(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">

        <div className="admin-login-logo">
          <img
            src="/images/logo.png"
            alt="Synapse"
          />
        </div>

        <div className="admin-login-header">
          <span> SYNAPSE HACKATHON 2026 </span>
          <h1>COORDINATOR LOGIN</h1>
          <p>
            Authorized coordinators only.
          </p>
        </div>

        <form onSubmit={handleLogin}>

          <div className="admin-form-group">
            <label htmlFor="admin-email">
              EMAIL ADDRESS
            </label>

            <input
              id="admin-email"
              type="email"
              placeholder="Enter coordinator email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="admin-form-group">
            <label htmlFor="admin-password">
              PASSWORD
            </label>

            <input
              id="admin-password"
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>

          {error && (
            <div className="admin-login-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="admin-login-button"
            disabled={loading}
          >
            {loading ? "VERIFYING..." : "LOGIN"}
            {!loading && <span>→</span>}
          </button>

        </form>

        <div className="admin-login-security">
          <span>●</span>
          AUTHORIZED ACCESS ONLY
        </div>

      </div>
    </div>
  );
}

export default AdminLogin;