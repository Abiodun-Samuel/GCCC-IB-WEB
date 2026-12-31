import { HeartHandshake, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Select } from '@/components/ui/Select/Select';
import { SOURCE_OPTIONS, useAssignees, useStatusWords } from '@/features/people';
import { useUnits } from '@/features/units';
import { ReportCard } from '../components/ReportCard';

const ANY = '';
const any = (label) => ({ value: ANY, label });

/**
 * The downloadable reports (phase G, spec 12), for admins and Follow-up
 * leaders, as Excel or PDF: first timers for a range of dates, by status, how
 * they came or follow-up person; and the members as they are today, by unit
 * or follow-up person (phase O).
 */
export function ReportsPage() {
  const assignees = useAssignees();
  const units = useUnits();
  const words = useStatusWords();
  const people = (assignees.data ?? []).map((account) => ({ value: account.id, label: account.name }));
  const [firstTimers, setFirstTimers] = useState({ status: ANY, source: ANY, assigned_to: ANY });
  const [members, setMembers] = useState({ unit: ANY, assigned_to: ANY });
  const set = (setter, key) => (value) => setter((current) => ({ ...current, [key]: value }));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Reports"
        description="Download first timers for a range of dates, or your members as they are today, as Excel to work with or PDF to share."
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ReportCard
          icon={HeartHandshake}
          title="First timers"
          description="Who came, when and how, their journey, follow-up, first contact, visits, and whether they became members."
          endpoint="reportFirstTimers"
          filters={firstTimers}
        >
          <Select
            label="Status"
            options={[any('Any status'), ...words.journeyOptions]}
            value={firstTimers.status}
            onChange={set(setFirstTimers, 'status')}
          />
          <Select
            label="How they came"
            options={[any('Any way'), ...SOURCE_OPTIONS]}
            value={firstTimers.source}
            onChange={set(setFirstTimers, 'source')}
          />
          <Select
            label="Follow-up person"
            options={[any('Anyone'), { value: 'none', label: 'Nobody yet' }, ...people]}
            value={firstTimers.assigned_to}
            onChange={set(setFirstTimers, 'assigned_to')}
          />
        </ReportCard>
        <ReportCard
          icon={UsersRound}
          title="Members"
          description="As they are today: contact details, units, who follows them up, when they became members and birthdays."
          endpoint="reportMembers"
          filters={members}
          dated={false}
        >
          <Select
            label="Unit"
            options={[
              any('Any unit'),
              ...(units.data ?? []).map((unit) => ({ value: unit.id, label: unit.name })),
            ]}
            value={members.unit}
            onChange={set(setMembers, 'unit')}
          />
          <Select
            label="Follow-up person"
            options={[any('Anyone'), ...people]}
            value={members.assigned_to}
            onChange={set(setMembers, 'assigned_to')}
          />
        </ReportCard>
      </div>
    </div>
  );
}
