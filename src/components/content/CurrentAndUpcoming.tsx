import SessionListItem from "@/components/content/SessionListItem";
import { getCurrentAndFutureTerms } from "@/lib/prisma/term";

const CurrentAndUpcomingSessions = async () => {
  const sessions = await getCurrentAndFutureTerms();
  if (sessions.length === 0) {
    return <p>No current or upcoming sessions.</p>;
  }

  return (
    <div>
      {sessions.map((session) => (
        <SessionListItem key={session.id} term={session} />
      ))}
    </div>
  );
}

export default CurrentAndUpcomingSessions;