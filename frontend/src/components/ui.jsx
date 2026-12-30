import { useContext } from "react";
import { FormErrorsContext } from "../lib/contexts";
import { initials } from "../lib/format";

export function PageHeader({ title, subtitle, children }) {
  return (
    <header className="row between">
      <div className="stack tight">
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      <div className="row">{children}</div>
    </header>
  );
}

export function Card({ title, children }) {
  return (
    <section className="card">
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}

export function Stat({ label, value, note }) {
  return (
    <div className="stat">
      <small>{label}</small>
      <b>{value}</b>
      {note && <small>{note}</small>}
    </div>
  );
}

export function Tag({ tone = "", children }) {
  return <span className={`tag ${tone}`}>{children}</span>;
}

export function Avatar({ name }) {
  return (
    <span className="avatar" aria-hidden="true">
      {initials(name)}
    </span>
  );
}

export function Bar({ value, max, tone = "" }) {
  return (
    <div className={`bar ${tone}`}>
      <i style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} />
    </div>
  );
}

// Centang yang tergambar sendiri setelah sesuatu terkirim.
export function SuccessMark() {
  return (
    <svg className="success-mark" viewBox="0 0 76 76" aria-hidden="true">
      <circle cx="38" cy="38" r="34" pathLength="1" />
      <path d="M24 39l10 10 19-21" pathLength="1" />
    </svg>
  );
}

export function Empty({ children }) {
  return <p className="muted">{children}</p>;
}

// Menampilkan status muat atau galat dari useApi. Isi halaman baru muncul setelah data ada.
export function Loadable({ request, children }) {
  if (request.error) {
    return (
      <div className="notice red row between" role="alert">
        <span>{request.error.message}</span>
        <button type="button" className="button small" onClick={request.reload}>
          Coba lagi
        </button>
      </div>
    );
  }
  if (!request.data) {
    return (
      <div className="skeleton" role="status">
        <i />
        <i />
        <i />
        <span className="visually-hidden">Memuat data...</span>
      </div>
    );
  }
  return (
    <div className={`stack ${request.loading ? "is-loading" : ""}`} aria-busy={request.loading}>
      {children(request.data)}
    </div>
  );
}

function FieldError({ name }) {
  const error = useContext(FormErrorsContext)[name];
  return error ? <span className="error">{error}</span> : null;
}

export function Field({ label, name, ...inputProps }) {
  const invalid = Boolean(useContext(FormErrorsContext)[name]);
  const numberProps = inputProps.type === "number" ? { step: "any", min: 0, inputMode: "decimal" } : {};
  return (
    <label className="field">
      {label}
      <input name={name} aria-invalid={invalid} {...numberProps} {...inputProps} />
      <FieldError name={name} />
    </label>
  );
}

// options: [[nilai, tulisan], ...]
export function SelectField({ label, name, options, ...selectProps }) {
  const invalid = Boolean(useContext(FormErrorsContext)[name]);
  return (
    <label className="field">
      {label}
      <select name={name} aria-invalid={invalid} {...selectProps}>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
      <FieldError name={name} />
    </label>
  );
}

export function SegmentField({ label, name, options, defaultValue, value, onChange }) {
  return (
    <fieldset className="field">
      <legend>{label}</legend>
      <div className="segments">
        {options.map(([option, text]) => (
          <label key={option}>
            <input
              type="radio"
              name={name}
              value={option}
              {...(onChange
                ? { checked: value === option, onChange: () => onChange(option) }
                : { defaultChecked: defaultValue === option })}
            />
            <span>{text}</span>
          </label>
        ))}
      </div>
      <FieldError name={name} />
    </fieldset>
  );
}
