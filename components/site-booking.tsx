"use client";

/**
 * "Book this service" on a service page of the public website.
 *
 * The questions come from the service's current booking form in GET /public/services (`form`), built by staff in
 * the console (Services → Booking form). Sends POST /public/service-requests; the request then appears in the
 * console under Service requests, and an unknown phone number becomes a new "lead" customer.
 * The hidden "website" input is a honeypot: people never fill it, simple bots do (the server then saves nothing).
 */

import { useState, type FormEvent } from "react";

import { API_BASE } from "@/lib/api";

type Text = { en: string; am?: string | null };
export type BookingField = {
  key: string;
  type:
    | "text"
    | "textarea"
    | "number"
    | "select"
    | "multiselect"
    | "checkbox"
    | "date"
    | "phone"
    | "email";
  label: Text;
  help?: Text | null;
  required?: boolean;
  min?: number | null;
  max?: number | null;
  options?: { value: string; label: Text }[] | null;
};
export type BookingForm = { fields: BookingField[] };

type Values = Record<string, string | boolean | string[]>;

/** Today in Addis Ababa, YYYY-MM-DD (the earliest date a visitor can pick). */
const today = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" });

function isEmpty(v: Values[string] | undefined) {
  return (
    v === undefined ||
    v === "" ||
    v === false ||
    (Array.isArray(v) && !v.length)
  );
}

/** What the backend expects: numbers as numbers, phones without spaces, empty answers left out. */
function toAnswers(fields: BookingField[], values: Values) {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const v = values[f.key];
    if (isEmpty(v)) continue;
    if (f.type === "number") out[f.key] = Number(v);
    else if (f.type === "phone" && typeof v === "string")
      out[f.key] = v.replace(/[\s\-().]/g, ""); // the backend wants digits only
    else if (typeof v === "string") out[f.key] = v.trim();
    else out[f.key] = v;
  }
  return out;
}

export default function SiteBooking({
  serviceCode,
  serviceName,
  form,
}: {
  serviceCode: string;
  serviceName: string;
  form: BookingForm | null;
}) {
  const fields = form?.fields ?? [];
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [hp, setHp] = useState("");
  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState<{ text: string; ok: boolean } | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const set = (key: string, v: Values[string]) => {
    setValues((x) => ({ ...x, [key]: v }));
    setErrors(({ [key]: _, ...rest }) => rest);
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!name.trim()) local.name = "Please write your name.";
    if (phone.replace(/\D/g, "").length < 9)
      local.phone = "Please write a phone number we can call.";
    for (const f of fields)
      if (f.required && isEmpty(values[f.key]))
        local[f.key] = "This answer is needed.";
    setErrors(local);
    setNote(null);
    if (Object.keys(local).length) {
      setNote({ text: "Please check the fields marked in red.", ok: false });
      return;
    }
    setSending(true);
    try {
      const res = await fetch(API_BASE + "/public/service-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          service_code: serviceCode,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || null,
          answers: toAnswers(fields, values),
          language: "en",
          website: hp,
        }),
      });
      if (res.status === 429) {
        setNote({
          text: "You have sent several bookings already. Please wait a few minutes or call us.",
          ok: false,
        });
        return;
      }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const list: { field?: string; message?: string }[] =
          body?.details?.errors ?? [];
        const byField: Record<string, string> = {};
        for (const item of list) {
          const key = (item.field ?? "")
            .replace(/^body\./, "")
            .replace(/^answers\./, "");
          if (key)
            byField[key] ??= (item.message ?? "").replace(/^Value error, /, "");
        }
        setErrors(byField);
        setNote({
          text: Object.keys(byField).length
            ? "Please check the fields marked in red."
            : body?.message || "Could not send right now — please call us.",
          ok: false,
        });
        return;
      }
      setDone(body.number ?? "");
    } catch {
      setNote({
        text: "Could not send right now — please call us or use the contact form.",
        ok: false,
      });
    } finally {
      setSending(false);
    }
  }

  if (done !== null) {
    return (
      <div className="arki-book arki-book-done" role="status">
        <span className="arki-book-done-icon" aria-hidden="true">
          ✓
        </span>
        <h2>Thank you — we got your booking</h2>
        <p>
          {done && (
            <>
              Your request number is <b>{done}</b>.{" "}
            </>
          )}
          Our team will call you on <b>{phone}</b> to confirm the day.
        </p>
      </div>
    );
  }

  const err = (key: string) =>
    errors[key] ? (
      <span className="arki-book-error" id={`bk-${key}-error`} role="alert">
        {errors[key]}
      </span>
    ) : null;
  const aria = (key: string) => ({
    "aria-invalid": !!errors[key],
    "aria-describedby": errors[key] ? `bk-${key}-error` : undefined,
  });

  return (
    <form className="arki-book" onSubmit={submit} noValidate>
      <span className="arki-book-eyebrow">Book online</span>
      <h2>Book {serviceName}</h2>
      <p className="arki-book-lead">
        Tell us what you need. We will call you to confirm the price and the
        day.
      </p>

      <div className="arki-book-grid">
        <label className="arki-book-field arki-span2">
          <span>
            Your name <i>*</i>
          </span>
          <input
            className="arki-input"
            value={name}
            maxLength={200}
            autoComplete="name"
            onChange={(e) => {
              setName(e.target.value);
              setErrors(({ name: _, ...r }) => r);
            }}
            {...aria("name")}
          />
          {err("name")}
        </label>
        <label className="arki-book-field">
          <span>
            Phone <i>*</i>
          </span>
          <input
            className="arki-input"
            type="tel"
            inputMode="tel"
            placeholder="0911 22 33 44"
            value={phone}
            maxLength={25}
            autoComplete="tel"
            onChange={(e) => {
              setPhone(e.target.value);
              setErrors(({ phone: _, ...r }) => r);
            }}
            {...aria("phone")}
          />
          {err("phone")}
        </label>
        <label className="arki-book-field">
          <span>Email</span>
          <input
            className="arki-input"
            type="email"
            inputMode="email"
            value={email}
            maxLength={254}
            autoComplete="email"
            onChange={(e) => {
              setEmail(e.target.value);
              setErrors(({ email: _, ...r }) => r);
            }}
            {...aria("email")}
          />
          {err("email")}
        </label>

        {fields.map((f) => {
          const v = values[f.key];
          const label = (
            <span>
              {f.label.en}
              {f.required && <i> *</i>}
            </span>
          );
          const help = f.help?.en ? (
            <small className="arki-book-help">{f.help.en}</small>
          ) : null;
          const wide =
            f.type === "textarea" ||
            f.type === "multiselect" ||
            f.type === "checkbox";

          if (f.type === "checkbox")
            return (
              <div key={f.key} className="arki-book-field arki-span2">
                <label className="arki-book-tick">
                  <input
                    type="checkbox"
                    checked={!!v}
                    onChange={(e) => set(f.key, e.target.checked)}
                    {...aria(f.key)}
                  />
                  {label}
                </label>
                {err(f.key) ?? help}
              </div>
            );
          if (f.type === "multiselect") {
            const list = Array.isArray(v) ? v : [];
            return (
              <fieldset
                key={f.key}
                className="arki-book-field arki-span2"
                {...aria(f.key)}
              >
                <legend>{label}</legend>
                <div className="arki-book-chips">
                  {(f.options ?? []).map((o) => {
                    const on = list.includes(o.value);
                    return (
                      <label
                        key={o.value}
                        className={"arki-book-chip" + (on ? " on" : "")}
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() =>
                            set(
                              f.key,
                              on
                                ? list.filter((x) => x !== o.value)
                                : [...list, o.value],
                            )
                          }
                        />
                        {o.label.en}
                      </label>
                    );
                  })}
                </div>
                {err(f.key) ?? help}
              </fieldset>
            );
          }
          return (
            <label
              key={f.key}
              className={"arki-book-field" + (wide ? " arki-span2" : "")}
            >
              {label}
              {f.type === "textarea" ? (
                <textarea
                  className="arki-textarea"
                  rows={3}
                  maxLength={f.max ?? undefined}
                  value={String(v ?? "")}
                  onChange={(e) => set(f.key, e.target.value)}
                  {...aria(f.key)}
                />
              ) : f.type === "select" ? (
                <select
                  className="arki-input"
                  value={String(v ?? "")}
                  onChange={(e) => set(f.key, e.target.value)}
                  {...aria(f.key)}
                >
                  <option value="">Choose…</option>
                  {(f.options ?? []).map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label.en}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  className="arki-input"
                  type={f.type === "phone" ? "tel" : f.type}
                  inputMode={f.type === "number" ? "decimal" : undefined}
                  min={
                    f.type === "number"
                      ? (f.min ?? undefined)
                      : f.type === "date"
                        ? today()
                        : undefined
                  }
                  max={f.type === "number" ? (f.max ?? undefined) : undefined}
                  maxLength={
                    f.type === "text" ? (f.max ?? undefined) : undefined
                  }
                  value={String(v ?? "")}
                  onChange={(e) => set(f.key, e.target.value)}
                  {...aria(f.key)}
                />
              )}
              {err(f.key) ?? help}
            </label>
          );
        })}

        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="arki-hp"
          value={hp}
          onChange={(e) => setHp(e.target.value)}
        />
        <button type="submit" className="arki-send-btn" disabled={sending}>
          {sending ? "Sending…" : "Send booking request"}
        </button>
        {note && (
          <p
            className="arki-form-note"
            style={{ color: note.ok ? "#3E9A32" : "#C0392B" }}
            role="alert"
          >
            {note.text}
          </p>
        )}
      </div>
    </form>
  );
}
