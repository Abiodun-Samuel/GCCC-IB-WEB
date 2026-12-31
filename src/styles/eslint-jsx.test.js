import path from 'node:path';
import { ESLint } from 'eslint';
import { describe, expect, test } from 'vitest';

// A component used in JSX but never imported crashed the homepage's footer
// (phase H3's review: MapPin). The lint must see JSX names as names.
const eslint = new ESLint({ cwd: process.cwd() });

const lint = async (code) => {
  const [result] = await eslint.lintText(code, { filePath: path.join(process.cwd(), 'src', 'lint-check.jsx') });
  return result.messages.map((message) => `${message.ruleId}: ${message.message}`);
};

describe('lint reads the names in JSX', () => {
  test('a component used but never imported is reported', async () => {
    expect(await lint('export const Pin = () => <MapPin />;\n')).toContainEqual(
      expect.stringMatching(/^no-undef: 'MapPin' is not defined/),
    );
  });

  test('a component imported but never used is reported', async () => {
    expect(await lint("import { MapPin } from 'lucide-react';\nexport const Pin = () => <span />;\n")).toContainEqual(
      expect.stringMatching(/^no-unused-vars: 'MapPin'/),
    );
  });

  test('a component used only in JSX counts as used', async () => {
    expect(
      await lint(
        "import { MapPin } from 'lucide-react';\nexport const Pin = ({ icon: Icon }) => <><MapPin /><Icon /></>;\n",
      ),
    ).toEqual([]);
  });
});
