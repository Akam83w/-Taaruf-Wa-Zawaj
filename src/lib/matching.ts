export type Gender = 'male' | 'female'
export type Goal = 'marriage' | 'acquaintance'

export const IRAQ_GOVERNORATES = [
  'بغداد', 'نينوى', 'البصرة', 'أربيل', 'السليمانية', 'دهوك', 'كركوك',
  'الأنبار', 'ديالى', 'صلاح الدين', 'بابل', 'كربلاء', 'النجف', 'واسط',
  'ميسان', 'ذي قار', 'المثنى', 'القادسية',
]

export const CITIES = Array.from(new Set([
  ...IRAQ_GOVERNORATES,
  'الموصل', 'الحمدانية', 'تلعفر', 'سنجار', 'بعشيقة', 'بغداد الجديدة',
  'أبو غريب', 'المدائن', 'البصرة', 'الزبير', 'القرنة', 'أربيل', 'سوران',
  'دهوك', 'زاخو', 'عقرة', 'السليمانية', 'حلبجة', 'كركوك', 'الحويجة',
  'الرمادي', 'الفلوجة', 'حديثة', 'بعقوبة', 'خانقين', 'تكريت', 'سامراء',
  'الحلة', 'المسيب', 'كربلاء', 'النجف', 'الكوت', 'العمارة', 'الناصرية',
  'السماوة', 'الديوانية', 'مدينة عراقية أخرى',
]))

export const EDUCATION = ['ابتدائية', 'متوسطة', 'إعدادية', 'دبلوم', 'بكالوريوس', 'دراسات عليا']
export const INTERESTS = ['قراءة', 'رياضة', 'سفر', 'طبخ', 'تقنية', 'دين', 'فن', 'عائلة']
export const REPORT_REASONS = ['إساءة أو تحرش', 'حساب وهمي', 'طلب مال أو احتيال', 'محتوى غير لائق', 'سبب آخر']

export const GOAL_LABEL: Record<Goal, string> = { marriage: 'زواج', acquaintance: 'تعارف' }
export const GENDER_LABEL: Record<Gender, string> = { male: 'ذكر', female: 'أنثى' }

export function formatIQD(amount: number): string {
  return `${new Intl.NumberFormat('en-US').format(amount)} د.ع`
}