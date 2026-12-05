"use client";

import { categoryLabel, dateTime } from "./report-format";
import { useApiData } from "./use-api-data";
import { useState } from "react";

type Summary = {
  id: number;
  category: string;
  status: string;
  severity: string;
  priority: string | null;
  created_at: string;
};
type Detail = Summary & {
  description: string;
  latitude: number;
  longitude: number;
  affected_people: number;
  immediate_danger: boolean;
};
type Page = { items: Summary[]; more: boolean };

function useReportData<T>(url: string) {
  const [revision, setRevision] = useState(0);
  const request = useApiData<T>(url, revision);
  return { ...request, reload: () => setRevision(value => value + 1) };
}

function LoadStatus({ error, reload }: { error?: string; reload: () => void }) {
  if (!error) return <p role="status">Loading…</p>;
  return <div role="alert">{error} <button className="text-button" onClick={reload}>Retry</button></div>;
}

function ReportDetail({ id }: { id: number }) {
  const { data, error, reload } = useReportData<Detail>(`/api/emergencies/${id}`);
  if (!data) return <LoadStatus error={error} reload={reload} />;
  return (
    <>
      <h3>Report #{id}</h3>
      <p className="office-description">{data.description}</p>
      <dl className="office-details">
        <div><dt>Status</dt><dd>{data.status.replaceAll("_", " ")}</dd></div>
        <div><dt>Severity</dt><dd>{data.severity}</dd></div>
        <div><dt>Priority</dt><dd>{data.priority ?? "Unassigned"}</dd></div>
        <div><dt>People affected</dt><dd>{data.affected_people}</dd></div>
        <div><dt>Immediate danger</dt><dd>{data.immediate_danger ? "Yes" : "No"}</dd></div>
        <div><dt>Location</dt><dd>{data.latitude}, {data.longitude}</dd></div>
      </dl>
    </>
  );
}

function HistoryPage({ offset, changePage, selectReport }: {
  offset: number;
  changePage: (offset: number) => void;
  selectReport: (id: number) => void;
}) {
  const { data, error, reload } = useReportData<Page>(`/api/emergencies?offset=${offset}`);
  if (!data) return <LoadStatus error={error} reload={reload} />;
  return (
    <>
      {data.items.length === 0 && <p>{offset === 0 ? "You haven’t submitted any reports yet." : "No older reports."}</p>}
      <ul className="office-response-history">
        {data.items.map(report => (
          <li key={report.id} className="office-section-heading">
            <div>
              <button className="office-inline-link" onClick={() => selectReport(report.id)}>
                #{report.id} · {categoryLabel(report.category)}
              </button>
              <p>{dateTime(report.created_at)}</p>
            </div>
            <span className="office-status" data-status={report.status}>{report.status.replaceAll("_", " ")}</span>
          </li>
        ))}
      </ul>
      {(offset > 0 || data.more) && <div className="office-pagination">
        <button className="button secondary" disabled={offset === 0} onClick={() => changePage(offset - 20)}>Newer</button>
        <button className="button secondary" disabled={!data.more} onClick={() => changePage(offset + 20)}>Older</button>
      </div>}
    </>
  );
}

export default function ReportHistory() {
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  return (
    <section className="panel dashboard-panel office-section" aria-labelledby="history-heading">
      <div className="office-section-heading">
        <h2 id="history-heading">My reports</h2>
        {selected !== null && <button className="text-button" onClick={() => setSelected(null)}>Back to list</button>}
      </div>
      {selected === null
        ? <HistoryPage key={offset} offset={offset} changePage={setOffset} selectReport={setSelected} />
        : <ReportDetail id={selected} />}
    </section>
  );
}
