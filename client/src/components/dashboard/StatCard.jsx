export default function StatCard({ label, value, icon: Icon, tone }) {
  return (
    <div className="panel stat-card">
      <span className={'stat-icon tone-' + tone}><Icon size={18} aria-hidden="true" /></span>
      <dl><dt>{label}</dt><dd>{value.toLocaleString()}</dd></dl>
    </div>
  )
}
