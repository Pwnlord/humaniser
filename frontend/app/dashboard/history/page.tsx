import HistoryTable from '@/components/dashboard/history/HistoryTable'

export default function HistoryPage() {
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">History</h1>
          <p className="page-subtitle">View and re-open your previously humanised documents.</p>
        </div>
      </div>
      <HistoryTable />
    </>
  )
}
