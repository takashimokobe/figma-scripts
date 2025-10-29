function resolveVariableValue(variable) {
  const collection = figma.variables.getVariableCollectionById(variable.variableCollectionId);
  const modeId = collection?.modes[0]?.modeId;
  let value = modeId ? variable.valuesByMode[modeId] : null;

  if (value && typeof value === 'object' && value.type === 'VARIABLE_ALIAS' && value.id) {
    const aliasedVariable = figma.variables.getVariableById(value.id);
    if (aliasedVariable) {
      return resolveVariableValue(aliasedVariable);
    }
  }
  return value;
}

function rgbToHex (r, g, b, a = 1) {
  const toHex = (value) => Math.round(value * 255).toString(16).padStart(2, '0');
  const hex = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  return a < 1 ? `${hex}${toHex(a)}` : hex;
}

function getAllBoundVariables(node) {
  const variableMap = new Map();
  if (!node.boundVariables) {
    return variableMap;
  }
  for (const [property, binding] of Object.entries(node.boundVariables)) {
    if (Array.isArray(binding)) {
      binding.forEach(item => {
        if (item?.id) {
          if (!variableMap.has(item.id)) {
            variableMap.set(item.id, []);
          }
          variableMap.get(item.id).push(property);
        }
      });
    } else if (binding?.id) {
      if (!variableMap.has(binding.id)) {
        variableMap.set(binding.id, []);
      }
      variableMap.get(binding.id).push(property);
    }
  }
  
  return variableMap;
}

function findTextNodeByName(node, name) {
  if (node.type === 'TEXT' && node.name === name) {
    return node;
  }
  if ('children' in node) {
    for (const child of node.children) {
      const found = findTextNodeByName(child, name);
      if (found) return found;
    }
  }
  return null;
}

function getAllNodesWithVariables(node, results = []) {
  const variableMap = getAllBoundVariables(node);
  if (variableMap.size > 0) {
    results.push({ node, variableMap });
  }
  
  if ('children' in node) {
    for (const child of node.children) {
      getAllNodesWithVariables(child, results);
    }
  }
  
  return results;
}

const selection = figma.currentPage.selection;

if (selection.length === 0) {
  console.log('No selection');
} else {
  const node = selection[0];
  const nodesWithVariables = getAllNodesWithVariables(node);
  
  if (nodesWithVariables.length === 0) {
    console.log('No variables bound to this node or its children');
  } else {
    console.log(`Found ${nodesWithVariables.length} node(s) with variables:`);
    
    const templateComponent = figma.root.findOne(n => n.key === '6d6b2843ef4b36cadf890ddd286728c6c01566ff');
    
    if (!templateComponent || templateComponent.type !== 'COMPONENT') {
      console.log('Template component not found');
      return;
    }
    
    const mainFrame = figma.createFrame();
    mainFrame.layoutMode = 'VERTICAL';
    mainFrame.itemSpacing = 16;
    mainFrame.counterAxisSizingMode = 'AUTO';
    mainFrame.primaryAxisSizingMode = 'AUTO';
    mainFrame.name = '  ';
    mainFrame.fills = [];
    
    nodesWithVariables.forEach(({ node: targetNode, variableMap }) => {
      const sectionFrame = figma.createFrame();
      sectionFrame.layoutMode = 'VERTICAL';
      sectionFrame.itemSpacing = 4;
      sectionFrame.counterAxisSizingMode = 'AUTO';
      sectionFrame.primaryAxisSizingMode = 'AUTO';
      sectionFrame.name = targetNode.name;
      sectionFrame.fills = [];
      
      const labelText = figma.createText();
      figma.loadFontAsync({ family: "Inter", style: "Medium" }).then(() => {
        labelText.fontName = { family: "Inter", style: "Medium" };
        labelText.characters = targetNode.name;
        labelText.fontSize = 12;
      });
      
      sectionFrame.appendChild(labelText);
      
      variableMap.forEach((properties, id) => {
        const variable = figma.variables.getVariableById(id);
        if (variable) {
          let resolvedValue = resolveVariableValue(variable);
          if(variable.resolvedType === 'COLOR') {
            const hex = rgbToHex(resolvedValue.r, resolvedValue.g, resolvedValue.b, resolvedValue.a);
            resolvedValue = hex;
          } else if(variable.resolvedType === 'FLOAT') {
            resolvedValue = Math.round(resolvedValue * 100) / 100;
          }
          
          const output = {
            name: variable.name,
            type: variable.resolvedType,
            value: resolvedValue,
            appliedTo: properties,
            layer: targetNode.name
          };
          
          if (variable.description) {
            output.description = variable.description;
          }
          
          const codeSyntax = {};
          if (variable.codeSyntax['WEB']) codeSyntax.web = variable.codeSyntax['WEB'];
          if (variable.codeSyntax['IOS']) codeSyntax.iOS = variable.codeSyntax['IOS'];
          if (variable.codeSyntax['ANDROID']) codeSyntax.android = variable.codeSyntax['ANDROID'];
          
          if (Object.keys(codeSyntax).length > 0) {
            output.codeSyntax = codeSyntax;
          }
          console.log(output);
          
          const instance = templateComponent.createInstance();
          const tokenText = findTextNodeByName(instance, '__token');
          const propertyText = findTextNodeByName(instance, '__property');
          const valueText = findTextNodeByName(instance, '__value');
          
          if (tokenText) {
            figma.loadFontAsync(tokenText.fontName).then(() => {
              tokenText.characters = variable.name;
            });
          }
          
          if (propertyText) {
            figma.loadFontAsync(propertyText.fontName).then(() => {
              propertyText.characters = properties.join(', ');
            });
          }
          
          if (valueText) {
            figma.loadFontAsync(valueText.fontName).then(() => {
              valueText.characters = String(resolvedValue);
            });
          }
          
          sectionFrame.appendChild(instance);
        }
      });
      
      mainFrame.appendChild(sectionFrame);
    });
    
    mainFrame.x = node.x;
    mainFrame.y = node.y + node.height + 20;
    
    figma.currentPage.appendChild(mainFrame);
    figma.currentPage.selection = [mainFrame];
    figma.viewport.scrollAndZoomIntoView([mainFrame]);
  }
}