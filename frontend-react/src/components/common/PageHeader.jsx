function PageHeader({
  title,
  description,
}) {
  return (
    <div className="mb-8">
      <h1
        className="
          text-3xl
          font-bold
          text-slate-800
        "
      >
        {title}
      </h1>

      <p className="text-slate-500 mt-1">
        {description}
      </p>
    </div>
  );
}

export default PageHeader;