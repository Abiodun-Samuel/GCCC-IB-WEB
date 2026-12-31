import { act, renderHook } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { mockViewport } from '@/test/matchMedia';
import { useIsDesktop } from './useIsDesktop';
import { useMediaQuery } from './useMediaQuery';

describe('useMediaQuery', () => {
  test('answers for the screen, and again when it changes', () => {
    const screen = mockViewport(1024);
    const { result } = renderHook(() => useMediaQuery('(min-width: 1280px)'));
    expect(result.current).toBe(false);

    act(() => screen.setWidth(1440));
    expect(result.current).toBe(true);
  });

  test('useIsDesktop is 1024px and wider', () => {
    mockViewport(1024);
    expect(renderHook(() => useIsDesktop()).result.current).toBe(true);
    mockViewport(1023);
    expect(renderHook(() => useIsDesktop()).result.current).toBe(false);
  });
});
