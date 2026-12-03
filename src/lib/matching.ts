export type Gender = 'male' | 'female'
export type Goal = 'marriage' | 'acquaintance'

export const IRAQ_GOVERNORATES = [
  'بغداد', 'نينوى', 'البصرة', 'أربيل', 'السليمانية', 'دهوك', 'كركوك',
  'الأنبار', 'ديالى', 'صلاح الدين', 'بابل', 'كربلاء', 'النجف', 'واسط',
  'ميسان', 'ذي قار', 'المثنى', 'القادسية',
]

export const CITIES = IRAQ_GOVERNORATES
export const IRAQ_CITIES = [...new Set([
  ...IRAQ_GOVERNORATES,
  'الموصل','تلعفر','سنجار','الحمدانية','بعشيقة','بغداد الجديدة','أبو غريب','المدائن',
  'الزبير','القرنة','أربيل','سوران','زاخو','عقرة','حلبجة','الحويجة','الرمادي','الفلوجة',
  'حديثة','بعقوبة','خانقين','تكريت','سامراء','الحلة','المسيب','الكوت','العمارة',
  'الناصرية','السماوة','الديوانية',
]) ]

const CITY_TO_GOVERNORATE: Record<string, string> = {
  'الموصل': 'نينوى', 'الحمدانية': 'نينوى', 'تلعفر': 'نينوى', 'سنجار': 'نينوى', 'بعشيقة': 'نينوى',
  'بغداد الجديدة': 'بغداد', 'أبو غريب': 'بغداد', 'المدائن': 'بغداد',
  'الزبير': 'البصرة', 'القرنة': 'البصرة', 'سوران': 'أربيل',
  'زاخو': 'دهوك', 'عقرة': 'دهوك', 'حلبجة': 'السليمانية', 'الحويجة': 'كركوك',
  'الرمادي': 'الأنبار', 'الفلوجة': 'الأنبار', 'حديثة': 'الأنبار',
  'بعقوبة': 'ديالى', 'خانقين': 'ديالى', 'تكريت': 'صلاح الدين', 'سامراء': 'صلاح الدين',
  'الحلة': 'بابل', 'المسيب': 'بابل', 'الكوت': 'واسط', 'العمارة': 'ميسان',
  'الناصرية': 'ذي قار', 'السماوة': 'المثنى', 'الديوانية': 'القادسية',
}
export function cityToGovernorate(value?: string | null): string {
  if (!value) return ''
  return CITY_TO_GOVERNORATE[value] || (IRAQ_GOVERNORATES.includes(value) ? value : '')
}

export const EDUCATION = ['ابتدائية', 'متوسطة', 'إعدادية', 'دبلوم', 'بكالوريوس', 'دراسات عليا']
export const INTERESTS = ['قراءة', 'رياضة', 'سفر', 'طبخ', 'تقنية', 'دين', 'فن', 'عائلة']
export const REPORT_REASONS = ['إساءة أو تحرش', 'حساب وهمي', 'طلب مال أو احتيال', 'محتوى غير لائق', 'سبب آخر']

export const GOAL_LABEL: Record<Goal, string> = { marriage: 'زواج', acquaintance: 'تعارف' }
export const GENDER_LABEL: Record<Gender, string> = { male: 'ذكر', female: 'أنثى' }

export function formatIQD(amount: number): string {
  return `${new Intl.NumberFormat('en-US').format(amount)} د.ع`
}