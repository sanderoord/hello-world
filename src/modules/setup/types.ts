export type CourseType = 'self-paced' | 'cohort' | 'workshop';

export interface SetupWizardContext {
  courseType?: CourseType;
  courseName?: string;
  courseTagline?: string;
  targetAudience?: string;
  instructorName?: string;
  instructorBio?: string;
  startDate?: string;
  endDate?: string;
  cadence?: 'weekly' | 'biweekly' | 'monthly';
}

export interface WizardStep<Values = unknown> {
  id: string;
  title: string;
  description: string;
  form: WizardForm<Values>;
  isComplete(context: SetupWizardContext): boolean;
}

export interface WizardForm<Values = unknown> {
  fields: Array<FormField<Values>>;
  getInitialValues(context: SetupWizardContext): Values;
  validate(values: Values, context: SetupWizardContext): FormValidationResult<Values>;
  persist(values: Values, context: SetupWizardContext): SetupWizardContext;
}

export interface FormField<Values> {
  name: keyof Values & string;
  label: string;
  placeholder?: string;
  helperText?: string;
  type?: 'text' | 'textarea' | 'select' | 'date';
  options?: Array<{ label: string; value: string }>;
  required?: boolean;
}

export type FormValidationResult<Values> = {
  isValid: boolean;
  errors: Partial<Record<keyof Values & string, string>>;
};

export interface WizardSnapshot {
  currentStepId: string;
  context: SetupWizardContext;
  completedSteps: string[];
}
