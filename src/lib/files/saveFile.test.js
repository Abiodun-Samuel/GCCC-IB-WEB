import { afterEach, describe, expect, test, vi } from 'vitest';
import { saveFile } from './saveFile';

describe('saveFile', () => {
  afterEach(() => vi.restoreAllMocks());

  test('clicks a temporary download link and releases the URL', () => {
    URL.createObjectURL = vi.fn(() => 'blob:local/1');
    URL.revokeObjectURL = vi.fn();
    const clicked = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click() {
      clicked.push({ href: this.href, download: this.download, attached: document.body.contains(this) });
    });

    saveFile(new Blob(['x']), 'people-upload-template.csv');

    expect(clicked).toEqual([{ href: 'blob:local/1', download: 'people-upload-template.csv', attached: true }]);
    expect(document.querySelector('a[download]')).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:local/1');
  });
});
