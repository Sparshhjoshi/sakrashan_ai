import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Register = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await register(name.trim(), email.trim(), password);

      
      if (result?.token) {
        navigate("/", { replace: true });
      } else {
        navigate("/login", {
          replace: true,
          state: {
            message: "Account created successfully. Please log in.",
          },
        });
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Registration failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
      <form
        onSubmit={handleSubmit}
        className="bg-slate-900 p-8 rounded-xl text-white w-full max-w-md shadow-xl"
      >
        <h1 className="text-2xl font-bold mb-2">Create Officer Account</h1>
        <p className="text-slate-400 text-sm mb-6">
          Register to access the Police AI Command Center.
        </p>

        {error && (
          <div className="bg-red-900/50 border border-red-500 text-red-300 text-sm p-3 rounded mb-4">
            {error}
          </div>
        )}

        <label className="block text-sm text-slate-300 mb-2">
          Full Name
        </label>
        <input
          type="text"
          placeholder="Enter your full name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          minLength={2}
          className="w-full p-3 mb-4 bg-slate-800 rounded outline-none focus:ring-2 focus:ring-blue-600"
        />

        <label className="block text-sm text-slate-300 mb-2">
          Email
        </label>
        <input
          type="email"
          placeholder="officer@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full p-3 mb-4 bg-slate-800 rounded outline-none focus:ring-2 focus:ring-blue-600"
        />

        <label className="block text-sm text-slate-300 mb-2">
          Password
        </label>
        <input
          type="password"
          placeholder="Minimum 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          className="w-full p-3 mb-4 bg-slate-800 rounded outline-none focus:ring-2 focus:ring-blue-600"
        />

        <label className="block text-sm text-slate-300 mb-2">
          Confirm Password
        </label>
        <input
          type="password"
          placeholder="Re-enter your password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          minLength={8}
          className="w-full p-3 mb-5 bg-slate-800 rounded outline-none focus:ring-2 focus:ring-blue-600"
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-blue-600 hover:bg-blue-700 p-3 rounded disabled:opacity-50"
        >
          {submitting ? "Creating account..." : "Create Account"}
        </button>

        <p className="text-center text-sm text-slate-400 mt-5">
          Already have an account?{" "}
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="text-blue-400 hover:text-blue-300 font-medium"
          >
            Login
          </button>
        </p>
      </form>
    </div>
  );
};

export default Register;
