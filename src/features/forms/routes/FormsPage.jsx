import { useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router';
import { useMyDetails } from '@/app/session';
import { PageBody, PageHero } from '@/components/ui/PageHero/PageHero';
import { Tabs } from '@/components/ui/Tabs/Tabs';
import { usePageTitle } from '@/hooks/usePageTitle';
import { FormInfoPanel } from '../components/FormInfoPanel';
import { ReachOutForm } from '../components/ReachOutForm';
import { FORM_KINDS, kindOf } from '../utils/formKinds';

/**
 * The church's forms (owner, 2026-12-11, item 7: "import old form page
 * design"): its hero, the old page's brand panel beside the form from
 * 1024px, and a card with a tab for each form. `?tab=` says which is open,
 * so the homepage's and dashboards' quick links open their own; anyone may
 * send one, signed in or not. In the homepage's frame.
 */
export function FormsPage() {
  usePageTitle('Reach out');
  const { home } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const kind = kindOf(params.get('tab'));
  const defaults = useMyDetails();
  // What's typed, kept here so choosing another form's tab doesn't lose it.
  const [draft, setDraft] = useState(null);

  const choose = (tab) => setParams({ tab }, { replace: true, preventScrollReset: true });

  return (
    <main id="main">
      <PageHero
        title="Reach out to us"
        intro={`Ask a question, send a prayer request or share what God has done. Every message reaches ${home.name}.`}
      />
      <PageBody className="grid items-start gap-8 lg:grid-cols-[18.75rem_1fr] lg:gap-10 xl:grid-cols-[20rem_1fr]">
        <FormInfoPanel churchName={home.name} place={home.place} activeKind={kind.id} />
        <div className="min-w-0 rounded-control border border-line bg-surface p-5 shadow-sm sm:p-8">
          <Tabs
            label="Forms"
            fill
            selectedKey={kind.id}
            onSelectionChange={choose}
            items={FORM_KINDS.map((item) => ({
              id: item.id,
              label: item.label,
              content: (
                <ReachOutForm
                  key={item.id}
                  kind={item}
                  churchName={home.name}
                  countryCode={home.church?.country_code ?? null}
                  defaults={defaults}
                  draft={draft}
                  onDraftChange={setDraft}
                />
              ),
            }))}
          />
        </div>
      </PageBody>
    </main>
  );
}
