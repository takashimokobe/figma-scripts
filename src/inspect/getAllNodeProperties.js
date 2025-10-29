function getAllMethodNames (obj) {
  let methods = new Set()
  while ((obj = Reflect.getPrototypeOf(obj))) {
    let keys = Reflect.ownKeys(obj)
    keys.forEach(k => methods.add(k))
  }
  return methods
}
let selection = figma.currentPage.selection
let keys = getAllMethodNames(selection[0])
class forKeys {}

let classKeys = getAllMethodNames(new forKeys())
let newKeys = [...keys].filter(key => !classKeys.has(key))
let newSelection = newKeys.reduce((obj, key) => {
  return {
    ...obj,
    [key]: selection[0][key]
  }
}, {})
console.log(newSelection)
