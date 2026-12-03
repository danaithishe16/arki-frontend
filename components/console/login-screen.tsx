"use client"

/**
 * Sign-in page. Sends POST /public/auth/login {login, password, remember_device}; the backend answers with
 * httpOnly cookies + the user. Error codes come from backend docs/api.md ("Errors").
 */

import { useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, Lock, ShieldCheck, UserRound } from "lucide-react"

import { BrandMark } from "@/components/console/brand-mark"
import { ApiError } from "@/lib/api"
import { useAuth } from "@/lib/auth"

/** Only same-site paths are allowed after login (no "//evil.com" or "https://..."). */
function safeNext(): string {
  if (typeof window === "undefined") return "/dashboard"
  const next = new URLSearchParams(window.location.search).get("next") ?? ""
  return next.startsWith("/") && !next.startsWith("//") && next !== "/login" ? next : "/dashboard"
}

function messageFor(error: unknown): string {
  if (!(error instanceof ApiError)) return "Something went wrong. Please try again."
  switch (error.code) {
    case "INVALID_CREDENTIALS":
      return "The email/phone or password is not correct."
    case "ACCOUNT_LOCKED": {
      const until = typeof error.details.locked_until === "string" ? new Date(error.details.locked_until) : null
      return until
        ? `Too many failed attempts. Try again after ${until.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`
        : "Too many failed attempts. Please wait a few minutes."
    }
    case "ACCOUNT_INACTIVE":
      return "This account is deactivated. Please contact your administrator."
    case "VALIDATION_ERROR":
      return "Enter your email or phone number and your password."
    case "NETWORK_ERROR":
      return error.message
    default:
      return error.message
  }
}

export function LoginScreen() {
  const { status, login } = useAuth()
  const router = useRouter()
  const [loginName, setLoginName] = useState("")
  const [password, setPassword] = useState("")
  const [remember, setRemember] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Already signed in (valid cookie): skip the form.
  useEffect(() => {
    if (status === "authenticated" && !submitting) router.replace(safeNext())
  }, [status, submitting, router])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!loginName.trim() || !password) {
      setError("Enter your email or phone number and your password.")
      return
    }
    setSubmitting(true)
    try {
      await login(loginName.trim(), password, remember)
      router.replace(safeNext())
    } catch (err) {
      setError(messageFor(err))
      setSubmitting(false)
    }
  }

  return (
    <div className="ax ax-login">
      <section className="ax-login-art" aria-hidden="true">
        <div className="ax-login-brand">
          <BrandMark sub="Environmental Services" />
        </div>
        <div className="ax-login-copy">
          <span className="ax-login-kicker">Operations console</span>
          <h2 className="ax-login-title">
            Safe water, <em>managed with care.</em>
          </h2>
          <p className="ax-login-text">
            Customers, service requests, laboratory results and invoices for every tank, well and pipeline Arki
            looks after, in one calm place.
          </p>
          <div className="ax-login-stats">
            <div>
              <strong>4</strong>
              <span>Core services</span>
            </div>
            <div>
              <strong>24/7</strong>
              <span>Secure access</span>
            </div>
            <div>
              <strong>ES 261</strong>
              <span>Quality standard</span>
            </div>
          </div>
        </div>
      </section>

      <section className="ax-login-side">
        <div className="ax-login-top">
          <span className="ax-login-mobile-brand">
            <BrandMark showText={false} />
            <span className="ax-brand-name">ARKI</span>
          </span>
          <Link href="/" className="ax-back">
            <ArrowLeft /> Back to website
          </Link>
        </div>

        <form className="ax-login-form" onSubmit={onSubmit} noValidate>
          <span className="ax-eyebrow">Welcome back</span>
          <h1>Sign in to Arki</h1>
          <p>Use the email or phone number your administrator registered.</p>

          {error && (
            <div className="ax-notice error" role="alert">
              <AlertCircle />
              <span>{error}</span>
            </div>
          )}

          <div className="ax-field">
            <label className="ax-label" htmlFor="login">
              Email or phone
            </label>
            <div className="ax-input-wrap">
              <UserRound aria-hidden="true" />
              <input
                id="login"
                className="ax-input"
                type="text"
                inputMode="email"
                autoComplete="username"
                placeholder="name@company.com or 0911 22 33 44"
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                aria-invalid={!!error}
                autoFocus
              />
            </div>
          </div>

          <div className="ax-field">
            <label className="ax-label" htmlFor="password">
              Password
            </label>
            <div className="ax-input-wrap">
              <Lock aria-hidden="true" />
              <input
                id="password"
                className="ax-input"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={!!error}
              />
              <button
                type="button"
                className="ax-eye"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </div>

          <div className="ax-login-row">
            <label className="ax-check">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Keep me signed in for 30 days
            </label>
          </div>

          <button className="ax-btn block" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="ax-spin" /> Signing in
              </>
            ) : (
              <>
                Sign in <ArrowRight />
              </>
            )}
          </button>

          <p className="ax-login-help" style={{ marginTop: 16 }}>
            Forgot your password? Ask your administrator to reset it.
          </p>

          <div className="ax-login-foot">
            <ShieldCheck aria-hidden="true" />
            Protected sign-in. After 5 wrong passwords the account is locked for 15 minutes.
          </div>
        </form>
      </section>
    </div>
  )
}
