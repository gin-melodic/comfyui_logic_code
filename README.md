# ComfyUI Logic Code Node

A custom node for ComfyUI that allows you to write and execute Python code within your ComfyUI workflows. This node provides flexible logic control capabilities, enabling more complex and dynamic workflows.

## Features

- Execute custom Python code within ComfyUI
- Dynamic input/output handling
- Safe code execution environment
- Support for multiple return values
- Integration with ComfyUI's visual programming interface

## Installation

1. Navigate to your ComfyUI installation directory
2. Go to the `custom_nodes` folder
3. Clone this repository:
   ```
   git clone https://github.com/gin-melodic/comfyui_logic_code.git
   ```
4. Restart ComfyUI

## Usage

### Basic Operation

1. Add the "Logic Code Node" to your workflow
2. Write Python code in the code editor following this pattern:
   ```python
   def exec(**kwargs):
       # Process input parameters
       result1 = len(kwargs)  # Number of parameters
       result2 = sum([v for v in kwargs.values() if isinstance(v, (int, float))])  # Sum of numeric parameters
       return (result1, result2)
   ```
3. Connect inputs to the node - it accepts any number of inputs of any type
4. Connect the outputs to other nodes in your workflow

### Node Details

- **Inputs**: 
  - `code`: A text field where you write your Python code
  - Dynamic inputs: Connect any number of inputs of any type
- **Outputs**: 
  - Dynamic outputs: Automatically determined by analyzing your return statement

### Safety Features

The node implements several safety measures:
- Restricted built-in functions whitelist
- AST (Abstract Syntax Tree) parsing to detect unsafe operations
- Limited module imports (math, random, and optionally numpy)
- No access to system functions like `os`, `sys`, `subprocess`, etc.
- No access to dangerous functions like `eval`, `exec`, `compile`, `open`

### Example

![ExamplePng](./example/example01.png)

See `example/LogicCodeTest.json` for a complete example workflow that demonstrates:
- Connecting multiple inputs (Int and Float nodes) to the CodeNode
- Processing inputs to count parameters and sum numeric values
- Using multiple outputs to pass different results to PreviewAny nodes

In the example:
1. Two Int nodes provide values 5 and 1
2. A Float node provides value 2.5
3. These are connected to the CodeNode
4. The CodeNode processes these inputs:
   - Counts the number of inputs (3)
   - Sums the numeric values (5 + 1 + 2.5 = 8.5)
5. Two outputs are generated and previewed

## Code Structure

- `__init__.py`: Node registration and initialization
- `main.py`: Core logic implementation including safe code execution
- `web/logic_code.js`: Frontend JavaScript for dynamic input/output handling
- `example/LogicCodeTest.json`: Example workflow

## Development

To modify or extend this node:
1. Edit the Python code in `main.py`
2. Modify frontend behavior in `web/logic_code.js`
3. Test with the example workflow

## License

MIT License - see LICENSE file for details.