import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRecords } from '../hooks/useRecords';
import { useLogForm } from '../components/logging';
import { HistoryDayGroup, HistoryFilter, groupRecordsByDay } from '../components/history';
import type { HistoryFilterValue } from '../components/history';
import { Card, Icon, Progress } from '../components/ui';

export function HistoryPage() {
  const { t } = useTranslation();
  const [filterType, setFilterType] = useState<HistoryFilterValue>('all');
  const { records, isLoading } = useRecords(
    filterType !== 'all' ? { type: filterType } : {}
  );
  const { openEdit, logForm } = useLogForm();

  const groups = groupRecordsByDay(records);

  return (
    <div className="page-container">
      <div className="stack">
      <h1 className="page-title">{t('history.title')}</h1>
      <HistoryFilter value={filterType} onChange={setFilterType} />

      {isLoading ? (
        <Progress />
      ) : groups.length === 0 ? (
        <Card className="empty-state">
          <Icon name="description" size="extra" />
          <p>{t('history.empty')}</p>
          <p className="supporting">{t('history.emptyHint')}</p>
        </Card>
      ) : (
        groups.map((group) => (
          <HistoryDayGroup key={group.dateKey} group={group} onEdit={openEdit} />
        ))
      )}
      </div>

      {logForm}
    </div>
  );
}
