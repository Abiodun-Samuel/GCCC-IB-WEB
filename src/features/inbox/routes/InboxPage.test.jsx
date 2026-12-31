import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test } from 'vitest';
import {
  aConversation,
  aConversationListItem,
  aConversationMessage,
  aConversationPage,
  aMe,
  aMessageOfMine,
  aMessageRecipient,
  CONVERSATION_ID,
  paginated,
} from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const THREAD = `${API}/conversations/${CONVERSATION_ID}`;
const OPEN = `/dashboard/inbox/${CONVERSATION_ID}`;
const noContent = () => new HttpResponse(null, { status: 204 });

const open = (route = '/dashboard/inbox') => renderWithApp({ route, session: aSession(), me: aMe('worker') });
const listOf = (items, meta) => http.get(`${API}/conversations`, () => HttpResponse.json(paginated(items, meta)));
const threadOf = (overrides, cursor) => http.get(THREAD, () => HttpResponse.json(aConversationPage(overrides, cursor)));

/** Records each request's body to a path, answering 204 (or the given reply). */
const recorded = (method, path, reply = noContent) => {
  const bodies = [];
  server.use(
    http[method](path, async ({ request }) => {
      const text = await request.text();
      bodies.push(text ? JSON.parse(text) : null);
      return reply();
    }),
  );
  return bodies;
};

/** A promise and the function that settles it, to hold an answer back. */
const held = () => {
  let release;
  const until = new Promise((resolve) => {
    release = resolve;
  });
  return { until, release };
};

/** Asks for the open conversation again, as its 10-second poll does. */
const poll = (queryClient) => act(() => queryClient.invalidateQueries({ queryKey: ['inbox', 'conversation'] }));

beforeEach(() => {
  server.use(listOf([aConversationListItem()]), threadOf(), http.post(`${THREAD}/read`, noContent));
});

describe('the inbox’s list (phase M)', () => {
  test('shows each conversation with its last message, its unread count and a link to it', async () => {
    server.use(
      listOf([
        aConversationListItem({ unread_count: 2 }),
        aConversationListItem({
          id: '01JCONVERSATION0000000GROUP',
          name: 'Outreach',
          title: 'Outreach',
          is_group: true,
          muted: true,
          last_message: { preview: 'Saturday at 4', author_name: 'Chidi Eze', mine: false, deleted: false, sent_at: '2026-12-06T08:00:00Z' },
        }),
      ]),
    );
    open();

    const list = await screen.findByRole('region', { name: 'Conversations' });
    const bola = await within(list).findByRole('link', { name: /^Bola Ade/ });
    expect(bola).toHaveAttribute('href', OPEN);
    expect(bola).toHaveTextContent('Are you coming on Sunday?');
    expect(bola).toHaveAccessibleName(/2 unread/);

    const group = within(list).getByRole('link', { name: /^Outreach/ });
    expect(group).toHaveTextContent('Chidi: Saturday at 4');
    expect(group).toHaveAccessibleName(/Muted/);
    expect(group).not.toHaveAccessibleName(/unread/);
    expect(screen.getByText('Choose a conversation')).toBeInTheDocument();
  });

  test('searches by name, and keeps archived ones in their own tab', async () => {
    const asked = [];
    server.use(
      http.get(`${API}/conversations`, ({ request }) => {
        const query = Object.fromEntries(new URL(request.url).searchParams);
        asked.push(query);
        const archived = query.filter === 'archived';
        return HttpResponse.json(paginated([aConversationListItem(archived ? { name: 'Old friend', archived: true } : {})]));
      }),
    );
    const { user } = open();

    await screen.findByRole('link', { name: /^Bola Ade/ });
    await user.type(screen.getByRole('searchbox', { name: 'Search conversations' }), 'bol{Enter}');
    await waitFor(() => expect(asked.at(-1)).toMatchObject({ filter: 'inbox', search: 'bol' }));

    await user.click(screen.getByRole('tab', { name: 'Archived' }));
    expect(await screen.findByRole('link', { name: /^Old friend/ })).toBeInTheDocument();
    expect(asked.at(-1)).toMatchObject({ filter: 'archived', search: 'bol' });
  });

  test('shows more conversations on request', async () => {
    server.use(
      http.get(`${API}/conversations`, ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page'));
        const item = page === 2 ? aConversationListItem({ id: '01JCONVERSATION0000000OLDER', name: 'Dayo Ola' }) : aConversationListItem();
        return HttpResponse.json(paginated([item], { current_page: page, last_page: 2 }));
      }),
    );
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Show more conversations' }));
    expect(await screen.findByRole('link', { name: /^Dayo Ola/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Bola Ade/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show more conversations' })).not.toBeInTheDocument();
  });

  test('says what to do when there’s nothing yet, nothing found, or it can’t load', async () => {
    server.use(listOf([]));
    const { user, unmount } = open();
    expect(await screen.findByText('No conversations yet')).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox', { name: 'Search conversations' }), 'zed{Enter}');
    expect(await screen.findByText('No conversations match “zed”.')).toBeInTheDocument();
    unmount();

    server.use(http.get(`${API}/conversations`, () => HttpResponse.json({ message: 'Server error' }, { status: 500 })));
    open();
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  test('loads as rows of the list’s own shape', async () => {
    server.use(http.get(`${API}/conversations`, () => new Promise(() => {})));
    open();

    const list = await screen.findByRole('region', { name: 'Conversations' });
    const rows = list.querySelectorAll('[data-skeleton-conversation]');
    expect(rows).toHaveLength(6);
    expect(rows[0].querySelector('[data-skeleton-avatar]')).toHaveClass('size-9', 'rounded-full');
  });
});

describe('an open conversation', () => {
  test('shows its messages under their days, yours marked as yours, and who has seen the last', async () => {
    server.use(
      threadOf({
        participants: [
          { ...aConversation().participants[0], last_read_at: '2026-12-07T08:05:00Z' },
          { ...aConversation().participants[1], last_read_at: '2026-12-07T08:06:00Z' },
        ],
        messages: [
          aConversationMessage({ id: 'm0', body: 'Good evening', sent_at: '2026-12-05T18:00:00Z' }),
          aConversationMessage(),
          aMessageOfMine({ edited_at: '2026-12-07T08:06:00Z' }),
        ],
      }),
    );
    open(OPEN);

    expect(await screen.findByRole('heading', { name: 'Bola Ade' })).toBeInTheDocument();
    const log = screen.getByRole('log', { name: 'Messages with Bola Ade' });
    expect(within(log).getByText('Good evening')).toBeInTheDocument();
    expect(within(log).getByRole('heading', { name: /Sat 5 Dec/ })).toBeInTheDocument();
    const mine = within(log).getByText('Yes, see you there').closest('li');
    expect(mine).toHaveTextContent('You');
    expect(mine).toHaveTextContent('9:05 am, edited');
    expect(screen.getByText('Seen')).toBeInTheDocument();
    // On a phone the list gives way to the open conversation, with a way back.
    expect(screen.getByRole('region', { name: 'Conversations', hidden: true })).toHaveClass('hidden', 'lg:flex');
    expect(screen.getByRole('link', { name: 'Back to all conversations' })).toHaveAttribute('href', '/dashboard/inbox');
  });

  test('marks it read when something in it is unread, and only then', async () => {
    const read = recorded('post', `${THREAD}/read`);
    const { unmount } = open(OPEN);
    await screen.findByRole('log', { name: 'Messages with Bola Ade' });
    expect(read).toHaveLength(0);
    unmount();

    server.use(threadOf({ messages: [aConversationMessage({ sent_at: '2026-12-07T08:30:00Z' })] }));
    open(OPEN);
    await waitFor(() => expect(read).toHaveLength(1));
  });

  test('leaves new messages unread while you’re reading further up, with a way down to them', async () => {
    const read = recorded('post', `${THREAD}/read`);
    const { user, queryClient } = open(OPEN);
    const log = await screen.findByRole('log', { name: 'Messages with Bola Ade' });
    Object.defineProperties(log, { scrollHeight: { value: 1000, configurable: true }, clientHeight: { value: 300, configurable: true } });
    log.scrollTop = 100;
    fireEvent.scroll(log);
    expect(screen.queryByRole('button', { name: 'New messages' })).not.toBeInTheDocument();

    server.use(threadOf({ messages: [aConversationMessage(), aConversationMessage({ id: 'm2', body: 'One more thing', sent_at: '2026-12-07T08:30:00Z' })] }));
    await poll(queryClient);

    const down = await screen.findByRole('button', { name: 'New messages' });
    expect(within(log).getByText('One more thing')).toBeInTheDocument();
    expect(log.scrollTop).toBe(100);
    expect(read).toHaveLength(0);

    await user.click(down);
    expect(log.scrollTop).toBe(1000);
    expect(log).toHaveFocus();
    await waitFor(() => expect(read).toHaveLength(1));
    expect(screen.queryByRole('button', { name: 'New messages' })).not.toBeInTheDocument();
  });

  test('closed to new words, it shows what was said and how to write to someone else', async () => {
    server.use(threadOf({ can: { leave: false, send: false }, messages: [aConversationMessage(), aMessageOfMine()] }));
    const { user } = open(OPEN);

    expect(await screen.findByText('You can’t write in this conversation any more.')).toBeInTheDocument();
    expect(screen.getByText('Choose New message to write to someone else.')).toBeInTheDocument();
    expect(within(screen.getByRole('log')).getByText('Are you coming on Sunday?')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Message' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Actions for your message at 9:05 am' }));
    expect(await screen.findByRole('menuitem', { name: 'Delete' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Edit' })).not.toBeInTheDocument();
  });

  test('sends a message with Enter, and shows it at once', async () => {
    const sent = recorded('post', `${THREAD}/messages`, () =>
      HttpResponse.json({ data: aMessageOfMine({ body: 'On my way' }) }, { status: 201 }),
    );
    const { user } = open(OPEN);

    const box = await screen.findByRole('textbox', { name: 'Message' });
    await user.type(box, 'On my{Shift>}{Enter}{/Shift}way{Enter}');

    const log = screen.getByRole('log', { name: 'Messages with Bola Ade' });
    expect(await within(log).findByText('On my way')).toBeInTheDocument();
    expect(sent).toEqual([{ body: 'On my\nway' }]);
    expect(box).toHaveValue('');
  });

  test('sends nothing without words, and keeps them when sending fails', async () => {
    const { user } = open(OPEN);
    const box = await screen.findByRole('textbox', { name: 'Message' });
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('Write a message.')).toBeInTheDocument();

    server.use(http.post(`${THREAD}/messages`, () => HttpResponse.json({ message: 'Too many requests.' }, { status: 429 })));
    await user.type(box, 'Still here');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(box).toHaveValue('Still here');
  });

  test('keeps what you write while a message is on its way', async () => {
    const { until, release } = held();
    server.use(
      http.post(`${THREAD}/messages`, async () => {
        await until;
        return HttpResponse.json({ data: aMessageOfMine({ body: 'On my way' }) }, { status: 201 });
      }),
    );
    const { user } = open(OPEN);
    const box = await screen.findByRole('textbox', { name: 'Message' });

    await user.type(box, 'On my way{Enter}');
    await waitFor(() => expect(box).toHaveValue(''));
    await user.type(box, 'Save me a seat');
    release();

    expect(await within(screen.getByRole('log')).findByText('On my way')).toBeInTheDocument();
    expect(box).toHaveValue('Save me a seat');
  });

  test('puts a message that couldn’t be sent back in the box, before what was written since', async () => {
    const { until, release } = held();
    server.use(
      http.post(`${THREAD}/messages`, async () => {
        await until;
        return HttpResponse.json({ message: 'Server error' }, { status: 500 });
      }),
    );
    const { user } = open(OPEN);
    const box = await screen.findByRole('textbox', { name: 'Message' });

    await user.type(box, 'On my way{Enter}');
    await waitFor(() => expect(box).toHaveValue(''));
    await user.type(box, 'Save me a seat');
    release();

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(box).toHaveValue('On my way\nSave me a seat');
  });

  test('says a message couldn’t be sent even after you’ve gone back to the list', async () => {
    const { until, release } = held();
    server.use(
      http.post(`${THREAD}/messages`, async () => {
        await until;
        return HttpResponse.json({ message: 'Server error' }, { status: 500 });
      }),
    );
    const { user } = open(OPEN);

    await user.type(await screen.findByRole('textbox', { name: 'Message' }), 'On my way{Enter}');
    await user.click(screen.getByRole('link', { name: 'Back to all conversations' }));
    expect(await screen.findByText('Choose a conversation')).toBeInTheDocument();
    release();

    expect(await screen.findByText('Your message to Bola Ade wasn’t sent. Open the conversation to send it again.')).toBeInTheDocument();
  });

  test('a message just sent isn’t lost to an answer asked for before it', async () => {
    const { until, release } = held();
    const { user, queryClient } = open(OPEN);
    const box = await screen.findByRole('textbox', { name: 'Message' });
    let late = false;
    server.use(
      http.get(THREAD, async () => {
        await until;
        late = true;
        return HttpResponse.json(aConversationPage());
      }),
      http.post(`${THREAD}/messages`, () => HttpResponse.json({ data: aMessageOfMine({ body: 'On my way' }) }, { status: 201 })),
    );
    act(() => void queryClient.invalidateQueries({ queryKey: ['inbox', 'conversation'] }));

    await user.type(box, 'On my way{Enter}');
    const log = screen.getByRole('log', { name: 'Messages with Bola Ade' });
    expect(await within(log).findByText('On my way')).toBeInTheDocument();
    release();
    await waitFor(() => expect(late).toBe(true));
    await act(() => delay(50));
    expect(within(log).getByText('On my way')).toBeInTheDocument();
  });

  test('loads older messages above the ones shown', async () => {
    server.use(
      http.get(THREAD, ({ request }) =>
        new URL(request.url).searchParams.get('cursor') === 'older'
          ? HttpResponse.json(aConversationPage({ messages: [aConversationMessage({ id: 'old', body: 'The first hello', sent_at: '2026-12-01T08:00:00Z' })] }))
          : HttpResponse.json(aConversationPage({}, 'older')),
      ),
    );
    const { user } = open(OPEN);

    await user.click(await screen.findByRole('button', { name: 'Show older messages' }));
    const log = screen.getByRole('log', { name: 'Messages with Bola Ade' });
    const first = await within(log).findByText('The first hello');
    expect(first.compareDocumentPosition(within(log).getByText('Are you coming on Sunday?'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.queryByRole('button', { name: 'Show older messages' })).not.toBeInTheDocument();
  });

  test('changes and deletes your own message while you may, after asking', async () => {
    server.use(threadOf({ messages: [aConversationMessage(), aMessageOfMine()] }));
    const message = `${THREAD}/messages/${aMessageOfMine().id}`;
    const edited = recorded('patch', message, () => HttpResponse.json({ data: aMessageOfMine({ body: 'Yes, at 9' }) }));
    const deleted = recorded('delete', message);
    const { user } = open(OPEN);

    const actions = await screen.findByRole('button', { name: 'Actions for your message at 9:05 am' });
    expect(screen.getAllByRole('button', { name: /^Actions for your message/ })).toHaveLength(1);

    await user.click(actions);
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit your message' });
    const box = within(dialog).getByRole('textbox', { name: 'Message' });
    await user.clear(box);
    await user.type(box, 'Yes, at 9');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(edited).toEqual([{ body: 'Yes, at 9' }]));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Actions for your message at 9:05 am' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    const ask = await screen.findByRole('alertdialog', { name: 'Delete this message?' });
    await user.click(within(ask).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(deleted).toHaveLength(1));
  });

  test('keeps a deleted message’s place without its words', async () => {
    server.use(threadOf({ messages: [aConversationMessage({ body: null, deleted: true })] }));
    open(OPEN);

    const log = await screen.findByRole('log', { name: 'Messages with Bola Ade' });
    expect(within(log).getByText('Message deleted')).toBeInTheDocument();
  });

  test('mutes and archives from its menu; a conversation with one person can’t be left', async () => {
    const muted = recorded('post', `${THREAD}/mute`);
    const archived = recorded('post', `${THREAD}/archive`);
    const { user, router } = open(OPEN);

    const menu = await screen.findByRole('button', { name: 'Options for Bola Ade' });
    await user.click(menu);
    expect(screen.queryByRole('menuitem', { name: 'Leave the group' })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('menuitem', { name: 'Mute' }));
    await waitFor(() => expect(muted).toEqual([{ muted: true }]));

    await user.click(menu);
    await user.click(await screen.findByRole('menuitem', { name: 'Archive' }));
    await waitFor(() => expect(archived).toHaveLength(1));
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/inbox'));
  });

  test('leaves a group after asking, and goes back to the inbox', async () => {
    const left = recorded('post', `${THREAD}/leave`);
    server.use(
      threadOf({
        name: 'Outreach',
        title: 'Outreach',
        is_group: true,
        can: { leave: true, send: true },
        participants: [...aConversation().participants, { id: 'u-chidi', name: 'Chidi Eze', avatar_url: null, me: false, last_read_at: null }],
      }),
    );
    const { user, router } = open(OPEN);

    expect(await screen.findByText('You, Bola Ade and Chidi Eze')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Options for Outreach' }));
    await user.click(await screen.findByRole('menuitem', { name: 'See who’s in it' }));
    const people = await screen.findByRole('dialog', { name: 'People in Outreach' });
    expect(within(people).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Ada Obi (you)', 'Bola Ade', 'Chidi Eze']);
    await user.click(within(people).getByRole('button', { name: 'Close' }));

    await user.click(screen.getByRole('button', { name: 'Options for Outreach' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Leave the group' }));
    const ask = await screen.findByRole('alertdialog', { name: 'Leave Outreach?' });
    await user.click(within(ask).getByRole('button', { name: 'Leave' }));

    await waitFor(() => expect(left).toHaveLength(1));
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/inbox'));
  });

  test('shows a muted, archived conversation as one, with the way back for each', async () => {
    const unarchived = recorded('post', `${THREAD}/unarchive`);
    server.use(threadOf({ muted: true, archived: true }));
    const { user, router } = open(OPEN);

    const menu = await screen.findByRole('button', { name: 'Options for Bola Ade' });
    expect(within(screen.getByRole('region', { name: 'Conversation' })).getByText('Muted')).toBeInTheDocument();
    await user.click(menu);
    expect(await screen.findByRole('menuitem', { name: 'Unmute' })).toBeInTheDocument();
    await user.click(screen.getByRole('menuitem', { name: 'Move to inbox' }));
    await waitFor(() => expect(unarchived).toHaveLength(1));
    expect(pathOf(router)).toBe(OPEN);
  });

  test('says so when a choice fails, and stays', async () => {
    server.use(http.post(`${THREAD}/archive`, () => HttpResponse.json({ message: 'Try again in a moment.' }, { status: 500 })));
    const { user, router } = open(OPEN);

    await user.click(await screen.findByRole('button', { name: 'Options for Bola Ade' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Archive' }));
    expect(await screen.findByText('Try again in a moment.')).toBeInTheDocument();
    expect(pathOf(router)).toBe(OPEN);
  });

  test('moves the keyboard to the conversation when it’s opened, and to the list on the way back', async () => {
    const { user } = open();

    await user.click(await screen.findByRole('link', { name: /^Bola Ade/ }));
    await waitFor(() => expect(screen.getByRole('region', { name: 'Conversation' })).toHaveFocus());
    await user.click(await screen.findByRole('link', { name: 'Back to all conversations' }));
    await waitFor(() => expect(screen.getByRole('region', { name: 'Conversations' })).toHaveFocus());
  });

  test('says so when the conversation isn’t theirs', async () => {
    server.use(http.get(THREAD, () => HttpResponse.json({ message: 'Not found.' }, { status: 404 })));
    open(OPEN);

    expect(await screen.findByText('This conversation isn’t available')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Message' })).not.toBeInTheDocument();
  });

  test('one that couldn’t load can be tried again, or left for the list', async () => {
    server.use(http.get(THREAD, () => HttpResponse.json({ message: 'Server error' }, { status: 500 })));
    open(OPEN);

    expect(await screen.findByRole('button', { name: 'Try again' }, { timeout: 10_000 })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to all conversations' })).toHaveAttribute('href', '/dashboard/inbox');
  });

  test('loads in its own shape: the name, messages on both sides and the box to write in', async () => {
    server.use(http.get(THREAD, () => new Promise(() => {})));
    open(OPEN);

    await waitFor(() => expect(document.querySelector('[data-skeleton-thread]')).toBeInTheDocument());
    const skeleton = document.querySelector('[data-skeleton-thread]');
    const heading = document.querySelector('[data-skeleton-heading]');
    expect(heading.querySelector('[data-skeleton-avatar]')).toHaveClass('size-9', 'rounded-full');
    // The way back (phones) works while it loads, and the options' button has its room.
    expect(screen.getByRole('link', { name: 'Back to all conversations' })).toHaveAttribute('href', '/dashboard/inbox');
    expect(heading.querySelector('[data-skeleton-options]')).toBeInTheDocument();
    const bubbles = [...skeleton.querySelectorAll('[data-skeleton-message]')];
    expect(bubbles.some((bubble) => bubble.classList.contains('self-end'))).toBe(true);
    expect(bubbles.some((bubble) => bubble.classList.contains('self-start'))).toBe(true);
    expect(skeleton.querySelector('[data-skeleton-composer]')).toBeInTheDocument();
  });
});

describe('a new message', () => {
  const BOLA = aMessageRecipient();
  const CHIDI = aMessageRecipient({ id: '01JACCOUNTCHIDI00000000000', name: 'Chidi Eze' });

  beforeEach(() => {
    server.use(
      http.get(`${API}/people-to-message`, ({ request }) => {
        const search = new URL(request.url).searchParams.get('search') ?? '';
        return HttpResponse.json({ data: [BOLA, CHIDI].filter((person) => person.name.toLowerCase().includes(search)) });
      }),
    );
  });

  const start = async () => {
    const view = open();
    await view.user.click(await screen.findByRole('button', { name: 'New message' }));
    return { ...view, dialog: await screen.findByRole('dialog', { name: 'New message' }) };
  };

  test('goes to one person found by name, and opens the conversation', async () => {
    const sent = recorded('post', `${API}/conversations`, () => HttpResponse.json(aConversationPage(), { status: 201 }));
    const { user, router, dialog } = await start();

    await user.type(within(dialog).getByRole('searchbox', { name: 'Find someone' }), 'bol{Enter}');
    await waitFor(() => expect(within(dialog).queryByRole('button', { name: 'Add Chidi Eze' })).not.toBeInTheDocument());
    await user.click(within(dialog).getByRole('button', { name: 'Add Bola Ade' }));
    expect(within(dialog).getByRole('button', { name: 'Remove Bola Ade' })).toBeInTheDocument();
    expect(within(dialog).queryByRole('textbox', { name: /Group name/ })).not.toBeInTheDocument();

    await user.type(within(dialog).getByRole('textbox', { name: 'Message' }), 'Hello Bola');
    await user.click(within(dialog).getByRole('button', { name: 'Send' }));

    await waitFor(() => expect(sent).toEqual([{ user_ids: [BOLA.id], title: null, body: 'Hello Bola' }]));
    await waitFor(() => expect(pathOf(router)).toBe(OPEN));
  });

  test('goes to a group, which may have a name', async () => {
    const sent = recorded('post', `${API}/conversations`, () => HttpResponse.json(aConversationPage(), { status: 201 }));
    const { user, dialog } = await start();

    await user.click(await within(dialog).findByRole('button', { name: 'Add Bola Ade' }));
    await user.click(within(dialog).getByRole('button', { name: 'Add Chidi Eze' }));
    await user.type(within(dialog).getByRole('textbox', { name: /Group name/ }), 'Outreach');
    await user.type(within(dialog).getByRole('textbox', { name: 'Message' }), 'Saturday?');
    await user.click(within(dialog).getByRole('button', { name: 'Send' }));

    await waitFor(() => expect(sent).toEqual([{ user_ids: [BOLA.id, CHIDI.id], title: 'Outreach', body: 'Saturday?' }]));
  });

  test('asks for someone and some words first, and shows the server’s reason', async () => {
    const { user, dialog } = await start();

    await user.click(within(dialog).getByRole('button', { name: 'Send' }));
    expect(await within(dialog).findByText('Choose who to message.')).toBeInTheDocument();
    expect(within(dialog).getByText('Write a message.')).toBeInTheDocument();

    server.use(
      http.post(`${API}/conversations`, () =>
        HttpResponse.json(
          { message: 'Invalid.', errors: { user_ids: ['You can only message people you can find here.'] } },
          { status: 422 },
        ),
      ),
    );
    await user.click(await within(dialog).findByRole('button', { name: 'Add Bola Ade' }));
    await user.type(within(dialog).getByRole('textbox', { name: 'Message' }), 'Hello');
    await user.click(within(dialog).getByRole('button', { name: 'Send' }));
    expect(await within(dialog).findByText('You can only message people you can find here.')).toBeInTheDocument();
  });

  test('says when nobody is found', async () => {
    const { user, dialog } = await start();

    await user.type(within(dialog).getByRole('searchbox', { name: 'Find someone' }), 'zed{Enter}');
    expect(await within(dialog).findByText('No one found.')).toBeInTheDocument();
  });
});
