import { isSuperAdmin, runsChurch, seesAllPeople, useSession, worksWithPeople } from '@/app/session';
import { firstNameOf } from '@/lib/format/format';
import { LeaderHome } from '../components/LeaderHome';
import { MemberHome } from '../components/MemberHome';
import { PersonHome } from '../components/PersonHome';

/**
 * The home page (/dashboard, "Home" in the menu), by what the account may
 * do (ADR 0022): those who see everyone get the church's counts; the Glory
 * Team their units, and their follow-up list when they're in Follow-up; a
 * first timer or plain member their own details (phase B).
 */
export function StaffHomePage() {
  const { me } = useSession();
  const name = firstNameOf(me.account);

  if (!worksWithPeople(me) && me.access?.glory_team === false) {
    return (
      <PersonHome
        account={me.account}
        membership={me.access.membership}
        church={me.church}
        firstName={name}
      />
    );
  }

  return seesAllPeople(me) ? (
    <LeaderHome
      name={name}
      churchName={me.church.name}
      isAdmin={runsChurch(me)}
      isSuperAdmin={isSuperAdmin(me)}
      showToday={worksWithPeople(me)}
      units={me.account.units ?? []}
    />
  ) : (
    <MemberHome
      name={name}
      churchName={me.church.name}
      units={me.account.units ?? []}
      list={worksWithPeople(me) ? 'people' : 'none'}
      gloryTeam={me.access?.glory_team !== false}
    />
  );
}
