export type Gender = 'male' | 'female'
export type Goal = 'marriage' | 'acquaintance'

export const CITIES = [
  'الموصل',
  'بغداد',
  'أربيل',
  'دهوك',
  'كركوك',
  'السليمانية',
  'البصرة',
  'النجف',
  'كربلاء',
  'مدينة عراقية أخرى',
]

export const EDUCATION = [
  'ابتدائية',
  'متوسطة',
  'إعدادية',
  'دبلوم',
  'بكالوريوس',
  'دراسات عليا',
]

export const INTERESTS = [
  'قراءة',
  'رياضة',
  'سفر',
  'طبخ',
  'تقنية',
  'دين',
  'فن',
  'عائلة',
]

export const REPORT_REASONS = [
  'إساءة أو تحرش',
  'حساب وهمي',
  'طلب مال أو احتيال',
  'محتوى غير لائق',
  'سبب آخر',
]

export const GOAL_LABEL: Record<Goal, string> = {
  marriage: 'زواج',
  acquaintance: 'تعارف',
}

export const GENDER_LABEL: Record<Gender, string> = {
  male: 'ذكر',
  female: 'أنثى',
}

export function formatIQD(amount: number): string {
  return `${new Intl.NumberFormat('en-US').format(amount)} د.ع`
}
