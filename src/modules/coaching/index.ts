export interface CoachingGate {
  requiresSubscription?: boolean;
  requiresLessons?: string[];
  requiresCoachApproval?: boolean;
}

export interface CoachingClientContext {
  hasSubscription: boolean;
  completedLessonIds: string[];
  approvedByCoach: boolean;
}

export interface CoachingSession {
  id: string;
  clientId: string;
  coachId: string;
  startsAt: string;
  endsAt: string;
  calendarEventId?: string;
}

export interface CalendarIntegration {
  schedule(event: Omit<CoachingSession, 'calendarEventId'>): Promise<string>;
  cancel(eventId: string): Promise<void>;
}

export class CoachingScheduler {
  private sessions: CoachingSession[] = [];

  constructor(private readonly gate: CoachingGate, private readonly calendar: CalendarIntegration) {}

  public async book(client: CoachingClientContext, session: Omit<CoachingSession, 'calendarEventId'>) {
    if (!this.canAccess(client)) {
      throw new Error('Cliënt heeft geen toegang tot coaching.');
    }
    const calendarEventId = await this.calendar.schedule(session);
    const fullSession: CoachingSession = { ...session, calendarEventId };
    this.sessions.push(fullSession);
    return fullSession;
  }

  public async cancel(sessionId: string) {
    const session = this.sessions.find((item) => item.id === sessionId);
    if (!session) {
      throw new Error(`Onbekende sessie ${sessionId}`);
    }
    if (session.calendarEventId) {
      await this.calendar.cancel(session.calendarEventId);
    }
    this.sessions = this.sessions.filter((item) => item.id !== sessionId);
  }

  public canAccess(client: CoachingClientContext): boolean {
    if (this.gate.requiresSubscription && !client.hasSubscription) {
      return false;
    }
    if (this.gate.requiresCoachApproval && !client.approvedByCoach) {
      return false;
    }
    if (this.gate.requiresLessons) {
      const missing = this.gate.requiresLessons.filter(
        (lessonId) => !client.completedLessonIds.includes(lessonId),
      );
      if (missing.length > 0) {
        return false;
      }
    }
    return true;
  }

  public getSessionsForClient(clientId: string) {
    return this.sessions.filter((session) => session.clientId === clientId);
  }
}
