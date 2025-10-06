import { app } from "../../../scripts/app.js";

// Implementation of infinite input slots functionality
// Reference to Use Everywhere implementation approach

// Helper function to get type from link info
function getType(node, link_info) {
  let type = null;
  if (link_info) {
    // Try to get the type from the origin node's output slot
    const originNode = app.graph.getNodeById(link_info.origin_id);
    if (originNode && originNode.outputs && originNode.outputs[link_info.origin_slot]) {
      type = originNode.outputs[link_info.origin_slot].type;
    }
  }
  return type || "*";
}

// Function to analyze the return statement in the code
function analyzeReturnTypes(code) {
  try {
    // Simple analysis - in reality, this would be more complex
    // This is just a basic example that looks for return statements
    const returnMatches = code.match(/return\s+(.+)/);
    if (returnMatches && returnMatches[1]) {
      const returnValue = returnMatches[1].trim();

      // Check if it's a tuple or list
      if (returnValue.startsWith('(') && returnValue.endsWith(')')) {
        // Tuple
        const content = returnValue.slice(1, -1);
        const items = content.split(',').filter(item => item.trim() !== '');
        return {
          count: items.length,
          types: items.map(() => "*") // Default to wildcard type
        };
      } else if (returnValue.startsWith('[') && returnValue.endsWith(']')) {
        // List
        const content = returnValue.slice(1, -1);
        const items = content.split(',').filter(item => item.trim() !== '');
        return {
          count: items.length,
          types: items.map(() => "*") // Default to wildcard type
        };
      } else {
        // Single value
        return {
          count: 1,
          types: ["*"]
        };
      }
    }
    // Default to single output if no return statement found
    return {
      count: 1,
      types: ["*"]
    };
  } catch (e) {
    console.error("Error analyzing return types:", e);
    // Default to single output if analysis fails
    return {
      count: 1,
      types: ["*"]
    };
  }
}

app.registerExtension({
  name: "comfyui.logic.code.infiniteInputs",

  async beforeRegisterNodeDef(nodeType, nodeData, app) {
    // Check if this is the node we want to add infinite inputs functionality to
    if (nodeData.name === "CodeNode" || nodeType.comfyClass === 'CodeNode') { // Assuming node name is CodeNode
      const onConnectionsChange = nodeType.prototype.onConnectionsChange;
      nodeType.prototype.onConnectionsChange = function (side, slot, connect, link_info, output) {
        // side == 1 means input port
        if (side === 1) {
          // Handle connection changes
          if (connect) {
            // When there is a connection, set the input type
            if (link_info) {
              const type = getType(this, link_info);

              this.inputs[slot].label = type;
              this.inputs[slot].type = type;
            }
          } else {
            // When disconnected, reset to wildcard type
            this.inputs[slot].label = "anything";
            this.inputs[slot].type = "*";
          }

          // Ensure there is an empty input slot
          fixInputs(this);
        }

        // Call the original onConnectionsChange method
        onConnectionsChange?.apply(this, arguments);
      };

      // Initialize properties when node is created
      const onNodeCreated = nodeType.prototype.onNodeCreated;
      nodeType.prototype.onNodeCreated = function () {
        const r = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;

        // Initialize node properties
        if (!this.properties) {
          this.properties = {};
        }

        if (!this.properties.logic_properties) {
          this.properties.logic_properties = {
            next_input_index: 10 // Initial index
          };
        }

        // Add the first input
        if (!this.inputs || this.inputs.length === 0) {
          this.addInput("anything", "*", { label: "anything" });
        }

        return r;
      };

      // Add Analyze button to the node
      const origGetExtraMenuOptions = nodeType.prototype.getExtraMenuOptions;
      nodeType.prototype.getExtraMenuOptions = function (_, options) {
        // Call the original getExtraMenuOptions if it exists
        const r = origGetExtraMenuOptions ? origGetExtraMenuOptions.apply(this, arguments) : undefined;

        options.unshift({
          content: "Analyze Return Types",
          callback: () => {
            analyzeAndSetOutputs(this);
          }
        });

        return r;
      };

      
    }
  },

  async nodeCreated(node) {
    // Post-processing after node creation
    if (node.type === "CodeNode" || node.comfyClass === 'CodeNode') { // Same assumption for node type name
      console.info("Node created:", node);
      // Ensure at least one empty input when created
      setTimeout(() => {
        console.info("Ensuring at least one empty input when created");
        fixInputs(node);
      }, 100);

      // Add blur event listener to code widget
      setTimeout(() => {
        console.info("Adding blur event listener to code widget", node.widgets);
        const codeWidget = node.widgets?.find(w => w.name === "code");
        if (codeWidget) {
          console.info("Adding blur event listener to code widget");
          // Store original callback
          const originalCallback = codeWidget.callback;

          // Override callback to detect when value changes (blur event)
          codeWidget.callback = function (value) {
            // Call original callback if it exists
            if (originalCallback) {
              originalCallback.apply(this, arguments);
            }

            analyzeAndSetOutputs(node);
          };
        }
      }, 500); // Delay to ensure widgets are created
    }
  }
});

// Function to analyze code and set outputs
function analyzeAndSetOutputs(node) {
  const codeWidget = node.widgets.find(w => w.name === "code");
  if (!codeWidget) {
    alert("No code widget found");
    return;
  }

  const code = codeWidget.value;
  const analysis = analyzeReturnTypes(code);

  // Store the analysis in node properties
  if (!node.properties) {
    node.properties = {};
  }
  node.properties.returnAnalysis = analysis;

  // Update the node's output configuration
  updateNodeOutputs(node, analysis);

  // Refresh the canvas
  app.graph.setDirtyCanvas(true, true);
}

// Function to update node outputs based on analysis
function updateNodeOutputs(node, analysis) {
  // Update or add outputs based on analysis without removing existing ones
  for (let i = 0; i < analysis.count; i++) {
    const type = analysis.types[i] || "*";
    const name = `result${i + 1}`;
    
    if (i < node.outputs?.length) {
      // Update existing output
      node.outputs[i].name = name;
      node.outputs[i].type = type;
    } else {
      // Add new output
      node.addOutput(name, type);
    }
  }
  
  // Remove extra outputs if the new count is less than existing outputs
  while (node.outputs && node.outputs.length > analysis.count) {
    node.removeOutput(node.outputs.length - 1);
  }

  console.log(`Updated node with ${analysis.count} outputs`);
}

// Ensure the node always has one empty input slot
function fixInputs(node) {
  // Check if there are unconnected input slots, excluding STRING type "code" widgets
  const emptyInputs = node.inputs?.filter(input => !input.link && input.type !== "STRING") || [];

  // If there are no empty input slots, add a new one
  if (emptyInputs.length === 0) {
    addNewInput(node);
  }
  // If there are more than one empty input slots, remove the excess
  else if (emptyInputs.length > 1) {
    // Keep the first empty input, remove the rest
    let removed = 0;
    for (let i = node.inputs.length - 1; i >= 0; i--) {
      if (!node.inputs[i].link && node.inputs[i].type === "*" && node.inputs[i].name !== "code") {
        if (removed > 0) { // Keep one empty input, remove others
          node.removeInput(i);
        }
        removed++;
      }
    }
  }
}

// Add new input slot
function addNewInput(node) {
  try {
    // Update the next input index
    if (!node.properties.logic_properties) {
      node.properties.logic_properties = { next_input_index: 10 };
    }

    node.properties.logic_properties.next_input_index =
      (node.properties.logic_properties.next_input_index || 10) + 1;

    // Add the new input slot
    node.addInput(
      `anything${node.properties.logic_properties.next_input_index}`,
      "*",
      { label: "anything" }
    );

    return true;
  } catch (e) {
    console.error("Error adding new input:", e);
    return false;
  }
}