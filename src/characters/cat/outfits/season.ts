export type WardrobeSeason = 'newYear' | 'moonFestival' | 'winter'

export function wardrobeSeason(date = new Date()): WardrobeSeason | undefined {
  const month = date.getMonth() + 1
  const day = date.getDate()
  if ((month === 12 && day >= 15) || (month === 1 && day <= 5)) return 'winter'

  try {
    // 不指定时区，农历与公历都按设备本地日期判断。部分运行时会静默回退到公历。
    const calendar = new Intl.DateTimeFormat('en-US', {
      calendar: 'chinese',
      numberingSystem: 'latn',
      month: 'numeric',
      day: 'numeric',
    })
    if (calendar.resolvedOptions().calendar !== 'chinese') return
    const parts = calendar.formatToParts(date)
    // 闰月的数字带有 bis 后缀，只接受完整数字，避免将闰八月也算作中秋。
    const lunarMonth = Number(parts.find((part) => part.type === 'month')?.value)
    const lunarDay = Number(parts.find((part) => part.type === 'day')?.value)
    if ((lunarMonth === 12 && lunarDay >= 23) || (lunarMonth === 1 && lunarDay <= 10)) return 'newYear'
    if (lunarMonth === 8 && lunarDay >= 8 && lunarDay <= 22) return 'moonFestival'
  } catch {
    // 缺少农历数据时仍可显示公历冬日推荐。
    return
  }
}
