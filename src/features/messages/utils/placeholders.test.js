import { describe, expect, test } from 'vitest';
import { aChurch } from '@/test/fixtures';
import { PLACEHOLDERS, fillHtml, fillText, hasWords, placeholdersFor, previewValues, socialLinksHtml } from './placeholders';

const VALUES = { first_name: 'Ada', church_name: 'GCCC Ojodu', sender_first_name: 'Kemi' };

describe('placeholders', () => {
  test('offers the five the server fills in (phase B)', () => {
    expect(PLACEHOLDERS.map((placeholder) => placeholder.value)).toEqual([
      '{first_name}',
      '{church_name}',
      '{sender_first_name}',
      '{social_links}',
      '{sign_in_details}',
    ]);
  });

  test('a first timer’s welcome doesn’t offer how they sign in; the member welcome and the church’s own do (phase O)', () => {
    const values = (kind) => placeholdersFor(kind).map((placeholder) => placeholder.value);
    for (const kind of ['first_timer_welcome', 'evangelism_welcome', 'outreach_welcome', 'personal_welcome']) {
      expect(values(kind)).toEqual(['{first_name}', '{church_name}', '{sender_first_name}', '{social_links}']);
    }
    expect(values('member_welcome')).toContain('{sign_in_details}');
    expect(values(null)).toContain('{sign_in_details}');
  });

  test('fills in the church’s links, one per line, and drops their line when it has none, as the server does (phase B)', () => {
    const links = socialLinksHtml(aChurch({ website: 'https://gccc.org/?a=1&b=2', instagram_url: 'https://instagram.com/gccc' }));
    expect(links).toBe(
      'Website: <a href="https://gccc.org/?a=1&amp;b=2">https://gccc.org/?a=1&amp;b=2</a><br>Instagram: <a href="https://instagram.com/gccc">https://instagram.com/gccc</a>',
    );

    const body = '<p>Hello.</p><p>Connect with us on:<br>{social_links}</p><p>Bye.</p>';
    expect(fillHtml(body, { ...VALUES, social_links: links })).toBe(`<p>Hello.</p><p>Connect with us on:<br>${links}</p><p>Bye.</p>`);
    expect(fillHtml(body, VALUES)).toBe('<p>Hello.</p><p>Bye.</p>');
    expect(fillHtml('<p>Join us online. Connect with us on:<br>{social_links}</p>', VALUES)).toBe('<p>Join us online.</p>');
  });

  test('puts in how they sign in only for someone who can, and keeps links and sign-in out of a subject (phase B)', () => {
    const signIn = 'You can sign in at <a href="https://app.test/sign-in">https://app.test/sign-in</a>.';

    expect(fillHtml('<p>Hi.</p><p>{sign_in_details}</p>', { ...VALUES, sign_in_details: signIn })).toBe(`<p>Hi.</p><p>${signIn}</p>`);
    expect(fillHtml('<p>Hi.</p><p>{sign_in_details}</p>', VALUES)).toBe('<p>Hi.</p>');
    expect(fillText('Hi {first_name}{social_links}{sign_in_details}', { ...VALUES, social_links: 'L', sign_in_details: 'S' })).toBe('Hi Ada');
  });

  test('previews for the first person: their name, yours, the church’s links, and how they sign in if they can (phase B)', () => {
    const church = aChurch({ instagram_url: 'https://instagram.com/gccc' });
    const sender = { name: 'Kemi Ade' };
    const canSignIn = previewValues({ church, sender, recipient: { name: 'Ada Okafor', first_name: 'Ada', has_account: true } });

    expect(canSignIn).toMatchObject({ first_name: 'Ada', church_name: 'GCCC Ojodu', sender_first_name: 'Kemi' });
    expect(canSignIn.social_links).toBe(socialLinksHtml(church));
    expect(canSignIn.sign_in_details).toContain(`${window.location.origin}/sign-in`);
    expect(previewValues({ church, sender, recipient: { name: 'Bola Ade', has_account: false } }).sign_in_details).toBe('');
  });

  test('fills a subject as plain text', () => {
    expect(fillText('Welcome, {first_name}, from {church_name}', VALUES)).toBe('Welcome, Ada, from GCCC Ojodu');
  });

  test('fills every use, and leaves unknown braces alone', () => {
    expect(fillText('{first_name} {first_name} {last_name}', VALUES)).toBe('Ada Ada {last_name}');
  });

  test('escapes what it puts into HTML, as the server does', () => {
    expect(fillHtml('<p>Hi {first_name}</p>', { ...VALUES, first_name: '<b>Ada</b> & "Bo"' })).toBe(
      '<p>Hi &lt;b&gt;Ada&lt;/b&gt; &amp; &quot;Bo&quot;</p>',
    );
  });

  test('fills a missing value with nothing', () => {
    expect(fillText('Hi {first_name}', {})).toBe('Hi ');
  });
});

describe('hasWords', () => {
  test('is false for an empty editor and for spaces only', () => {
    expect(hasWords('<p></p>')).toBe(false);
    expect(hasWords('<p> &nbsp; </p><ul><li><p></p></li></ul>')).toBe(false);
  });

  test('is true once there are words', () => {
    expect(hasWords('<p><strong>Hello</strong></p>')).toBe(true);
  });
});
