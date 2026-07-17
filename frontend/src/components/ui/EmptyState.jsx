export default function EmptyState({ icon = null, title, caption, action = null }) {
  return (
    <div className="card-base p-8 flex flex-col items-center gap-3 text-center">
      {icon && (
        <div className="w-14 h-14 rounded-2xl bg-accent-2/40 border-2 border-line grid place-items-center">
          {icon}
        </div>
      )}
      <p className="font-display font-bold text-lg">{title}</p>
      {caption && <p className="font-hand text-xl text-content-muted -mt-1">{caption}</p>}
      {action}
    </div>
  );
}
