import { describe, expect, test } from 'vitest';
import { SHEET, SHEET_OR_TEXT, acceptOf, listFileProblem } from './listFile';

const file = (name, size = 10) => ({ name, size });

describe('listFileProblem', () => {
  test('takes the kinds asked for, however the extension is written', () => {
    expect(listFileProblem(file('people.xlsx'), SHEET)).toBeNull();
    expect(listFileProblem(file('PEOPLE.CSV'), SHEET)).toBeNull();
    expect(listFileProblem(file('emails.txt'), SHEET_OR_TEXT)).toBeNull();
  });

  test('says which kinds it takes, and how big', () => {
    expect(listFileProblem(file('emails.txt'), SHEET)).toBe('Choose an .xlsx or .csv file.');
    expect(listFileProblem(file('emails.pdf'), SHEET_OR_TEXT)).toBe('Choose an .xlsx, .csv or .txt file.');
    expect(listFileProblem(file('people.csv', 5 * 1024 * 1024 + 1), SHEET)).toBe('The file is bigger than 5 MB.');
  });

  test('offers text files only where they’re taken', () => {
    expect(acceptOf(SHEET)).not.toContain('.txt');
    expect(acceptOf(SHEET_OR_TEXT)).toEqual(expect.arrayContaining(['.xlsx', '.csv', '.txt']));
  });
});
