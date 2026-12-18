import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, User, Mail, Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await register(formData);
      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full bg-transparent p-3 text-(--app-text) outline-none placeholder:text-(--app-muted)";

  return (
    <div className="flex min-h-screen items-center justify-center bg-(--app-bg) px-4 py-8 text-(--app-text) transition-colors duration-300">
      <div className="w-full max-w-md rounded-2xl border border-(--app-border) bg-(--app-surface) p-8 shadow-2xl">
        {/* Logo and Heading */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-600">
            <ShieldCheck size={32} className="text-white" />
          </div>

          <h1 className="text-3xl font-bold">Create Account</h1>

          <p className="mt-2 text-(--app-muted)">
            Get started with VeriLedger AI.
          </p>
        </div>

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-(--app-muted)">
              Full Name
            </label>

            <div className="flex items-center rounded-lg border border-(--app-border) bg-(--app-bg) px-3">
              <User size={18} className="text-(--app-muted)" />

              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-(--app-muted)">
              Email Address
            </label>

            <div className="flex items-center rounded-lg border border-(--app-border) bg-(--app-bg) px-3">
              <Mail size={18} className="text-(--app-muted)" />

              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email"
                required
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-(--app-muted)">
              Password
            </label>

            <div className="flex items-center rounded-lg border border-(--app-border) bg-(--app-bg) px-3">
              <Lock size={18} className="text-(--app-muted)" />

              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Minimum 8 characters"
                minLength={8}
                required
                className={inputClass}
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-500">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        {/* Login Link */}
        <p className="mt-6 text-center text-sm text-(--app-muted)">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-blue-500 hover:text-blue-400"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
