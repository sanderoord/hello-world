import { randomUUID } from 'node:crypto';

export interface LessonResource {
  id: string;
  label: string;
  type: 'video' | 'audio' | 'pdf' | 'image' | 'url';
  location: string;
}

export interface Lesson {
  id: string;
  title: string;
  description?: string;
  durationInMinutes?: number;
  resources: LessonResource[];
  isPublished: boolean;
}

export interface Chapter {
  id: string;
  title: string;
  summary?: string;
  lessons: Lesson[];
  gatedBy?: 'setup' | 'payment' | 'coach-approval';
}

export interface CourseContentSnapshot {
  chapters: Chapter[];
  totalLessons: number;
}

export class ChapterNotFoundError extends Error {}

export class LessonNotFoundError extends Error {}

export class CourseContentManager {
  private readonly chapters: Chapter[] = [];

  public addChapter(title: string, summary?: string): Chapter {
    const chapter: Chapter = {
      id: randomUUID(),
      title,
      summary,
      lessons: [],
    };
    this.chapters.push(chapter);
    return chapter;
  }

  public reorderChapters(fromIndex: number, toIndex: number) {
    if (!this.chapters[fromIndex]) {
      throw new ChapterNotFoundError(`Geen hoofdstuk op index ${fromIndex}`);
    }
    const [chapter] = this.chapters.splice(fromIndex, 1);
    this.chapters.splice(toIndex, 0, chapter);
  }

  public addLesson(chapterId: string, payload: Omit<Lesson, 'id' | 'resources' | 'isPublished'> & {
    resources?: LessonResource[];
  }): Lesson {
    const chapter = this.findChapter(chapterId);
    const lesson: Lesson = {
      id: randomUUID(),
      title: payload.title,
      description: payload.description,
      durationInMinutes: payload.durationInMinutes,
      isPublished: false,
      resources: payload.resources ?? [],
    };
    chapter.lessons.push(lesson);
    return lesson;
  }

  public updateLesson(chapterId: string, lessonId: string, patch: Partial<Lesson>): Lesson {
    const lesson = this.findLesson(chapterId, lessonId);
    Object.assign(lesson, patch);
    return lesson;
  }

  public attachResource(chapterId: string, lessonId: string, resource: LessonResource) {
    const lesson = this.findLesson(chapterId, lessonId);
    lesson.resources.push(resource);
  }

  public publishLesson(chapterId: string, lessonId: string) {
    const lesson = this.findLesson(chapterId, lessonId);
    lesson.isPublished = true;
  }

  public gateChapter(chapterId: string, gate: Chapter['gatedBy']) {
    const chapter = this.findChapter(chapterId);
    chapter.gatedBy = gate;
  }

  public getSnapshot(): CourseContentSnapshot {
    return {
      chapters: JSON.parse(JSON.stringify(this.chapters)),
      totalLessons: this.chapters.reduce((total, chapter) => total + chapter.lessons.length, 0),
    };
  }

  private findChapter(chapterId: string): Chapter {
    const chapter = this.chapters.find((item) => item.id === chapterId);
    if (!chapter) {
      throw new ChapterNotFoundError(`Hoofdstuk ${chapterId} niet gevonden`);
    }
    return chapter;
  }

  private findLesson(chapterId: string, lessonId: string): Lesson {
    const chapter = this.findChapter(chapterId);
    const lesson = chapter.lessons.find((item) => item.id === lessonId);
    if (!lesson) {
      throw new LessonNotFoundError(`Les ${lessonId} niet gevonden in hoofdstuk ${chapterId}`);
    }
    return lesson;
  }
}
