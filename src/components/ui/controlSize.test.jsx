import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { HeaderControl } from '@/app/layouts/shell/HeaderControl';
import { buttonClasses } from './Button/Button';
import {
  CONTROL_BLOCK,
  CONTROL_CELL,
  CONTROL_HEIGHT,
  CONTROL_MIN_SQUARE,
  CONTROL_ROW,
  CONTROL_SQUARE,
  CONTROL_SQUARE_LG,
  CONTROL_SQUARE_SM,
  CONTROL_STRIP,
  FIELD_LOOK,
  TOUCH_HEIGHT,
  TOUCH_SQUARE,
  TOUCH_WIDTH,
} from './controlSize';
import { Input } from './Input/Input';
import { RadioGroup } from './RadioGroup/RadioGroup';
import { Select } from './Select/Select';

// The one test that states the sizes; the components' own tests compare with controlSize.js.
describe('control sizes (owner, 2026-12-12: 34px "now looks too small")', () => {
  test('38px with a mouse and 42px on touch, in every shape a control takes', () => {
    expect(CONTROL_HEIGHT).toEqual({ lg: 'min-h-11', md: 'min-h-9.5', sm: 'min-h-8.5', xs: 'min-h-7.5' });
    expect(TOUCH_HEIGHT).toBe('pointer-coarse:min-h-10.5');
    expect(CONTROL_SQUARE).toBe('size-9.5 pointer-coarse:size-10.5');
    expect(CONTROL_SQUARE_LG).toBe('size-11');
    expect(CONTROL_SQUARE_SM).toBe('size-8.5 pointer-coarse:size-10.5');
    expect(CONTROL_BLOCK).toEqual({ md: 'h-9.5 pointer-coarse:h-10.5', sm: 'h-8.5 pointer-coarse:h-10.5' });
    expect(CONTROL_MIN_SQUARE).toBe('min-h-9.5 min-w-9.5 pointer-coarse:min-h-10.5 pointer-coarse:min-w-10.5');
    expect(CONTROL_STRIP).toBe('w-9.5 pointer-coarse:w-10.5');
    expect(TOUCH_SQUARE).toBe('pointer-coarse:size-10.5');
    expect(TOUCH_WIDTH).toBe('pointer-coarse:min-w-10.5');
  });

  test('rows in a list (menu items, tabs, tick boxes) stay compact with a mouse, and are a control’s height on touch', () => {
    expect(CONTROL_ROW).toBe('min-h-8.5 pointer-coarse:min-h-10.5');
  });

  test('a calendar’s seven days across fit the smallest phone (320px)', () => {
    expect(CONTROL_CELL).toBe('size-8.5 pointer-coarse:size-[min(2.5rem,calc((100vw-4.5rem)/7))]');
  });

  test('buttons, fields and radio pills share one height and one size of words', () => {
    render(
      <>
        <Input aria-label="Name" />
        <Select label="Role" options={[{ value: 'a', label: 'A' }]} value={null} onChange={() => {}} />
        <RadioGroup label="Gender" options={[{ value: 'f', label: 'Female' }]} value={null} onChange={() => {}} />
      </>,
    );

    expect(buttonClasses('primary', 'md').split(' ')).toEqual(expect.arrayContaining([CONTROL_HEIGHT.md, TOUCH_HEIGHT, 'text-control']));
    expect(screen.getByLabelText('Name')).toHaveClass(CONTROL_HEIGHT.md, TOUCH_HEIGHT, 'text-control');
    expect(screen.getByRole('button', { name: /Role/ })).toHaveClass(CONTROL_HEIGHT.md, TOUCH_HEIGHT, 'text-control');
    expect(screen.getByText('Female')).toHaveClass('text-control');
    expect(screen.getByText('Female').closest('label')).toHaveClass(CONTROL_HEIGHT.md, TOUCH_HEIGHT);
  });

  test('a header’s icon controls are a button’s height, with a 20px icon: the theme switch beside Sign in or New', () => {
    render(<HeaderControl label="Theme">T</HeaderControl>);

    const theme = screen.getByRole('button', { name: 'Theme' });
    expect(theme).toHaveClass(...CONTROL_SQUARE.split(' '));
    expect(theme.firstChild).toHaveClass('size-5');
    expect(buttonClasses('primary', 'icon').split(' ')).toEqual(expect.arrayContaining(CONTROL_SQUARE.split(' ')));
  });

  test('placeholders are a step smaller than typed words on touch (typed words stay 16px so iOS never zooms)', () => {
    expect(FIELD_LOOK.split(' ')).toEqual(expect.arrayContaining(['pointer-coarse:text-base', 'pointer-coarse:placeholder:text-section']));
  });
});
