"use client"

/**
 * Create or edit a user account in a side drawer.
 *
 * - Create: POST /users {first_name, last_name, email, phone, user_type, language, password, role_ids}. The
 *   password is temporary: the backend sets must_change_password, so the person must choose their own at first
 *   sign-in. After saving, the drawer shows the temporary password once, to hand over.
 * - Edit: PUT /users/{id} with only the changed fields (names, email, phone, language). Roles are changed on the
 *   user page, because that needs another permission (arki.identity.role-permission.assign).
 * - Errors: USER_EXISTS (409) → under email; PASSWORD_POLICY (422, details.rules) → under password;
 *   PRIVILEGE_ESCALATION (403) → "you cannot give a role with permissions you do not have"; 422 → per field.
 */

import { useEffect, useState, type FormEvent } from "react"
import { AlertCircle, Check, Copy, KeyRound, Loader2, RefreshCw } from "lucide-react"

import { Drawer, Field } from "@/components/console/ui"
import { api, ApiError, fieldErrors, type Role, type User } from "@/lib/api"
import { compactPhone, passwordProblem, temporaryPassword } from "@/lib/access"
import { formatPhone } from "@/lib/format"

type Values = {
  first_name: string
  last_name: string
  email: string
  phone: string
  user_type: User["user_type"]
  language: User["language"]
  password: string
  role_ids: string[]
}

const EMPTY: Values = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  user_type: "staff",
  language: "en",
  password: "",
  role_ids: [],
}

function fromUser(u: User): Values {
  return {
    first_name: u.first_name,
    last_name: u.last_name,
    email: u.email ?? "",
    phone: u.phone ?? "",
    user_type: u.user_type,
    language: u.language,
    password: "",
    role_ids: u.roles.map((r) => r.id),
  }
}

function localErrors(v: Values, creating: boolean): Record<string, string> {
  const e: Record<string, string> = {}
  if (!v.first_name.trim()) e.first_name = "Enter the first name."
  if (!v.last_name.trim()) e.last_name = "Enter the last name."
  if (!v.email.trim() && !v.phone.trim()) e.email = "Enter an email or a phone number (used to sign in)."
  if (v.phone.trim() && !/^\+?\d{9,15}$/.test(compactPhone(v.phone))) e.phone = "9 to 15 digits, e.g. 0911223344."
  if (creating) {
    const problem = passwordProblem(v.password)
    if (problem) e.password = problem
  }
  return e
}

export function UserForm({
  open,
  user,
  roles,
  onClose,
  onSaved,
}: {
  open: boolean
  /** null = create a new account */
  user: User | null
  /** Roles to choose from when creating (empty when the viewer cannot read roles). */
  roles: Role[]
  onClose: () => void
  onSaved: (user: User) => void
}) {
  const creating = !user
  const [values, setValues] = useState<Values>(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [created, setCreated] = useState<{ user: User; password: string } | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!open) return
    const defaultRoles = roles.filter((r) => r.is_default).map((r) => r.id)
    setValues(user ? fromUser(user) : { ...EMPTY, password: temporaryPassword(), role_ids: defaultRoles })
    setErrors({})
    setFormError(null)
    setCreated(null)
    setCopied(false)
    // roles is read only when the drawer opens; a later reload of the list must not wipe what was typed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user])

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((v) => ({ ...v, [key]: value }))
    setErrors((e) => {
      if (!e[key]) return e
      const next = { ...e }
      delete next[key]
      return next
    })
  }

  function toggleRole(id: string) {
    set("role_ids", values.role_ids.includes(id) ? values.role_ids.filter((r) => r !== id) : [...values.role_ids, id])
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const local = localErrors(values, creating)
    setErrors(local)
    setFormError(null)
    if (Object.keys(local).length) return
    setSaving(true)
    const body = {
      first_name: values.first_name.trim(),
      last_name: values.last_name.trim(),
      email: values.email.trim() || null,
      phone: values.phone.trim() ? compactPhone(values.phone) : null,
      language: values.language,
    }
    try {
      if (user) {
        const before = fromUser(user)
        const changed = Object.fromEntries(
          Object.entries(body).filter(([k, v]) => v !== ((before[k as keyof Values] as string) || null)),
        )
        if (!Object.keys(changed).length) {
          onClose()
          return
        }
        onSaved(await api<User>(`/users/${user.id}`, { method: "PUT", body: changed }))
      } else {
        const saved = await api<User>("/users", {
          method: "POST",
          body: { ...body, user_type: values.user_type, password: values.password, role_ids: values.role_ids },
        })
        setCreated({ user: saved, password: values.password })
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === "USER_EXISTS") {
        setErrors({ email: "Another account already uses this email or phone." })
        setFormError(err.message)
      } else if (err instanceof ApiError && err.code === "PASSWORD_POLICY") {
        const rules = Array.isArray(err.details.rules) ? (err.details.rules as string[]) : []
        setErrors({ password: rules.join(". ") || err.message })
        setFormError("The temporary password does not meet the password rules.")
      } else if (err instanceof ApiError && err.code === "PRIVILEGE_ESCALATION") {
        setFormError("You cannot give a role that has permissions you do not have yourself.")
      } else {
        const fields = fieldErrors(err)
        setErrors(fields)
        setFormError(
          fields._form ??
            (Object.keys(fields).length
              ? "Please correct the fields marked in red."
              : err instanceof ApiError
                ? err.message
                : "Something went wrong."),
        )
      }
    } finally {
      setSaving(false)
    }
  }

  async function copyPassword() {
    if (!created) return
    try {
      await navigator.clipboard.writeText(created.password)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const input = (
    key: "first_name" | "last_name" | "email" | "phone" | "password",
    extra: Record<string, unknown> = {},
  ) => ({
    id: "uf-" + key,
    className: "ax-input plain",
    value: values[key],
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
    "aria-invalid": !!errors[key],
    "aria-describedby": errors[key] ? `uf-${key}-error` : undefined,
    ...extra,
  })

  // --- after a successful create: show the temporary password once -------------------------------------
  if (created) {
    return (
      <Drawer
        open={open}
        onClose={() => onSaved(created.user)}
        title="Account created"
        sub={`${created.user.first_name} ${created.user.last_name}`}
        footer={
          <button type="button" className="ax-btn" onClick={() => onSaved(created.user)}>
            Open the account
          </button>
        }
      >
        <div className="ax-notice success" role="status" style={{ marginBottom: 20 }}>
          <Check />
          <span>
            {created.user.first_name} can now sign in with{" "}
            <b>{created.user.email ?? (created.user.phone && formatPhone(created.user.phone))}</b> and the temporary
            password below. They will be asked to choose their own password straight away.
          </span>
        </div>
        <div className="ax-secret">
          <span className="ax-label">Temporary password</span>
          <div className="ax-secret-row">
            <code>{created.password}</code>
            <button type="button" className="ax-btn ghost sm" onClick={copyPassword}>
              {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="ax-field-help">
            It is shown only now and is not stored in this browser. Give it to the person directly, not by email.
          </p>
        </div>
      </Drawer>
    )
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={creating ? "New user" : "Edit user"}
      sub={
        creating
          ? "Staff sign in to this console; customers will use the portal"
          : "Changes are recorded in the audit log"
      }
      footer={
        <>
          <button type="button" className="ax-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="user-form" className="ax-btn" disabled={saving}>
            {saving && <Loader2 className="ax-spin" />} {creating ? "Create account" : "Save changes"}
          </button>
        </>
      }
    >
      <form id="user-form" onSubmit={onSubmit} noValidate>
        {formError && (
          <div className="ax-notice error" role="alert" style={{ marginBottom: 18 }}>
            <AlertCircle />
            <span>{formError}</span>
          </div>
        )}

        <fieldset className="ax-fieldset">
          <legend>Person</legend>
          {creating && (
            <div className="ax-segment two" role="radiogroup" aria-label="Account type">
              {(["staff", "customer"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={values.user_type === t}
                  className={values.user_type === t ? "on" : ""}
                  onClick={() => set("user_type", t)}
                >
                  {t === "staff" ? "Staff" : "Customer"}
                </button>
              ))}
            </div>
          )}
          <div className="ax-form-grid">
            <Field label="First name" htmlFor="uf-first_name" error={errors.first_name} required>
              <input {...input("first_name", { maxLength: 100, autoComplete: "off" })} />
            </Field>
            <Field label="Last name" htmlFor="uf-last_name" error={errors.last_name} required>
              <input {...input("last_name", { maxLength: 100, autoComplete: "off" })} />
            </Field>
            <Field label="Email" htmlFor="uf-email" error={errors.email} help="Used to sign in">
              <input {...input("email", { type: "email", inputMode: "email", maxLength: 254, autoComplete: "off" })} />
            </Field>
            <Field label="Phone" htmlFor="uf-phone" error={errors.phone} help="Can also be used to sign in">
              <input {...input("phone", { type: "tel", inputMode: "tel", maxLength: 20 })} />
            </Field>
            <Field label="Language" htmlFor="uf-language" error={errors.language}>
              <select
                id="uf-language"
                className="ax-input plain"
                value={values.language}
                onChange={(e) => set("language", e.target.value as User["language"])}
              >
                <option value="en">English</option>
                <option value="am">Amharic</option>
              </select>
            </Field>
          </div>
        </fieldset>

        {creating && (
          <>
            <fieldset className="ax-fieldset">
              <legend>Temporary password</legend>
              <Field
                label="Password"
                htmlFor="uf-password"
                error={errors.password}
                help="At least 8 characters with a letter and a digit. They change it at first sign-in."
                required
                wide
              >
                <div className="ax-inline">
                  <div className="ax-input-wrap" style={{ flex: 1 }}>
                    <KeyRound aria-hidden="true" />
                    <input
                      {...input("password", { className: "ax-input plain icon mono", autoComplete: "new-password" })}
                    />
                  </div>
                  <button
                    type="button"
                    className="ax-btn ghost sm tall"
                    onClick={() => set("password", temporaryPassword())}
                    title="Make a new random password"
                  >
                    <RefreshCw /> New
                  </button>
                </div>
              </Field>
            </fieldset>

            {roles.length > 0 && (
              <fieldset className="ax-fieldset">
                <legend>Roles</legend>
                <div className="ax-choice-list">
                  {roles.map((r) => (
                    <label key={r.id} className={"ax-choice" + (values.role_ids.includes(r.id) ? " on" : "")}>
                      <input
                        type="checkbox"
                        checked={values.role_ids.includes(r.id)}
                        onChange={() => toggleRole(r.id)}
                      />
                      <span>
                        <strong>{r.name}</strong>
                        <small>
                          {r.description || `${r.permission_keys.length} permissions`}
                          {r.is_default && " · given to new accounts by default"}
                        </small>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </>
        )}
      </form>
    </Drawer>
  )
}
