import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import { TabLabel } from './TabLabel';
import { Tabs } from './Tabs';

describe('Tabs', () => {
  test('switches tabs with the arrow keys', async () => {
    render(
      <Tabs
        label="Account sections"
        items={[
          { id: 'accounts', label: 'Accounts', content: <p>The accounts list</p> },
          { id: 'requests', label: 'Join requests', content: <p>The requests list</p> },
        ]}
      />,
    );

    expect(screen.getByRole('tabpanel')).toHaveTextContent('The accounts list');
    await userEvent.click(screen.getByRole('tab', { name: 'Accounts' }));
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Join requests' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('The requests list');
  });

  test('looks like a segmented control: the chosen tab is filled with the action colour', () => {
    render(
      <Tabs
        label="Church lists"
        items={[
          { id: 'current', label: 'Churches', content: <p>List</p> },
          { id: 'deleted', label: 'Deleted', content: <p>Deleted list</p> },
        ]}
      />,
    );
    expect(screen.getByRole('tablist')).toHaveClass('rounded-control', 'border-line-strong', 'bg-surface-muted');
    expect(screen.getByRole('tab', { name: 'Churches' })).toHaveClass('data-[selected]:bg-action', 'data-[selected]:text-on-action');
  });

  test('`fill` shares the width between the tabs, so a few long ones fit a small phone', () => {
    render(
      <Tabs
        label="Forms"
        fill
        items={[
          { id: 'question', label: 'Question', content: <p>Ask</p> },
          { id: 'prayer', label: 'Prayer request', content: <p>Pray</p> },
          { id: 'testimony', label: 'Testimony', content: <p>Share</p> },
        ]}
      />,
    );
    expect(screen.getByRole('tablist')).toHaveClass('grid', 'w-full', 'grid-cols-3');
    expect(screen.getByRole('tab', { name: 'Prayer request' })).toHaveClass('justify-center', 'text-center');
  });

  test('a tab holds its hidden words, so a count on a tab scrolled out of sight doesn’t widen the page', () => {
    // The words only a screen reader hears are placed absolutely; their tab is where they sit,
    // so the track's scrolling hides them too (found on a 320px phone: the page scrolled sideways).
    render(
      <Tabs
        label="Forms"
        items={[
          { id: 'all', label: 'All', content: <p>Every form</p> },
          { id: 'testimony', label: <TabLabel label="Testimonies" count={1} noun="open" />, content: <p>Share</p> },
        ]}
      />,
    );
    const tab = screen.getByRole('tab', { name: 'Testimonies, 1 open' });
    expect(tab.querySelector('.sr-only')).not.toBeNull();
    expect(tab).toHaveClass('relative');
  });
});
