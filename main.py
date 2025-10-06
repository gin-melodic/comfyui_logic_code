from comfy.comfy_types.node_typing import IO
import ast
import math
import random

# 安全的内置函数白名单
SAFE_BUILTINS = {
    'abs': abs,
    'all': all,
    'any': any,
    'bin': bin,
    'bool': bool,
    'callable': callable,
    'chr': chr,
    'complex': complex,
    'dict': dict,
    'divmod': divmod,
    'enumerate': enumerate,
    'filter': filter,
    'float': float,
    'format': format,
    'hex': hex,
    'int': int,
    'isinstance': isinstance,
    'issubclass': issubclass,
    'len': len,
    'list': list,
    'map': map,
    'max': max,
    'min': min,
    'next': next,
    'oct': oct,
    'ord': ord,
    'pow': pow,
    'range': range,
    'repr': repr,
    'reversed': reversed,
    'round': round,
    'set': set,
    'slice': slice,
    'sorted': sorted,
    'str': str,
    'sum': sum,
    'tuple': tuple,
    'type': type,
    'zip': zip,
}

class Base():
    FUNCTION = 'func'
    CATEGORY = 'logic_code'
    
class CodeNode(Base):
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "code": (IO.STRING, {"multiline": True, "default": "def exec(**kwargs):\n    # 处理输入参数\n    result1 = len(kwargs)  # 参数数量\n    result2 = sum([v for v in kwargs.values() if isinstance(v, (int, float))])  # 数值参数之和\n    return (result1, result2)", "tooltip": "输入Python代码，定义exec函数"}),
            },
            "optional": {
                "anything": (IO.ANY, {"multiple": True, "tooltip": "可以连接任意类型和数量的输入"}),
            },
            "hidden": {"id": "UNIQUE_ID"}
        }
        
    # 动态设置返回类型和名称
    RETURN_TYPES = (IO.ANY, IO.ANY)  # 默认两个输出
    RETURN_NAMES = ("result1", "result2")  # 默认两个输出名称
    OUTPUT_NODE = False
    OUTPUT_IS_LIST = (True, True)  # 两个输出都是列表
    
    def func(self, code, **kwargs):
        # 创建安全的执行环境
        safe_globals = {
            "__builtins__": SAFE_BUILTINS,
            "math": math,
            "random": random,
        }
        
        # 尝试导入numpy（如果可用）
        try:
            import numpy as np
            safe_globals["numpy"] = np
            safe_globals["np"] = np
        except ImportError:
            pass
        
        # 检查代码是否包含禁止的操作
        if self._is_unsafe_code(code):
            raise Exception("代码包含不安全操作，禁止执行")
        
        # 创建局部变量环境
        local_vars = {}
        
        try:
            # 编译并执行代码
            compiled_code = compile(code, '<string>', 'exec')
            exec(compiled_code, safe_globals, local_vars)
            
            # 检查是否存在exec函数
            if 'exec' not in local_vars:
                raise Exception("代码中未定义exec函数")
                
            # 获取exec函数
            exec_func = local_vars['exec']
            
            # 调用exec函数并获取结果
            result = exec_func(**kwargs)
            
            # 确保返回的是列表格式，与OUTPUT_IS_LIST=(True, True)匹配
            if not isinstance(result, (list, tuple)):
                # 如果是单个值，包装成包含一个元素的列表
                result = [[result]]
            else:
                # 如果是元组或列表，将每个元素包装成列表
                result = [[item] for item in result]
                
            # 返回元组，每个元素是一个列表
            return tuple(result)
            
        except Exception as e:
            raise Exception(f"执行代码时出错: {str(e)}")
    
    def _is_unsafe_code(self, code):
        """
        检查代码是否包含不安全操作
        """
        try:
            tree = ast.parse(code)
        except SyntaxError:
            return True
            
        for node in ast.walk(tree):
            # 检查禁止的节点类型
            if isinstance(node, (ast.Import, ast.ImportFrom)):
                return True
            elif isinstance(node, ast.Attribute):
                # 检查是否访问禁止的属性
                if isinstance(node.attr, str) and node.attr.startswith('_'):
                    return True
            elif isinstance(node, ast.Name):
                # 检查是否使用禁止的名称
                if node.id in ['os', 'sys', 'subprocess', 'open', '__import__']:
                    return True
            elif isinstance(node, (ast.Call)):
                # 检查函数调用
                if isinstance(node.func, ast.Name) and node.func.id in ['eval', 'exec', 'compile', '__import__']:
                    return True
                    
        return False