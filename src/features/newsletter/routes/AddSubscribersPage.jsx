import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { FormError } from '@/components/ui/FormError/FormError';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { useToast } from '@/components/ui/Toast/Toast';
import { EmailListField, useEmailList } from '@/features/messages';
import { useAddSubscribers } from '../api/useSubscribers';
import { addedWords } from '../utils/labels';
import { newsletterTab } from '../utils/paths';

const SUBSCRIBERS = newsletterTab('subscribers');

/**
 * Adding people to the newsletter (ADR 0067), one or a list, typed or from a
 * file, once an admin says each agreed to get it. Whoever unsubscribed
 * stays off it, and nobody is emailed about it.
 */
export function AddSubscribersPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const list = useEmailList();
  const add = useAddSubscribers();
  const [formError, setFormError] = useState(null);

  const submit = (event) => {
    event.preventDefault();
    setFormError(null);
    if (!list.check()) return;
    add.mutate(list.body, {
      onSuccess: (result) => {
        toast.success(addedWords(result));
        navigate(SUBSCRIBERS);
      },
      onError: (error) => {
        if (!list.refused(error)) setFormError(error);
      },
    });
  };

  return (
    <>
      <PageHeader
        title="Add subscribers"
        icon={UserPlus}
        back={{ to: SUBSCRIBERS, label: 'Subscribers' }}
        description="People who told you they’d like the newsletter. They aren’t emailed about it, and whoever unsubscribed before stays off the list."
      />
      <Card className="max-w-3xl">
        <form noValidate onSubmit={submit} className="flex flex-col gap-6">
          <FormError error={formError} />
          <EmailListField list={list} agreedTo="to get the newsletter" />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => navigate(SUBSCRIBERS)} disabled={add.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={add.isPending}>
              Add to the newsletter
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
