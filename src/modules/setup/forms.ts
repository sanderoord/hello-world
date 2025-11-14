import { CourseType, SetupWizardContext, WizardForm } from './types.js';

type ValidationErrors<Values> = Partial<Record<keyof Values & string, string>>;

const requiredMessage = 'Dit veld is verplicht.';

function validateRequired(value: string | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

function createValidationResult<Values>(errors: ValidationErrors<Values>) {
  const filteredEntries = Object.entries(errors).filter(([, value]) => Boolean(value));
  return {
    isValid: filteredEntries.length === 0,
    errors: Object.fromEntries(filteredEntries) as ValidationErrors<Values>,
  };
}

export type TypeSelectionValues = {
  courseType?: CourseType;
};

export const typeSelectionForm: WizardForm<TypeSelectionValues> = {
  fields: [
    {
      name: 'courseType',
      label: 'Type programma',
      type: 'select',
      required: true,
      options: [
        { label: 'Zelfstandig tempo', value: 'self-paced' },
        { label: 'Cohort', value: 'cohort' },
        { label: 'Workshop', value: 'workshop' },
      ],
      helperText: 'Bepaal de manier waarop deelnemers het programma doorlopen.',
    },
  ],
  getInitialValues: (context) => ({
    courseType: context.courseType,
  }),
  validate: (values) => {
    const errors: ValidationErrors<TypeSelectionValues> = {};
    if (!values.courseType) {
      errors.courseType = requiredMessage;
    }
    return createValidationResult(errors);
  },
  persist: (values, context) => ({
    ...context,
    courseType: values.courseType,
  }),
};

export type CourseBasicsValues = {
  courseName?: string;
  courseTagline?: string;
  targetAudience?: string;
};

export const courseBasicsForm: WizardForm<CourseBasicsValues> = {
  fields: [
    {
      name: 'courseName',
      label: 'Naam',
      required: true,
      placeholder: 'Voorbeeld: Product Strategy Sprint',
    },
    {
      name: 'courseTagline',
      label: 'Tagline',
      required: true,
      placeholder: 'Wat maakt het programma uniek?',
    },
    {
      name: 'targetAudience',
      label: 'Doelgroep',
      type: 'textarea',
      placeholder: 'Voor wie bouw je dit traject?',
    },
  ],
  getInitialValues: (context) => ({
    courseName: context.courseName,
    courseTagline: context.courseTagline,
    targetAudience: context.targetAudience,
  }),
  validate: (values) => {
    const errors: ValidationErrors<CourseBasicsValues> = {};
    if (!validateRequired(values.courseName)) {
      errors.courseName = requiredMessage;
    }
    if (!validateRequired(values.courseTagline)) {
      errors.courseTagline = requiredMessage;
    }
    return createValidationResult(errors);
  },
  persist: (values, context) => ({
    ...context,
    courseName: values.courseName?.trim(),
    courseTagline: values.courseTagline?.trim(),
    targetAudience: values.targetAudience?.trim(),
  }),
};

export type InstructorProfileValues = {
  instructorName?: string;
  instructorBio?: string;
  cadence?: 'weekly' | 'biweekly' | 'monthly';
};

export const instructorProfileForm: WizardForm<InstructorProfileValues> = {
  fields: [
    {
      name: 'instructorName',
      label: 'Begeleider',
      required: true,
      placeholder: 'Naam van de host of coach',
    },
    {
      name: 'instructorBio',
      label: 'Introductie',
      type: 'textarea',
      helperText: 'Korte bio die in de community zichtbaar wordt.',
    },
    {
      name: 'cadence',
      label: 'Ritme',
      type: 'select',
      options: [
        { label: 'Wekelijks', value: 'weekly' },
        { label: 'Tweewekelijks', value: 'biweekly' },
        { label: 'Maandelijks', value: 'monthly' },
      ],
    },
  ],
  getInitialValues: (context: SetupWizardContext) => ({
    instructorName: context.instructorName,
    instructorBio: context.instructorBio,
    cadence: context.cadence,
  }),
  validate: (values) => {
    const errors: ValidationErrors<InstructorProfileValues> = {};
    if (!validateRequired(values.instructorName)) {
      errors.instructorName = requiredMessage;
    }
    return createValidationResult(errors);
  },
  persist: (values, context) => ({
    ...context,
    instructorName: values.instructorName?.trim(),
    instructorBio: values.instructorBio?.trim(),
    cadence: values.cadence,
  }),
};

export type ScheduleValues = {
  startDate?: string;
  endDate?: string;
};

export const scheduleForm: WizardForm<ScheduleValues> = {
  fields: [
    {
      name: 'startDate',
      label: 'Startdatum',
      type: 'date',
      required: true,
    },
    {
      name: 'endDate',
      label: 'Einddatum',
      type: 'date',
    },
  ],
  getInitialValues: (context) => ({
    startDate: context.startDate,
    endDate: context.endDate,
  }),
  validate: (values) => {
    const errors: ValidationErrors<ScheduleValues> = {};
    if (!validateRequired(values.startDate)) {
      errors.startDate = requiredMessage;
    }
    if (values.startDate && values.endDate && values.endDate < values.startDate) {
      errors.endDate = 'De einddatum moet na de startdatum liggen.';
    }
    return createValidationResult(errors);
  },
  persist: (values, context) => ({
    ...context,
    startDate: values.startDate,
    endDate: values.endDate,
  }),
};
