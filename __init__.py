from .main import CodeNode

UE_VERSION = "7.2.2"

# 节点映射
NODE_CLASS_MAPPINGS = {
    "CodeNode": CodeNode
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "CodeNode": "Logic Code Node"
}

WEB_DIRECTORY = "./web"

__all__ = [
    "NODE_CLASS_MAPPINGS",
    "WEB_DIRECTORY"
]