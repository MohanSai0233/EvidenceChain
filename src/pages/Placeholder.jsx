export default function Placeholder({ title }) {
  return (
    <div>
      <h1 className="text-3xl font-bold">{title}</h1>

      <div className="mt-8 rounded-2xl border border-slate-700 bg-slate-900 p-8">
        <p className="text-slate-400">
          This section is being prepared.
          Existing evidence workflows remain unchanged.
        </p>
      </div>
    </div>
  )
}
