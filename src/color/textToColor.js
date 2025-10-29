function hexToRgb (hex) {
  const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i
  hex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b)
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result
    ? {
        r: parseInt(result[1], 16) / 255,
        g: parseInt(result[2], 16) / 255,
        b: parseInt(result[3], 16) / 255
      }
    : null
}

if (figma.currentPage.selection.length === 0) {
  figma.notify('Please select one or more text layers with hex color codes.')
} else {
  let createdRects = []
  for (const node of figma.currentPage.selection) {
    if (node.type === 'TEXT') {
      const hexCode = node.characters.trim()
      const rgbColor = hexToRgb(hexCode)
      if (rgbColor) {
        const rect = figma.createRectangle()
        rect.resize(node.width, node.height)
        rect.fills = [
          {
            type: 'SOLID',
            color: rgbColor
          }
        ]
        rect.x = node.x
        rect.y = node.y
        createdRects.push(rect)
      }
    }
  }
  if (createdRects.length > 0) {
    const group = figma.group(createdRects, figma.currentPage)
    group.name = 'Color Swatches'
    figma.notify(`Created ${createdRects.length} color swatches!`)
  } else {
    figma.notify('No valid hex color codes found in selected text layers.')
  }
}
