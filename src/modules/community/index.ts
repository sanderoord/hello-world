export interface CommunityGate {
  requiredSetupSteps?: string[];
  requiresActiveSubscription?: boolean;
  requiresPublishedCourse?: boolean;
}

export interface MemberContext {
  completedSetupSteps: string[];
  hasActiveSubscription: boolean;
  coursePublished: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  startsAt: string;
  endsAt?: string;
  url?: string;
}

export interface CalendarAdapter {
  pushEvent(event: CalendarEvent): Promise<void>;
  removeEvent(eventId: string): Promise<void>;
}

export class CommunitySection {
  private events: CalendarEvent[] = [];

  constructor(
    public readonly id: string,
    public readonly title: string,
    private readonly gate: CommunityGate,
    private readonly calendar?: CalendarAdapter,
  ) {}

  public canAccess(member: MemberContext): boolean {
    if (this.gate.requiresPublishedCourse && !member.coursePublished) {
      return false;
    }
    if (this.gate.requiresActiveSubscription && !member.hasActiveSubscription) {
      return false;
    }
    if (this.gate.requiredSetupSteps) {
      const missing = this.gate.requiredSetupSteps.filter(
        (step) => !member.completedSetupSteps.includes(step),
      );
      if (missing.length > 0) {
        return false;
      }
    }
    return true;
  }

  public async linkEvent(event: CalendarEvent) {
    this.events.push(event);
    if (this.calendar) {
      await this.calendar.pushEvent(event);
    }
  }

  public async unlinkEvent(eventId: string) {
    this.events = this.events.filter((event) => event.id !== eventId);
    if (this.calendar) {
      await this.calendar.removeEvent(eventId);
    }
  }

  public listEvents() {
    return [...this.events];
  }
}

export class CommunityModule {
  private readonly sections = new Map<string, CommunitySection>();

  public registerSection(section: CommunitySection) {
    this.sections.set(section.id, section);
  }

  public canMemberAccess(sectionId: string, member: MemberContext): boolean {
    const section = this.sections.get(sectionId);
    if (!section) {
      throw new Error(`Onbekende community sectie: ${sectionId}`);
    }
    return section.canAccess(member);
  }

  public async syncSectionEvents(sectionId: string, events: CalendarEvent[]) {
    const section = this.sections.get(sectionId);
    if (!section) {
      throw new Error(`Onbekende community sectie: ${sectionId}`);
    }
    const existing = section.listEvents();
    await Promise.all(existing.map((event) => section.unlinkEvent(event.id)));
    for (const event of events) {
      await section.linkEvent(event);
    }
  }
}
