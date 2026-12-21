export function monthToGrid(monthData){

  const grid = []
  let index = 0

  for(let r=0;r<3;r++){

    const row = []

    for(let c=0;c<10;c++){

      if(index < monthData.length){
        row.push(monthData[index])
      }else{
        row.push(0)
      }

      index++
    }

    grid.push(row)
  }

  return grid
}