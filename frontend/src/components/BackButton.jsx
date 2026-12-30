import Icon from "./Icon";

// Isi href untuk pindah halaman, atau onClick untuk mundur satu langkah.
export default function BackButton({ href, onClick }) {
  const content = (
    <>
      <Icon path="M15 5l-7 7 7 7" />
      Kembali
    </>
  );
  if (onClick) {
    return (
      <button type="button" className="back" onClick={onClick}>
        {content}
      </button>
    );
  }
  return (
    <a className="back" href={href}>
      {content}
    </a>
  );
}
