"use client"

/**
 * Create or edit a role's name, description and landing page.
 * POST /roles (arki.identity.role.create) or PUT /roles/{id} (arki.identity.role.update).
 * Permissions are chosen on the role page afterwards. Errors: ROLE_EXISTS (409) → under the name;
 * SYSTEM_ROLE (409) when renaming a system role (the name field is locked for those anyway).
 */

import { useEffect, useState, type FormEvent } from "react"
import { AlertCircle, Loader2 } from "lucide-react"

import { Drawer, Field } from "@/components/console/ui"
import { api, ApiError, fieldErrors, type Role } from "@/lib/api"

export function RoleForm({
  open,
  role,
  onClose,
  onSaved,
}: {
  open: boolean
  role: Role | null
  onClose: () => void
  onSaved: (role: Role) => void
}) {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [redirectUrl, setRedirectUrl] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(role?.name ?? "")
    setDescription(role?.description ?? "")
    setRedirectUrl(role?.redirect_url ?? "")
    setErrors({})
    setFormError(null)
  }, [open, role])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const local: Record<string, string> = {}
    if (name.trim().length < 2) local.name = "At least 2 characters."
    if (redirectUrl.trim() && !redirectUrl.trim().startsWith("/"))
      local.redirect_url = "A page of this site, starting with /."
    setErrors(local)
    setFormError(null)
    if (Object.keys(local).length) return
    setSaving(true)
    const body: Record<string, string | null> = {
      name: name.trim(),
      description: description.trim() || null,
      redirect_url: redirectUrl.trim() || null,
    }
    if (role?.is_system) delete body.name
    try {
      const saved = role
        ? await api<Role>(`/roles/${role.id}`, { method: "PUT", body })
        : await api<Role>("/roles", { method: "POST", body })
      onSaved(saved)
    } catch (err) {
      if (err instanceof ApiError && err.code === "ROLE_EXISTS") {
        setErrors({ name: "Another role already has this name." })
      } else {
        const fields = fieldErrors(err)
        setErrors(fields)
        setFormError(
          Object.keys(fields).length
            ? "Please correct the fields marked in red."
            : err instanceof ApiError
              ? err.message
              : "Something went wrong.",
        )
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={role ? "Edit role" : "New role"}
      sub={role ? role.name : "Choose its permissions on the next page"}
      footer={
        <>
          <button type="button" className="ax-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="role-form" className="ax-btn" disabled={saving}>
            {saving && <Loader2 className="ax-spin" />} {role ? "Save" : "Create role"}
          </button>
        </>
      }
    >
      <form id="role-form" onSubmit={onSubmit} noValidate>
        {formError && (
          <div className="ax-notice error" role="alert" style={{ marginBottom: 18 }}>
            <AlertCircle />
            <span>{formError}</span>
          </div>
        )}
        <Field
          label="Name"
          htmlFor="rf-name"
          error={errors.name}
          help={role?.is_system ? "System roles keep their name." : "For example Field technician, Lab analyst"}
          required
        >
          <input
            id="rf-name"
            className="ax-input plain"
            value={name}
            maxLength={100}
            disabled={role?.is_system}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!errors.name}
          />
        </Field>
        <Field
          label="Description"
          htmlFor="rf-description"
          error={errors.description}
          help="Who gets this role and why"
        >
          <textarea
            id="rf-description"
            className="ax-input plain"
            rows={3}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <Field
          label="Landing page after sign-in"
          htmlFor="rf-redirect"
          error={errors.redirect_url}
          help="Optional, e.g. /dashboard. Empty = the dashboard."
        >
          <input
            id="rf-redirect"
            className="ax-input plain mono"
            value={redirectUrl}
            maxLength={255}
            onChange={(e) => setRedirectUrl(e.target.value)}
            aria-invalid={!!errors.redirect_url}
          />
        </Field>
      </form>
    </Drawer>
  )
}
