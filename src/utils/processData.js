export function groupIntoQuarters(calendar) {

  const quarters = [0,0,0,0]

  Object.entries(calendar).forEach(([timestamp,count]) => {

    const date = new Date(Number(timestamp)*1000)
    const month = date.getMonth()

    const q = Math.floor(month/3)

    quarters[q] += count
  })

  return quarters
}