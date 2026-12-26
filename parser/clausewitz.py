# -*- coding: utf-8 -*-
"""
Clausewitz（《群星》）脚本轻量通用解析器（只读）。
支持：
- # 行注释
- 双引号字符串
- 嵌套花括号块（键值对、列表、混合）
- 比较运算符 =, !=, <, >, <=, >=, ?=
- 文件内局部 @变量 与全局 scripted_variables 展开
"""

from __future__ import annotations
import re
from typing import Any, Dict, List, Tuple, Union

Token = Tuple[str, str]  # (kind, value): 'STR', 'WORD', 'OP', 'LBRACE', 'RBRACE'

_TOKEN_RE = re.compile(
    r"""
    (?P<COMMENT>\#[^\n]*)
    | (?P<WS>\s+)
    | (?P<STR>"(?:\\.|[^"\\])*")
    | (?P<LBRACE>\{)
    | (?P<RBRACE>\})
    | (?P<OP>\?=|!=|<=|>=|=|<|>)
    | (?P<WORD>[^\s\{\}=<>!#"]+)
    """,
    re.VERBOSE,
)


def tokenize(text: str) -> List[Token]:
    tokens: List[Token] = []
    # 去除 UTF-8 BOM
    if text.startswith("\ufeff"):
        text = text[1:]
    for m in _TOKEN_RE.finditer(text):
        kind = m.lastgroup
        if kind in ("COMMENT", "WS"):
            continue
        val = m.group(kind)
        if kind == "STR":
            val = val[1:-1].replace('\\"', '"')
        tokens.append((kind, val))
    return tokens


class Block:
    """表示一个花括号块，保留原始条目顺序和重复键。"""

    def __init__(self, items: List[Tuple[Any, ...]]):
        # 键值对为 (key, op, val)，纯列表项为 (val,)
        self.items = items

    def is_list(self) -> bool:
        return all(len(it) == 1 for it in self.items)

    def values(self) -> List[Any]:
        return [it[0] for it in self.items if len(it) == 1]

    def pairs(self) -> List[Tuple[str, str, Any]]:
        return [it for it in self.items if len(it) == 3]

    def get_all(self, key: str) -> List[Any]:
        return [it[2] for it in self.items if len(it) == 3 and it[0] == key]

    def get_first(self, key: str, default: Any = None) -> Any:
        for it in self.items:
            if len(it) == 3 and it[0] == key:
                return it[2]
        return default

    def to_plain(self) -> Any:
        """转为可 JSON 序列化的普通结构（适合条件 AST 或普通键值）。"""
        if self.is_list():
            return [v.to_plain() if isinstance(v, Block) else v for v in self.values()]
        res: List[Dict[str, Any]] = []
        for it in self.items:
            if len(it) == 1:
                v = it[0]
                res.append({"v": v.to_plain() if isinstance(v, Block) else v})
            else:
                k, op, v = it
                res.append({
                    "k": k,
                    "op": op,
                    "v": v.to_plain() if isinstance(v, Block) else v,
                })
        return res


def _parse_block(tokens: List[Token], pos: int, end_on_rbrace: bool) -> Tuple[Block, int]:
    items: List[Tuple[Any, ...]] = []
    n = len(tokens)
    while pos < n:
        kind, val = tokens[pos]
        if kind == "RBRACE":
            if end_on_rbrace:
                return Block(items), pos + 1
            # 容错：顶层多余的右括号跳过
            pos += 1
            continue
        if kind == "LBRACE":
            sub, pos = _parse_block(tokens, pos + 1, True)
            items.append((sub,))
            continue
        # 查看是否为 key op value
        if pos + 2 < n and tokens[pos + 1][0] == "OP":
            key = val
            op = tokens[pos + 1][1]
            vkind, vval = tokens[pos + 2]
            if vkind == "LBRACE":
                sub, pos = _parse_block(tokens, pos + 3, True)
                items.append((key, op, sub))
            else:
                items.append((key, op, vval))
                pos += 3
        else:
            items.append((val,))
            pos += 1
    return Block(items), pos


def parse_script(text: str) -> Tuple[Block, Dict[str, Any]]:
    """解析脚本文件，返回 (顶层 Block, 文件内局部 @变量字典)。"""
    tokens = tokenize(text)
    root, _ = _parse_block(tokens, 0, False)
    local_vars: Dict[str, Any] = {}
    filtered_items: List[Tuple[Any, ...]] = []
    for it in root.items:
        if len(it) == 3 and isinstance(it[0], str) and it[0].startswith("@") and it[1] == "=":
            local_vars[it[0]] = it[2]
        else:
            filtered_items.append(it)
    return Block(filtered_items), local_vars


def resolve_number(val: Any, local_vars: Dict[str, Any], global_vars: Dict[str, Any], depth: int = 0) -> Union[int, float, str, None]:
    """将数字或 @变量 展开为最终数值。"""
    if depth > 8 or val is None:
        return val
    if isinstance(val, (int, float)):
        return val
    if not isinstance(val, str):
        return None
    s = val.strip()
    if s.startswith("@"):
        raw = local_vars.get(s, global_vars.get(s))
        if raw is not None:
            return resolve_number(raw, local_vars, global_vars, depth + 1)
        return s
    # 处理 -@var
    if s.startswith("-@"):
        inner = resolve_number(s[1:], local_vars, global_vars, depth + 1)
        if isinstance(inner, (int, float)):
            return -inner
        return s
    try:
        if "." in s:
            return float(s)
        return int(s)
    except ValueError:
        return s


def extract_modifiers(block: Any, local_vars: Dict[str, Any], global_vars: Dict[str, Any]) -> Dict[str, Union[int, float, str]]:
    """从一个 modifier = { ... } 块中提取所有数值修正并展开 @变量。"""
    result: Dict[str, Union[int, float, str]] = {}
    if not isinstance(block, Block):
        return result
    for k, op, v in block.pairs():
        if k in ("custom_tooltip", "show_only_custom_tooltip", "description", "description_parameters", "mult"):
            continue
        if isinstance(v, Block):
            continue
        num = resolve_number(v, local_vars, global_vars)
        if isinstance(num, (int, float)):
            result[k] = round(result.get(k, 0) + num, 6) if isinstance(result.get(k, 0), (int, float)) else num
        elif isinstance(num, str) and num not in ("yes", "no"):
            result[k] = num
    return result
