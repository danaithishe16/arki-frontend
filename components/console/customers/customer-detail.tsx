"use client"

/**
 * /customers/view?id=<uuid> — one customer with contacts, sites and the assets at each site.
 *
 * The static export cannot pre-build a page per customer (/customers/<id>), so the id is a query value.
 * Calls: GET /customers/{id}, GET /customers/{id}/contacts, GET /customers/{id}/sites, GET /sites/{id}/assets,
 * and the matching POST/PUT/DELETE for the forms. Editing needs arki.customers.customer.update; assets need
 * arki.customers.asset.update. The breadcrumb's last crumb shows the customer's name (useCrumb).
 */

import { useState, type FormEvent, type ReactNode } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Star,
  Trash2,
  UserRound,
  ClipboardPlus,
} from "lucide-react"

import { useCrumb } from "@/components/console/breadcrumbs"
import { CustomerForm } from "@/components/console/customers/customer-form"
import { Drawer, Empty, Field, PageHeader, Panel, SkelRows, StatusBadge } from "@/components/console/ui"
import {
  api,
  ApiError,
  fieldErrors,
  type Asset,
  type AssetType,
  type Contact,
  type Customer,
  type Site,
} from "@/lib/api"
import { useAuth } from "@/lib/auth"
import {
  ASSET_TYPE_LABEL,
  CHANNEL_LABEL,
  CUSTOMER_PERMS,
  CUSTOMER_TYPE_LABEL,
  SOURCE_LABEL,
  cleanBody,
  placeLine,
} from "@/lib/customers"
import { formatPhone, timeAgo } from "@/lib/format"
import { REQUEST_PERMS } from "@/lib/requests"
import { useApi } from "@/lib/use-api"

// --- a small form engine for the three drawers (contact, site, asset) -----------------------------------

type FieldSpec = {
  key: string
  label: string
  type?: "text" | "tel" | "email" | "number" | "date" | "select" | "checkbox"
  options?: Record<string, string>
  required?: boolean
  wide?: boolean
  help?: string
}

function useSubForm(initial: Record<string, string | boolean>) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function reset(next = initial) {
    setValues(next)
    setErrors({})
    setFormError(null)
  }

  /** Check required fields, send, and map backend errors to fields. Returns true when saved. */
  async function submit(fields: FieldSpec[], send: (body: Record<string, unknown>) => Promise<unknown>) {
    const missing: Record<string, string> = {}
    for (const f of fields) {
      if (f.required && !String(values[f.key] ?? "").trim()) missing[f.key] = `Enter the ${f.label.toLowerCase()}.`
    }
    setErrors(missing)
    setFormError(null)
    if (Object.keys(missing).length) return false
    setSaving(true)
    try {
      await send(cleanBody(values))
      return true
    } catch (err) {
      const byField = fieldErrors(err)
      setErrors(byField)
      setFormError(
        byField._form ??
          (Object.keys(byField).length
            ? "Please correct the fields marked in red."
            : err instanceof ApiError
              ? err.message
              : "Something went wrong."),
      )
      return false
    } finally {
      setSaving(false)
    }
  }

  return { values, setValues, errors, formError, saving, reset, submit }
}

function SubFormFields({ id, fields, form }: { id: string; fields: FieldSpec[]; form: ReturnType<typeof useSubForm> }) {
  const { values, setValues, errors } = form
  return (
    <div className="ax-form-grid">
      {fields.map((f) => {
        const htmlId = `${id}-${f.key}`
        const common = {
          id: htmlId,
          "aria-invalid": !!errors[f.key],
          "aria-describedby": errors[f.key] ? `${htmlId}-error` : undefined,
        }
        if (f.type === "checkbox") {
          return (
            <label key={f.key} className="ax-check wide">
              <input
                type="checkbox"
                checked={!!values[f.key]}
                onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.checked }))}
              />
              {f.label}
            </label>
          )
        }
        const value = String(values[f.key] ?? "")
        const onChange = (e: { target: { value: string } }) => setValues((v) => ({ ...v, [f.key]: e.target.value }))
        return (
          <Field
            key={f.key}
            label={f.label}
            htmlFor={htmlId}
            error={errors[f.key]}
            help={f.help}
            required={f.required}
            wide={f.wide}
          >
            {f.type === "select" ? (
              <select className="ax-input plain" value={value} onChange={onChange} {...common}>
                {Object.entries(f.options ?? {}).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                className="ax-input plain"
                type={f.type ?? "text"}
                step={f.type === "number" ? "any" : undefined}
                value={value}
                onChange={onChange}
                {...common}
              />
            )}
          </Field>
        )
      })}
    </div>
  )
}

function FormDrawer({
  open,
  title,
  sub,
  form,
  fields,
  id,
  saveLabel,
  onClose,
  onSubmit,
}: {
  open: boolean
  title: string
  sub?: string
  form: ReturnType<typeof useSubForm>
  fields: FieldSpec[]
  id: string
  saveLabel: string
  onClose: () => void
  onSubmit: () => void
}) {
  return (
    <Drawer
      open={open}
      title={title}
      sub={sub}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ax-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={id} className="ax-btn" disabled={form.saving}>
            {form.saving && <Loader2 className="ax-spin" />} {saveLabel}
          </button>
        </>
      }
    >
      <form
        id={id}
        noValidate
        onSubmit={(e: FormEvent) => {
          e.preventDefault()
          onSubmit()
        }}
      >
        {form.formError && (
          <div className="ax-notice error" role="alert" style={{ marginBottom: 18 }}>
            <span>{form.formError}</span>
          </div>
        )}
        <SubFormFields id={id} fields={fields} form={form} />
      </form>
    </Drawer>
  )
}

const CONTACT_FIELDS: FieldSpec[] = [
  { key: "name", label: "Name", required: true, wide: true },
  { key: "role", label: "Role", help: "For example Facility manager" },
  { key: "phone", label: "Phone", type: "tel", help: "Phone or email is needed" },
  { key: "email", label: "Email", type: "email" },
  { key: "is_primary", label: "Primary contact (the one Arki calls first)", type: "checkbox" },
]
const CONTACT_EMPTY = { name: "", role: "", phone: "", email: "", is_primary: false }

const SITE_FIELDS: FieldSpec[] = [
  { key: "name", label: "Site name", required: true, wide: true, help: "For example Head office, Bole branch" },
  { key: "region", label: "Region" },
  { key: "city", label: "City" },
  { key: "subcity", label: "Sub-city" },
  { key: "woreda", label: "Woreda" },
  { key: "kebele", label: "Kebele" },
  { key: "landmark", label: "Landmark", help: "Helps the field team find it" },
  { key: "address_line", label: "Street, building", wide: true },
  { key: "latitude", label: "Latitude", type: "number", help: "Optional, e.g. 9.0108" },
  { key: "longitude", label: "Longitude", type: "number", help: "Send both or neither" },
]
const SITE_EMPTY = {
  name: "",
  region: "Addis Ababa",
  city: "Addis Ababa",
  subcity: "",
  woreda: "",
  kebele: "",
  landmark: "",
  address_line: "",
  latitude: "",
  longitude: "",
}

const ASSET_FIELDS: FieldSpec[] = [
  { key: "asset_type", label: "Type", type: "select", options: ASSET_TYPE_LABEL, required: true },
  { key: "name", label: "Name", required: true, help: "For example Roof tank 1" },
  { key: "capacity_m3", label: "Capacity (m³)", type: "number" },
  { key: "material", label: "Material", help: "Plastic, concrete, steel…" },
  { key: "installed_on", label: "Installed on", type: "date" },
]
const ASSET_EMPTY = { asset_type: "overhead_tank", name: "", capacity_m3: "", material: "", installed_on: "" }

// --- page ------------------------------------------------------------------------------------------------

function Info({ icon, label, children }: { icon?: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="ax-info">
      <dt>
        {icon}
        {label}
      </dt>
      <dd>{children || <span className="ax-faint">—</span>}</dd>
    </div>
  )
}

export function CustomerDetail() {
  const params = useSearchParams()
  const router = useRouter()
  const id = params.get("id")
  const justCreated = params.get("created") === "1"
  const { can } = useAuth()
  const canEdit = can(CUSTOMER_PERMS.update)

  const customer = useApi<Customer>(id ? `/customers/${id}` : null)
  const contacts = useApi<Contact[]>(id ? `/customers/${id}/contacts` : null)
  const sites = useApi<Site[]>(id ? `/customers/${id}/sites` : null)
  useCrumb(customer.data?.name)

  const [editing, setEditing] = useState(false)
  const [contactDrawer, setContactDrawer] = useState<Contact | "new" | null>(null)
  const [siteDrawer, setSiteDrawer] = useState(false)
  const [assetSite, setAssetSite] = useState<Site | null>(null)
  const [openSite, setOpenSite] = useState<string | null>(null)
  const [assetsVersion, setAssetsVersion] = useState(0)
  const [actionError, setActionError] = useState<string | null>(null)

  const contactForm = useSubForm(CONTACT_EMPTY)
  const siteForm = useSubForm(SITE_EMPTY)
  const assetForm = useSubForm(ASSET_EMPTY)

  if (!id) {
    return <Empty title="No customer selected" text={<Link href="/customers">Back to the customer list</Link>} />
  }
  if (customer.loading && !customer.data) {
    return (
      <section className="ax-card">
        <SkelRows rows={6} h={24} />
      </section>
    )
  }
  if (customer.error || !customer.data) {
    const notFound = customer.error?.status === 404 || customer.error?.status === 422
    return (
      <section className="ax-card">
        <Empty
          title={notFound ? "Customer not found" : "Could not load this customer"}
          text={notFound ? "It may have been merged into another customer." : customer.error?.message}
          action={
            <Link className="ax-btn ghost" href="/customers">
              <ArrowLeft /> All customers
            </Link>
          }
        />
      </section>
    )
  }

  const c = customer.data

  function openContact(contact: Contact | "new") {
    contactForm.reset(
      contact === "new"
        ? { ...CONTACT_EMPTY, is_primary: !(contacts.data ?? []).length }
        : {
            name: contact.name,
            role: contact.role ?? "",
            phone: contact.phone ?? "",
            email: contact.email ?? "",
            is_primary: contact.is_primary,
          },
    )
    setContactDrawer(contact)
  }

  async function saveContact() {
    const editingContact = contactDrawer !== "new" && contactDrawer
    const ok = await contactForm.submit(CONTACT_FIELDS, async (body) => {
      if (!editingContact && !body.phone && !body.email) {
        throw new ApiError(422, "VALIDATION_ERROR", "Enter a phone number or an email.", {
          errors: [{ field: "phone", message: "Enter a phone number or an email." }],
        })
      }
      return editingContact
        ? api(`/customers/${c.id}/contacts/${editingContact.id}`, { method: "PUT", body })
        : api(`/customers/${c.id}/contacts`, { method: "POST", body })
    })
    if (ok) {
      setContactDrawer(null)
      contacts.reload()
    }
  }

  async function contactAction(action: () => Promise<unknown>) {
    setActionError(null)
    try {
      await action()
      contacts.reload()
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Something went wrong.")
    }
  }

  async function saveSite() {
    const ok = await siteForm.submit(SITE_FIELDS, (body) =>
      api<Site>(`/customers/${c.id}/sites`, { method: "POST", body }),
    )
    if (ok) {
      setSiteDrawer(false)
      sites.reload()
    }
  }

  async function saveAsset() {
    if (!assetSite) return
    const site = assetSite
    const ok = await assetForm.submit(ASSET_FIELDS, (body) =>
      api<Asset>(`/sites/${site.id}/assets`, { method: "POST", body }),
    )
    if (ok) {
      setAssetSite(null)
      setOpenSite(site.id)
      setAssetsVersion((v) => v + 1)
    }
  }

  const contactList = contacts.data ?? []
  const siteList = sites.data ?? []

  return (
    <>
      <Link href="/customers" className="ax-back-link">
        <ArrowLeft /> All customers
      </Link>

      <PageHeader
        eyebrow={
          <>
            <span className="ax-mono">{c.code}</span> · {CUSTOMER_TYPE_LABEL[c.type]}
          </>
        }
        title={
          <span className="ax-title-row">
            {c.name} <StatusBadge status={c.status} />
          </span>
        }
        sub={`Added ${timeAgo(c.created_at)} · ${SOURCE_LABEL[c.source] ?? c.source} · updated ${timeAgo(c.updated_at)}`}
        actions={
          <>
            {can(REQUEST_PERMS.create) && (
              <Link className="ax-btn ghost" href={`/requests?new=1&customer=${c.id}`}>
                <ClipboardPlus /> New request
              </Link>
            )}
            {canEdit && (
              <button type="button" className="ax-btn ghost" onClick={() => setEditing(true)}>
                <Pencil /> Edit
              </button>
            )}
          </>
        }
      />

      {justCreated && (
        <div className="ax-notice success" role="status" style={{ marginBottom: 18 }}>
          <CheckCircle2 />
          <span>
            Customer created with code <b>{c.code}</b>. Add a contact person and the sites Arki will service.
          </span>
        </div>
      )}
      {actionError && (
        <div className="ax-notice error" role="alert" style={{ marginBottom: 18 }}>
          <span>{actionError}</span>
        </div>
      )}

      <div className="ax-grid detail">
        <div className="ax-stack">
          <Panel title="Overview">
            <dl className="ax-info-grid">
              <Info icon={<Phone />} label="Phone">
                <a href={`tel:${c.phone}`}>{formatPhone(c.phone)}</a>
              </Info>
              <Info icon={<Mail />} label="Email">
                {c.email && <a href={`mailto:${c.email}`}>{c.email}</a>}
              </Info>
              <Info label="TIN">{c.tin && <span className="ax-mono">{c.tin}</span>}</Info>
              <Info label="Preferred channel">
                {CHANNEL_LABEL[c.preferred_channel]} · {c.language === "am" ? "Amharic" : "English"}
              </Info>
              <Info icon={<MapPin />} label="Address">
                {[c.address_line, c.kebele && `Kebele ${c.kebele}`, c.woreda && `Woreda ${c.woreda}`, placeLine(c)]
                  .filter(Boolean)
                  .join(", ")}
              </Info>
              <Info label="Portal login">{c.user_id ? "Has a customer login" : "No login yet"}</Info>
            </dl>
            {c.notes && (
              <div className="ax-notes">
                <span className="ax-label">Notes</span>
                <p>{c.notes}</p>
              </div>
            )}
          </Panel>

          <Panel
            title="Sites"
            sub="Places where Arki works for this customer, with their tanks, wells and pipes"
            action={
              canEdit && (
                <button
                  type="button"
                  className="ax-btn ghost sm"
                  onClick={() => {
                    siteForm.reset({
                      ...SITE_EMPTY,
                      city: c.city ?? "",
                      region: c.region ?? "",
                      subcity: c.subcity ?? "",
                    })
                    setSiteDrawer(true)
                  }}
                >
                  <Plus /> Add site
                </button>
              )
            }
          >
            {sites.loading && !sites.data ? (
              <SkelRows rows={2} h={40} />
            ) : sites.error ? (
              <Empty title="Could not load sites" text={sites.error.message} />
            ) : siteList.length === 0 ? (
              <Empty title="No sites yet" text="Add the address where the service will happen." />
            ) : (
              <ul className="ax-sites">
                {siteList.map((s) => (
                  <SiteRow
                    key={s.id}
                    site={s}
                    open={openSite === s.id}
                    version={assetsVersion}
                    onToggle={() => setOpenSite(openSite === s.id ? null : s.id)}
                    onAddAsset={
                      can(CUSTOMER_PERMS.assetUpdate)
                        ? () => {
                            assetForm.reset(ASSET_EMPTY)
                            setAssetSite(s)
                          }
                        : undefined
                    }
                  />
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="ax-stack">
          <Panel
            title="Contacts"
            sub="People Arki talks to"
            action={
              canEdit && (
                <button type="button" className="ax-btn ghost sm" onClick={() => openContact("new")}>
                  <Plus /> Add
                </button>
              )
            }
          >
            {contacts.loading && !contacts.data ? (
              <SkelRows rows={2} h={36} />
            ) : contacts.error ? (
              <Empty title="Could not load contacts" text={contacts.error.message} />
            ) : contactList.length === 0 ? (
              <Empty title="No contacts yet" text="The customer's own phone is used until a contact is added." />
            ) : (
              <ul className="ax-contacts">
                {contactList.map((p) => (
                  <li key={p.id} className="ax-contact">
                    <span className={"ax-contact-icon" + (p.is_primary ? " primary" : "")}>
                      {p.is_primary ? <Star /> : <UserRound />}
                    </span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="ax-contact-name">
                        {p.name}
                        {p.is_primary && <span className="ax-badge plain blue">Primary</span>}
                      </div>
                      <div className="ax-cell-sub">
                        {[p.role, p.phone && formatPhone(p.phone), p.email].filter(Boolean).join(" · ")}
                      </div>
                    </div>
                    {canEdit && (
                      <div className="ax-row-actions">
                        {!p.is_primary && (
                          <button
                            type="button"
                            className="ax-icon-btn"
                            title="Make primary"
                            aria-label={`Make ${p.name} the primary contact`}
                            onClick={() =>
                              contactAction(() =>
                                api(`/customers/${c.id}/contacts/${p.id}`, {
                                  method: "PUT",
                                  body: { is_primary: true },
                                }),
                              )
                            }
                          >
                            <Star />
                          </button>
                        )}
                        <button
                          type="button"
                          className="ax-icon-btn"
                          title="Edit"
                          aria-label={`Edit ${p.name}`}
                          onClick={() => openContact(p)}
                        >
                          <Pencil />
                        </button>
                        <button
                          type="button"
                          className="ax-icon-btn danger"
                          title="Remove"
                          aria-label={`Remove ${p.name}`}
                          onClick={() => {
                            if (window.confirm(`Remove ${p.name} from the contacts?`)) {
                              void contactAction(() => api(`/customers/${c.id}/contacts/${p.id}`, { method: "DELETE" }))
                            }
                          }}
                        >
                          <Trash2 />
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <CustomerForm
        open={editing}
        customer={c}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false)
          customer.reload()
          if (justCreated) router.replace(`/customers/view?id=${c.id}`)
        }}
      />
      <FormDrawer
        open={contactDrawer !== null}
        id="contact-form"
        title={contactDrawer === "new" ? "Add contact" : "Edit contact"}
        sub={c.name}
        form={contactForm}
        fields={CONTACT_FIELDS}
        saveLabel={contactDrawer === "new" ? "Add contact" : "Save"}
        onClose={() => setContactDrawer(null)}
        onSubmit={saveContact}
      />
      <FormDrawer
        open={siteDrawer}
        id="site-form"
        title="Add site"
        sub={c.name}
        form={siteForm}
        fields={SITE_FIELDS}
        saveLabel="Add site"
        onClose={() => setSiteDrawer(false)}
        onSubmit={saveSite}
      />
      <FormDrawer
        open={assetSite !== null}
        id="asset-form"
        title="Add asset"
        sub={assetSite ? `${assetSite.name} · ${c.name}` : undefined}
        form={assetForm}
        fields={ASSET_FIELDS}
        saveLabel="Add asset"
        onClose={() => setAssetSite(null)}
        onSubmit={saveAsset}
      />
    </>
  )
}

/** One site; opening it loads its assets (GET /sites/{id}/assets) only then. */
function SiteRow({
  site,
  open,
  version,
  onToggle,
  onAddAsset,
}: {
  site: Site
  open: boolean
  version: number
  onToggle: () => void
  onAddAsset?: () => void
}) {
  const assets = useApi<Asset[]>(open ? `/sites/${site.id}/assets` : null, { v: version })
  const where = [site.landmark, placeLine(site)].filter(Boolean).join(" · ")
  return (
    <li className={"ax-site" + (open ? " open" : "") + (site.is_active ? "" : " off")}>
      <button type="button" className="ax-site-head" onClick={onToggle} aria-expanded={open}>
        <span className="ax-site-icon">
          <Building2 />
        </span>
        <span style={{ minWidth: 0, flex: 1, textAlign: "left" }}>
          <span className="ax-site-name">
            {site.name}
            {!site.is_active && <span className="ax-badge inactive">off</span>}
          </span>
          <span className="ax-cell-sub">{where || "No address yet"}</span>
        </span>
        {site.latitude && site.longitude && (
          <a
            className="ax-link"
            href={`https://www.google.com/maps?q=${site.latitude},${site.longitude}`}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            Map
          </a>
        )}
        <ChevronDown className="ax-site-chevron" aria-hidden="true" />
      </button>
      {open && (
        <div className="ax-site-body">
          {assets.loading && !assets.data ? (
            <SkelRows rows={2} h={18} />
          ) : assets.error ? (
            <p className="ax-cell-sub">{assets.error.message}</p>
          ) : (assets.data ?? []).length === 0 ? (
            <p className="ax-cell-sub">No assets recorded at this site.</p>
          ) : (
            <ul className="ax-assets">
              {assets.data!.map((a) => (
                <li key={a.id} className={a.is_active ? "" : "off"}>
                  <strong>{a.name}</strong>
                  <span>
                    {[
                      ASSET_TYPE_LABEL[a.asset_type],
                      a.capacity_m3 && `${Number(a.capacity_m3).toLocaleString("en-US")} m³`,
                      a.material,
                      a.installed_on && `since ${a.installed_on.slice(0, 4)}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {onAddAsset && (
            <button type="button" className="ax-btn ghost sm" onClick={onAddAsset}>
              <Plus /> Add asset
            </button>
          )}
        </div>
      )}
    </li>
  )
}
