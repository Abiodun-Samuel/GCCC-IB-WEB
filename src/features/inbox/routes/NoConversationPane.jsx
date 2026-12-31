import { MessagesSquare } from 'lucide-react';
import { PaneMessage } from '../components/PaneMessage';

/** The inbox's second pane before a conversation is chosen. */
export function NoConversationPane() {
  return (
    <PaneMessage icon={MessagesSquare} title="Choose a conversation">
      Only the people in a conversation can read it.
    </PaneMessage>
  );
}
