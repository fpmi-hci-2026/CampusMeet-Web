import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container page">
      <div className="page-head">
        <h1>Страница не найдена</h1>
        <p className="lede">Возможно, мероприятие сняли с афиши или ссылка устарела.</p>
      </div>
      <Link href="/" className="btn btn--primary">
        Открыть афишу
      </Link>
    </div>
  );
}
