import { render, screen } from '@testing-library/react';
import { Link2 } from 'lucide-react';
import { describe, expect, test } from 'vitest';
import { SettingsSection } from './SettingsSection';

describe('SettingsSection', () => {
  test('is a region named by its title, with its description and content', () => {
    render(
      <SettingsSection title="Link" description="Share it, or open it yourself.">
        <p>The form’s link</p>
      </SettingsSection>,
    );

    const region = screen.getByRole('region', { name: 'Link' });
    expect(region).toHaveTextContent('Share it, or open it yourself.');
    expect(region).toHaveTextContent('The form’s link');
    expect(screen.getByRole('heading', { level: 2, name: 'Link' })).toBeInTheDocument();
  });

  test('puts the text in a third and the content in two thirds from 1280px, stacked below', () => {
    const { container } = render(<SettingsSection title="Link">x</SettingsSection>);
    expect(container.firstChild).toHaveClass('grid', 'xl:grid-cols-3');
    expect(screen.getByText('x')).toHaveClass('xl:col-span-2');
  });

  test('stacked, its content keeps the whole width under its title at every size', () => {
    render(
      <SettingsSection title="Stop reasons" layout="stacked">
        <p>The table</p>
      </SettingsSection>,
    );

    const section = screen.getByRole('region', { name: 'Stop reasons' });
    expect(section.className).not.toMatch(/grid-cols/);
    expect(screen.getByText('The table').parentElement.className).not.toMatch(/col-span/);
  });

  test('an icon sits by its title in the brand circle (design A)', () => {
    const { rerender } = render(<SettingsSection title="Link" icon={Link2}>x</SettingsSection>);
    const icons = screen.getByRole('region', { name: 'Link' }).querySelectorAll('.rounded-full.bg-primary-100');
    expect(icons).toHaveLength(1);
    expect(icons[0].querySelector('svg')).not.toBeNull();

    rerender(<SettingsSection title="Link">x</SettingsSection>);
    expect(screen.getByRole('region', { name: 'Link' }).querySelector('.bg-primary-100')).toBeNull();
  });
});
