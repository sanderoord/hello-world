import { randomUUID } from 'node:crypto';

export type UploadType = 'video' | 'audio' | 'pdf' | 'image' | 'zip';

export type UploadStatus = 'pending' | 'uploading' | 'failed' | 'completed' | 'cancelled';

export interface UploadTask {
  id: string;
  chapterId?: string;
  lessonId?: string;
  fileName: string;
  sizeInBytes: number;
  type: UploadType;
  status: UploadStatus;
  progress: number;
  url?: string;
  error?: string;
}

export interface StorageAdapter {
  upload(task: UploadTask, onProgress: (progress: number) => void): Promise<string>;
  cancel?(taskId: string): Promise<void>;
}

export class UploadComponent {
  private readonly queue: UploadTask[] = [];
  private activeTask?: UploadTask;

  constructor(private readonly adapter: StorageAdapter) {}

  public queueUpload(payload: Omit<UploadTask, 'id' | 'status' | 'progress'>): UploadTask {
    const task: UploadTask = {
      ...payload,
      id: randomUUID(),
      status: 'pending',
      progress: 0,
    };
    this.queue.push(task);
    void this.processNext();
    return task;
  }

  public getTasks(): UploadTask[] {
    return this.queue.map((task) => ({ ...task }));
  }

  public async cancel(taskId: string) {
    if (this.activeTask?.id === taskId && this.adapter.cancel) {
      await this.adapter.cancel(taskId);
    }
    const task = this.queue.find((item) => item.id === taskId);
    if (task) {
      task.status = 'cancelled';
      task.progress = 0;
    }
    if (this.activeTask?.id === taskId) {
      this.activeTask = undefined;
      void this.processNext();
    }
  }

  private async processNext() {
    if (this.activeTask) {
      return;
    }
    const nextTask = this.queue.find((task) => task.status === 'pending');
    if (!nextTask) {
      return;
    }
    this.activeTask = nextTask;
    nextTask.status = 'uploading';
    try {
      const url = await this.adapter.upload(nextTask, (progress) => {
        nextTask.progress = progress;
      });
      nextTask.status = 'completed';
      nextTask.progress = 1;
      nextTask.url = url;
    } catch (error) {
      nextTask.status = 'failed';
      nextTask.error = (error as Error).message;
    } finally {
      this.activeTask = undefined;
      void this.processNext();
    }
  }
}
