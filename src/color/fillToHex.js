let selection = figma.currentPage.selection;

function rgbToHex (r, g, b) {
    const toHex = (value) => Math.round(value * 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

if (selection.length === 0) {
    figma.notify('Please select one or more shapes with fills.')
} else {
    let hexCodes = [];
    for (const node of selection) {
        if (node.type === 'RECTANGLE' || node.type === 'ELLIPSE' || node.type === 'VECTOR') {
            if (node.fills && node.fills.length > 0) {
                const fill = node.fills[0];
                if (fill.type === 'SOLID') {
                    const hexCode = rgbToHex(fill.color.r, fill.color.g, fill.color.b);
                    hexCodes.push(hexCode);
                }
            }
        }
    }
    let createdTexts = [];
    for (const hexCode of hexCodes) {
        const text = figma.createText();
        text.characters = hexCode;
        text.fontSize = 12;
        text.fontName = { family: 'Inter', style: 'Regular' };
        text.fill = { r: 1, g: 1, b: 1 };
        text.x = node.x;
        text.y = node.y;
        createdTexts.push(text);
    }
    if (createdTexts.length > 0) {
        const group = figma.group(createdTexts, figma.currentPage)
        group.name = 'Hex Codes'
        figma.notify(`Created ${createdTexts.length} hex codes!`)
    } else {
        figma.notify('No valid hex color codes found in selected shapes.')
    }
}