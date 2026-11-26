"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container page">
      <div className="page-head">
        <h1>Что-то пошло не так</h1>
        <p className="lede">Страница не загрузилась. Проверьте соединение и попробуйте ещё раз.</p>
      </div>
      <button type="button" className="btn btn--primary" onClick={reset}>
        Повторить
      </button>
    </div>
  );
}
