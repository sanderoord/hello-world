import {
  SetupWizardContext,
  WizardSnapshot,
  WizardStep,
} from './types.js';
import {
  courseBasicsForm,
  instructorProfileForm,
  scheduleForm,
  typeSelectionForm,
} from './forms.js';

export class WizardValidationError extends Error {
  public readonly errors: Record<string, string>;

  constructor(message: string, errors: Record<string, string>) {
    super(message);
    this.name = 'WizardValidationError';
    this.errors = errors;
  }
}

export class SetupWizard {
  private readonly steps: WizardStep[];
  private currentIndex = 0;
  private context: SetupWizardContext;
  private readonly completedStepIds = new Set<string>();

  constructor(steps: WizardStep[], initialContext: SetupWizardContext = {}) {
    if (steps.length === 0) {
      throw new Error('Een wizard moet minstens één stap bevatten.');
    }
    this.steps = steps;
    this.context = initialContext;
  }

  public getCurrentStep(): WizardStep {
    return this.steps[this.currentIndex];
  }

  public getContext(): SetupWizardContext {
    return this.context;
  }

  public getSteps(): WizardStep[] {
    return [...this.steps];
  }

  public goToStep(stepId: string): WizardStep {
    const index = this.steps.findIndex((step) => step.id === stepId);
    if (index === -1) {
      throw new Error(`Onbekende stap: ${stepId}`);
    }
    const gatedStep = this.steps[index];
    const previousSteps = this.steps.slice(0, index);
    const incomplete = previousSteps.filter((step) => !this.completedStepIds.has(step.id));
    if (incomplete.length > 0) {
      throw new Error(
        `Stap ${stepId} is geblokkeerd tot de voorgaande stappen zijn afgerond: ${incomplete
          .map((step) => step.id)
          .join(', ')}`,
      );
    }
    this.currentIndex = index;
    return gatedStep;
  }

  public submitCurrentStep(values: unknown): SetupWizardContext {
    const step = this.getCurrentStep();
    const validation = step.form.validate(values as never, this.context);
    if (!validation.isValid) {
      throw new WizardValidationError('Formulier is ongeldig', validation.errors as Record<string, string>);
    }
    this.context = step.form.persist(values as never, this.context);
    this.completedStepIds.add(step.id);
    if (this.currentIndex < this.steps.length - 1) {
      this.currentIndex += 1;
    }
    return this.context;
  }

  public isComplete(): boolean {
    return this.steps.every((step) => step.isComplete(this.context));
  }

  public getSnapshot(): WizardSnapshot {
    return {
      currentStepId: this.getCurrentStep().id,
      context: this.context,
      completedSteps: Array.from(this.completedStepIds),
    };
  }
}

export function createDefaultSetupWizard(initialContext: SetupWizardContext = {}) {
  const steps: WizardStep[] = [
    {
      id: 'type',
      title: 'Kies een format',
      description: 'Bepaal het onderwijstype zodat we de rest van de setup kunnen afstemmen.',
      form: typeSelectionForm,
      isComplete: (context) => Boolean(context.courseType),
    },
    {
      id: 'basics',
      title: 'Basisgegevens',
      description: 'Vul naam, tagline en doelgroep in.',
      form: courseBasicsForm,
      isComplete: (context) => Boolean(context.courseName && context.courseTagline),
    },
    {
      id: 'instructor',
      title: 'Host & ritme',
      description: 'Introduceer jezelf en geef een cadans op.',
      form: instructorProfileForm,
      isComplete: (context) => Boolean(context.instructorName),
    },
    {
      id: 'schedule',
      title: 'Planning',
      description: 'Optionele start- en einddatum voor cohort-programma’s.',
      form: scheduleForm,
      isComplete: (context) => Boolean(context.startDate),
    },
  ];

  return new SetupWizard(steps, initialContext);
}
