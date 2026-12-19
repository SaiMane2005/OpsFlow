export default function Distribution({ title, rows, stacked = false }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0)
  const width = (count) => total ? (count / total * 100) + '%' : '0%'
  return (
    <section className="panel distribution">
      <h2>{title}</h2>
      {stacked && (
        <div className="chart-track chart-stack" aria-hidden="true">
          {rows.map(({ label, tone, count }) => <span key={label} className={'chart-fill tone-' + tone} style={{ width: width(count) }} />)}
        </div>
      )}
      <ul className={stacked ? 'chart-legend' : 'chart-bars'}>
        {rows.map(({ label, tone, count }) => (
          <li key={label} className={'tone-' + tone}>
            <div className="chart-label"><span className="chart-dot" /><span>{label}</span><strong>{count.toLocaleString()}</strong></div>
            {!stacked && <div className="chart-track" aria-hidden="true"><div className="chart-fill" style={{ width: width(count) }} /></div>}
          </li>
        ))}
      </ul>
    </section>
  )
}
