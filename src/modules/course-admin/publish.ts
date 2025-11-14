export type PublishStatus = 'draft' | 'in-review' | 'scheduled' | 'published';

export interface CourseChecklist {
  hasOutline: boolean;
  hasUploads: boolean;
  hasCommunityWelcome: boolean;
  paymentConfigured: boolean;
}

export interface CourseMeta {
  id: string;
  title: string;
  status: PublishStatus;
  checklist: CourseChecklist;
  desiredPublishDate?: string;
}

export interface CourseRepository {
  save(course: CourseMeta): Promise<void>;
  get(courseId: string): Promise<CourseMeta>;
}

export interface StatusReport {
  status: PublishStatus;
  blockers: string[];
  warnings: string[];
}

export class CourseStatusChecker {
  public evaluate(course: CourseMeta): StatusReport {
    const blockers: string[] = [];
    const warnings: string[] = [];

    if (!course.checklist.hasOutline) {
      blockers.push('Voeg minstens één hoofdstuk met lessen toe.');
    }
    if (!course.checklist.hasUploads) {
      warnings.push('Upload ondersteunend materiaal voor de lessen.');
    }
    if (!course.checklist.paymentConfigured) {
      blockers.push('Configureer een betaalmethode in de instellingen.');
    }
    if (!course.checklist.hasCommunityWelcome) {
      warnings.push('Schrijf een welkomstbericht voor de community.');
    }

    return {
      status: blockers.length ? 'draft' : course.status,
      blockers,
      warnings,
    };
  }
}

export class PublishFlow {
  constructor(
    private readonly repository: CourseRepository,
    private readonly checker: CourseStatusChecker = new CourseStatusChecker(),
  ) {}

  public async requestReview(courseId: string) {
    const course = await this.repository.get(courseId);
    const report = this.checker.evaluate(course);
    if (report.blockers.length > 0) {
      throw new Error(`Kan geen review aanvragen: ${report.blockers.join(' | ')}`);
    }
    course.status = 'in-review';
    await this.repository.save(course);
    return report;
  }

  public async schedule(courseId: string, publishDate: string) {
    const course = await this.repository.get(courseId);
    if (course.status !== 'in-review') {
      throw new Error('Alleen courses in review kunnen worden ingepland.');
    }
    const report = this.checker.evaluate(course);
    if (report.blockers.length > 0) {
      throw new Error(`Blokkerende issues: ${report.blockers.join(', ')}`);
    }
    course.status = 'scheduled';
    course.desiredPublishDate = publishDate;
    await this.repository.save(course);
    return course;
  }

  public async publish(courseId: string) {
    const course = await this.repository.get(courseId);
    if (course.status !== 'scheduled' && course.status !== 'in-review') {
      throw new Error('Een course moet minimaal gepland of in review zijn.');
    }
    const report = this.checker.evaluate(course);
    if (report.blockers.length > 0) {
      throw new Error(`Publicatie geblokkeerd: ${report.blockers.join(', ')}`);
    }
    course.status = 'published';
    await this.repository.save(course);
    return course;
  }
}
