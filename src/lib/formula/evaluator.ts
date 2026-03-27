// Safe formula evaluator - NO eval()
// Supports: column refs {Name}, functions (CONCAT, IF, UPPER, etc.), operators (+, -, *, /, comparisons)

type Value = string | number | boolean;

interface Token {
  type: "number" | "string" | "columnRef" | "function" | "operator" | "lparen" | "rparen" | "comma";
  value: string;
}

// Tokenizer
function tokenize(formula: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < formula.length) {
    const ch = formula[i];

    // Whitespace
    if (/\s/.test(ch)) { i++; continue; }

    // Column reference: {ColumnName}
    if (ch === "{") {
      const end = formula.indexOf("}", i + 1);
      if (end === -1) throw new Error("Unclosed column reference");
      tokens.push({ type: "columnRef", value: formula.slice(i + 1, end) });
      i = end + 1;
      continue;
    }

    // String literal
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let str = "";
      i++;
      while (i < formula.length && formula[i] !== quote) {
        if (formula[i] === "\\" && i + 1 < formula.length) { str += formula[i + 1]; i += 2; }
        else { str += formula[i]; i++; }
      }
      if (i >= formula.length) throw new Error("Unclosed string");
      i++; // skip closing quote
      tokens.push({ type: "string", value: str });
      continue;
    }

    // Number
    if (/[0-9]/.test(ch) || (ch === "-" && i + 1 < formula.length && /[0-9]/.test(formula[i + 1]) && (tokens.length === 0 || tokens[tokens.length - 1].type === "operator" || tokens[tokens.length - 1].type === "lparen" || tokens[tokens.length - 1].type === "comma"))) {
      let num = "";
      if (ch === "-") { num += "-"; i++; }
      while (i < formula.length && /[0-9.]/.test(formula[i])) { num += formula[i]; i++; }
      tokens.push({ type: "number", value: num });
      continue;
    }

    // Operators (multi-char first)
    const twoChar = formula.slice(i, i + 2);
    if ([">=", "<=", "==", "!=", "&&", "||"].includes(twoChar)) {
      tokens.push({ type: "operator", value: twoChar });
      i += 2;
      continue;
    }
    if (["+", "-", "*", "/", ">", "<", "!"].includes(ch)) {
      tokens.push({ type: "operator", value: ch });
      i++;
      continue;
    }

    // Parens and comma
    if (ch === "(") { tokens.push({ type: "lparen", value: "(" }); i++; continue; }
    if (ch === ")") { tokens.push({ type: "rparen", value: ")" }); i++; continue; }
    if (ch === ",") { tokens.push({ type: "comma", value: "," }); i++; continue; }

    // Identifier (function name)
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = "";
      while (i < formula.length && /[a-zA-Z0-9_]/.test(formula[i])) { ident += formula[i]; i++; }
      // Check if it's a boolean
      if (ident.toLowerCase() === "true") { tokens.push({ type: "number", value: "1" }); continue; }
      if (ident.toLowerCase() === "false") { tokens.push({ type: "number", value: "0" }); continue; }
      tokens.push({ type: "function", value: ident.toUpperCase() });
      continue;
    }

    throw new Error(`Unexpected character: ${ch}`);
  }

  return tokens;
}

// AST nodes
type ASTNode =
  | { kind: "literal"; value: Value }
  | { kind: "columnRef"; name: string }
  | { kind: "binary"; op: string; left: ASTNode; right: ASTNode }
  | { kind: "call"; fn: string; args: ASTNode[] };

// Parser
class Parser {
  private tokens: Token[];
  private pos = 0;

  constructor(tokens: Token[]) { this.tokens = tokens; }

  private peek(): Token | undefined { return this.tokens[this.pos]; }
  private advance(): Token { return this.tokens[this.pos++]; }
  private expect(type: Token["type"]): Token {
    const t = this.advance();
    if (!t || t.type !== type) throw new Error(`Expected ${type}, got ${t?.type ?? "end"}`);
    return t;
  }

  parse(): ASTNode {
    const node = this.parseOr();
    if (this.pos < this.tokens.length) throw new Error("Unexpected tokens after expression");
    return node;
  }

  private parseOr(): ASTNode {
    let left = this.parseAnd();
    while (this.peek()?.value === "||") { this.advance(); left = { kind: "binary", op: "||", left, right: this.parseAnd() }; }
    return left;
  }

  private parseAnd(): ASTNode {
    let left = this.parseEquality();
    while (this.peek()?.value === "&&") { this.advance(); left = { kind: "binary", op: "&&", left, right: this.parseEquality() }; }
    return left;
  }

  private parseEquality(): ASTNode {
    let left = this.parseComparison();
    while (this.peek()?.value === "==" || this.peek()?.value === "!=") {
      const op = this.advance().value;
      left = { kind: "binary", op, left, right: this.parseComparison() };
    }
    return left;
  }

  private parseComparison(): ASTNode {
    let left = this.parseAddSub();
    while (["<", ">", "<=", ">="].includes(this.peek()?.value ?? "")) {
      const op = this.advance().value;
      left = { kind: "binary", op, left, right: this.parseAddSub() };
    }
    return left;
  }

  private parseAddSub(): ASTNode {
    let left = this.parseMulDiv();
    while (this.peek()?.value === "+" || this.peek()?.value === "-") {
      const op = this.advance().value;
      left = { kind: "binary", op, left, right: this.parseMulDiv() };
    }
    return left;
  }

  private parseMulDiv(): ASTNode {
    let left = this.parsePrimary();
    while (this.peek()?.value === "*" || this.peek()?.value === "/") {
      const op = this.advance().value;
      left = { kind: "binary", op, left, right: this.parsePrimary() };
    }
    return left;
  }

  private parsePrimary(): ASTNode {
    const t = this.peek();
    if (!t) throw new Error("Unexpected end of expression");

    if (t.type === "number") { this.advance(); return { kind: "literal", value: parseFloat(t.value) }; }
    if (t.type === "string") { this.advance(); return { kind: "literal", value: t.value }; }
    if (t.type === "columnRef") { this.advance(); return { kind: "columnRef", name: t.value }; }

    if (t.type === "function") {
      const fn = this.advance().value;
      this.expect("lparen");
      const args: ASTNode[] = [];
      if (this.peek()?.type !== "rparen") {
        args.push(this.parseOr());
        while (this.peek()?.type === "comma") { this.advance(); args.push(this.parseOr()); }
      }
      this.expect("rparen");
      return { kind: "call", fn, args };
    }

    if (t.type === "lparen") {
      this.advance();
      const expr = this.parseOr();
      this.expect("rparen");
      return expr;
    }

    // Unary minus
    if (t.type === "operator" && t.value === "-") {
      this.advance();
      const operand = this.parsePrimary();
      return { kind: "binary", op: "-", left: { kind: "literal", value: 0 }, right: operand };
    }

    throw new Error(`Unexpected token: ${t.value}`);
  }
}

// Evaluator
function evaluate(node: ASTNode, ctx: Record<string, string | null>): Value {
  switch (node.kind) {
    case "literal": return node.value;
    case "columnRef": return ctx[node.name] ?? "";
    case "binary": return evalBinary(node.op, evaluate(node.left, ctx), evaluate(node.right, ctx));
    case "call": return evalFunction(node.fn, node.args.map((a) => evaluate(a, ctx)));
  }
}

function toNum(v: Value): number {
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  const n = parseFloat(v);
  return isNaN(n) ? 0 : n;
}

function toStr(v: Value): string {
  if (typeof v === "string") return v;
  return String(v);
}

function toBool(v: Value): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  return v !== "" && v !== "0" && v !== "false";
}

function evalBinary(op: string, left: Value, right: Value): Value {
  switch (op) {
    case "+": {
      if (typeof left === "string" || typeof right === "string") return toStr(left) + toStr(right);
      return toNum(left) + toNum(right);
    }
    case "-": return toNum(left) - toNum(right);
    case "*": return toNum(left) * toNum(right);
    case "/": { const d = toNum(right); return d === 0 ? 0 : toNum(left) / d; }
    case ">": return toNum(left) > toNum(right);
    case "<": return toNum(left) < toNum(right);
    case ">=": return toNum(left) >= toNum(right);
    case "<=": return toNum(left) <= toNum(right);
    case "==": return toStr(left) === toStr(right);
    case "!=": return toStr(left) !== toStr(right);
    case "&&": return toBool(left) && toBool(right);
    case "||": return toBool(left) || toBool(right);
    default: throw new Error(`Unknown operator: ${op}`);
  }
}

function evalFunction(fn: string, args: Value[]): Value {
  switch (fn) {
    case "CONCAT": return args.map(toStr).join("");
    case "IF": return toBool(args[0]) ? (args[1] ?? "") : (args[2] ?? "");
    case "UPPER": return toStr(args[0]).toUpperCase();
    case "LOWER": return toStr(args[0]).toLowerCase();
    case "TRIM": return toStr(args[0]).trim();
    case "LEN": return toStr(args[0]).length;
    case "LEFT": return toStr(args[0]).slice(0, toNum(args[1] ?? 1));
    case "RIGHT": { const s = toStr(args[0]); const n = toNum(args[1] ?? 1); return s.slice(-n); }
    case "ROUND": return Math.round(toNum(args[0]) * Math.pow(10, toNum(args[1] ?? 0))) / Math.pow(10, toNum(args[1] ?? 0));
    case "ABS": return Math.abs(toNum(args[0]));
    case "MIN": return Math.min(...args.map(toNum));
    case "MAX": return Math.max(...args.map(toNum));
    case "SUM": return args.reduce((acc: number, v) => acc + toNum(v), 0);
    case "AVG": return args.length === 0 ? 0 : args.reduce((acc: number, v) => acc + toNum(v), 0) / args.length;
    case "CONTAINS": return toStr(args[0]).toLowerCase().includes(toStr(args[1]).toLowerCase());
    case "REPLACE": return toStr(args[0]).replaceAll(toStr(args[1]), toStr(args[2] ?? ""));
    case "SPLIT": { const parts = toStr(args[0]).split(toStr(args[1] ?? ",")); const idx = toNum(args[2] ?? 0); return parts[idx] ?? ""; }
    default: throw new Error(`Unknown function: ${fn}`);
  }
}

// Public API
export function evaluateFormula(
  formula: string,
  context: Record<string, string | null>
): { value: string; error?: undefined } | { value?: undefined; error: string } {
  try {
    const tokens = tokenize(formula);
    const ast = new Parser(tokens).parse();
    const result = evaluate(ast, context);
    return { value: toStr(result) };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Formula error" };
  }
}
