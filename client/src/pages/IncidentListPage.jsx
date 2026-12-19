import { useCallback, useEffect, useState } from 'react'
import { Plus, Search, SearchX, X } from 'lucide-react'
import { listIncidents } from '../api/resources'
import Button from '../components/common/Button'
import { Input, Select } from '../components/common/Fields'
import PageHeading from '../components/common/PageHeading'
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/common/States'
import IncidentTable from '../components/incidents/IncidentTable'
import Pagination from '../components/incidents/Pagination'
import { useEngineers } from '../hooks/useEngineers'
import { useResource } from '../hooks/useResource'
import { severities, statuses } from '../utils/domain'

export default function IncidentListPage({ mine = false }) {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState({ search: '', severity: '', status: '', sort: 'newest', page: 1 })
  const pendingSearch = search.trim() !== query.search

  useEffect(() => {
    if (!pendingSearch) return
    const timeout = window.setTimeout(() => setQuery((previous) => ({ ...previous, search: search.trim(), page: 1 })), 300)
    return () => window.clearTimeout(timeout)
  }, [pendingSearch, search])

  const fetchList = useCallback((signal) => listIncidents({
    search: query.search || undefined, severity: query.severity || undefined, status: query.status || undefined,
    sort: query.sort, page: query.page, limit: 10, assignedToMe: mine ? 'true' : undefined,
  }, signal), [query, mine])
  const list = useResource(pendingSearch ? null : fetchList)
  const engineers = useEngineers(!mine)
  const filtered = Boolean(query.search || query.severity || query.status)

  function change(name, value) {
    setQuery((previous) => ({ ...previous, [name]: value, page: name === 'page' ? value : 1 }))
  }

  function clear() {
    setSearch('')
    setQuery({ search: '', severity: '', status: '', sort: 'newest', page: 1 })
  }

  return (
    <>
      <PageHeading title={mine ? 'My Incidents' : 'All Incidents'} description={mine ? 'Track incidents assigned to you.' : 'Search, filter, and track incidents across services.'}>
        <Button to="/incidents/new"><Plus size={17} /> Create incident</Button>
      </PageHeading>
      <section className="panel" aria-label={mine ? 'My incidents' : 'All incidents'}>
        <div className="filters">
          <Input label="Search" type="search" value={search} maxLength={100} onChange={(event) => setSearch(event.target.value)}
            placeholder="Title or incident ID" accessory={<Search size={17} aria-hidden="true" />} />
          <Select label="Severity" value={query.severity} onChange={(event) => change('severity', event.target.value)}>
            <option value="">All severities</option>
            {Object.entries(severities).map(([key, item]) => <option key={key} value={key}>{key} - {item.label}</option>)}
          </Select>
          <Select label="Status" value={query.status} onChange={(event) => change('status', event.target.value)}>
            <option value="">All statuses</option>
            {Object.entries(statuses).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}
          </Select>
          <Select label="Sort by" value={query.sort} onChange={(event) => change('sort', event.target.value)}>
            <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
          </Select>
          <Button kind="quiet" onClick={clear} disabled={!search && !filtered && query.sort === 'newest'}><X size={15} /> Clear filters</Button>
        </div>
        {(pendingSearch || list.loading) && <LoadingSkeleton label="Loading incidents" count={5} />}
        {list.error && <ErrorState error={list.error} retry={list.reload} />}
        {list.data && <>
          {list.data.data.length > 0
            ? <IncidentTable incidents={list.data.data} engineers={engineers.data} />
            : <EmptyState icon={filtered ? SearchX : undefined}
              title={filtered ? 'No matching incidents' : mine ? 'No assigned incidents here' : 'No incidents on this page'}
              description={filtered ? 'Try a different search or clear your filters.' : undefined}>
              {filtered && <Button kind="secondary" onClick={clear}>Clear filters</Button>}
            </EmptyState>}
          <Pagination pagination={list.data.pagination} onPage={(page) => change('page', page)} />
        </>}
      </section>
    </>
  )
}
