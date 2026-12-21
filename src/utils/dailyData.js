
export function getDailyData(calendar){

  const entries = Object.entries(calendar)

  entries.sort((a,b)=> Number(a[0]) - Number(b[0]))

  return entries.map(e => e[1])
}