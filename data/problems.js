'use strict';
// Original problem set. Expected outputs are produced by the reference functions below,
// so hidden test cases can never drift from the specification.

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));

const P = [];

// 1 ---------------------------------------------------------------
P.push({
  id: 'pair-sum', title: 'Pair Sum Finder', difficulty: 'Easy', topic: 'Arrays', tags: ['Arrays', 'Hashing'],
  statement: 'Given an array of integers and a target, find two different positions <code>i &lt; j</code> whose values add up to the target. If several pairs exist, choose the one with the smallest <code>j</code>, then the smallest <code>i</code>. Print <code>i j</code>, or <code>-1</code> if no pair exists.',
  inputFormat: 'Line 1: n. Line 2: n integers. Line 3: the target.', outputFormat: 'Two indices separated by a space, or -1.',
  constraints: ['2 ≤ n ≤ 100 000', '-10⁹ ≤ values, target ≤ 10⁹'],
  starter: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long[] a = new long[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextLong();
        long target = sc.nextLong();

        // TODO: print "i j" or -1
    }
}
`,
  approaches: [
    { name: 'Brute force', summary: 'Try every pair of positions. Simple, but the number of pairs grows with n².', time: 'O(n²)', space: 'O(1)',
      code: `for (int j = 0; j < n; j++)\n    for (int i = 0; i < j; i++)\n        if (a[i] + a[j] == target) { System.out.println(i + " " + j); return; }\nSystem.out.println(-1);` },
    { name: 'HashMap, one pass', summary: 'Walk left to right. For each value, ask the map whether target − value was seen earlier. Store the first index of each value.', time: 'O(n)', space: 'O(n)',
      code: `Map<Long, Integer> seen = new HashMap<>();\nfor (int j = 0; j < n; j++) {\n    Integer i = seen.get(target - a[j]);\n    if (i != null) { System.out.println(i + " " + j); return; }\n    seen.putIfAbsent(a[j], j);\n}\nSystem.out.println(-1);` }
  ],
  related: ['max-subarray', 'longest-unique-window'],
  samples: 2,
  gen() {
    const r = rng(11), t = [];
    t.push('4\n2 7 11 15\n9'); t.push('5\n3 2 4 8 1\n6');
    t.push('3\n1 2 3\n100'); t.push('2\n5 5\n10'); t.push('6\n-3 4 3 90 -3 6\n0'); t.push('5\n1 1 1 1 1\n2');
    for (const n of [1000, 100000]) { const a = Array.from({ length: n }, () => ri(r, -1e9, 1e9)); t.push(`${n}\n${a.join(' ')}\n${a[n - 2] + a[n - 1]}`); }
    return t;
  },
  ref(inp) { const l = inp.split('\n'); const a = l[1].split(' ').map(Number); const tg = Number(l[2]); const seen = new Map(); for (let j = 0; j < a.length; j++) { if (seen.has(tg - a[j])) return `${seen.get(tg - a[j])} ${j}`; if (!seen.has(a[j])) seen.set(a[j], j); } return '-1'; }
});

// 2 ---------------------------------------------------------------
P.push({
  id: 'balanced-brackets', title: 'Balanced Brackets', difficulty: 'Easy', topic: 'Stack', tags: ['Stack', 'Strings'],
  statement: 'A string made only of the characters <code>()[]{}</code> is balanced if every opening bracket is closed by the same kind of bracket in the correct order. Print <code>YES</code> if the string is balanced, otherwise <code>NO</code>.',
  inputFormat: 'One line containing the string (it may be empty).', outputFormat: 'YES or NO.',
  constraints: ['0 ≤ length ≤ 200 000'],
  starter: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNextLine() ? sc.nextLine().trim() : "";

        // TODO: print YES or NO
    }
}
`,
  approaches: [
    { name: 'Stack of expected closers', summary: 'Push the matching closer for every opener. A closer must equal the top of the stack. The string is balanced when the stack is empty at the end.', time: 'O(n)', space: 'O(n)',
      code: `Deque<Character> st = new ArrayDeque<>();\nfor (char c : s.toCharArray()) {\n    if (c == '(') st.push(')');\n    else if (c == '[') st.push(']');\n    else if (c == '{') st.push('}');\n    else if (st.isEmpty() || st.pop() != c) { System.out.println("NO"); return; }\n}\nSystem.out.println(st.isEmpty() ? "YES" : "NO");` }
  ],
  related: ['stair-ways'], samples: 2,
  gen() {
    const r = rng(5), t = ['()[]{}', '([)]', '', '(((', '{[()()]}', ')('];
    for (const n of [200, 200000]) { let s = ''; const st = []; for (let i = 0; i < n / 2; i++) { const k = ri(r, 0, 2); s += '([{'[k]; st.push(')]}'[k]); if (r() < 0.4 && st.length) s += st.pop(); } while (st.length) s += st.pop(); t.push(s); t.push(s.slice(0, -1) + (s.slice(-1) === ')' ? ']' : ')')); }
    return t.map(s => s + '\n');
  },
  ref(inp) { const s = inp.trim(); const st = []; const m = { '(': ')', '[': ']', '{': '}' }; for (const c of s) { if (m[c]) st.push(m[c]); else if (!st.length || st.pop() !== c) return 'NO'; } return st.length ? 'NO' : 'YES'; }
});

// 3 ---------------------------------------------------------------
P.push({
  id: 'max-subarray', title: 'Best Contiguous Stretch', difficulty: 'Easy', topic: 'Dynamic Programming', tags: ['Arrays', 'DP'],
  statement: 'Given n integers (possibly negative), find the largest possible sum of a non-empty contiguous stretch of the array.',
  inputFormat: 'Line 1: n. Line 2: n integers.', outputFormat: 'A single integer.',
  constraints: ['1 ≤ n ≤ 200 000', '-10⁴ ≤ value ≤ 10⁴'],
  starter: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();

        // TODO: print the best sum
    }
}
`,
  approaches: [
    { name: 'All stretches', summary: 'Compute the sum of every start/end pair with a running total.', time: 'O(n²)', space: 'O(1)',
      code: `long best = Long.MIN_VALUE;\nfor (int i = 0; i < n; i++) {\n    long run = 0;\n    for (int j = i; j < n; j++) { run += a[j]; best = Math.max(best, run); }\n}\nSystem.out.println(best);` },
    { name: "Kadane's algorithm", summary: 'At each position either extend the previous stretch or start fresh, whichever is larger.', time: 'O(n)', space: 'O(1)',
      code: `long best = a[0], cur = a[0];\nfor (int i = 1; i < n; i++) {\n    cur = Math.max(a[i], cur + a[i]);\n    best = Math.max(best, cur);\n}\nSystem.out.println(best);` }
  ],
  related: ['pair-sum', 'stair-ways'], samples: 2,
  gen() {
    const r = rng(3), t = ['9\n-2 1 -3 4 -1 2 1 -5 4', '1\n-7', '3\n-3 -2 -5', '5\n5 4 -1 7 8'];
    for (const n of [1000, 200000]) t.push(`${n}\n${Array.from({ length: n }, () => ri(r, -10000, 10000)).join(' ')}`);
    return t;
  },
  ref(inp) { const a = inp.split('\n')[1].split(' ').map(Number); let b = a[0], c = a[0]; for (let i = 1; i < a.length; i++) { c = Math.max(a[i], c + a[i]); b = Math.max(b, c); } return String(b); }
});

// 4 ---------------------------------------------------------------
P.push({
  id: 'sorted-search', title: 'Locate in Sorted List', difficulty: 'Easy', topic: 'Binary Search', tags: ['Binary Search', 'Arrays'],
  statement: 'You are given n distinct integers in increasing order and a query value. Print the index of the query, or -1 if it is not present. Your program must run in O(log n) per query.',
  inputFormat: 'Line 1: n. Line 2: n sorted integers. Line 3: the query.', outputFormat: 'An index or -1.',
  constraints: ['1 ≤ n ≤ 1 000 000', 'values fit in a 32-bit signed integer'],
  starter: `import java.util.*;
import java.io.*;

public class Main {
    public static void main(String[] args) throws IOException {
        StreamTokenizer in = new StreamTokenizer(new BufferedInputStream(System.in));
        in.nextToken(); int n = (int) in.nval;
        int[] a = new int[n];
        for (int i = 0; i < n; i++) { in.nextToken(); a[i] = (int) in.nval; }
        in.nextToken(); int q = (int) in.nval;

        // TODO: binary search
    }
}
`,
  approaches: [
    { name: 'Linear scan', summary: 'Check each element in order. Correct but ignores the sorted order.', time: 'O(n)', space: 'O(1)', code: `for (int i = 0; i < n; i++) if (a[i] == q) { System.out.println(i); return; }\nSystem.out.println(-1);` },
    { name: 'Binary search', summary: 'Keep a window [lo, hi]. Compare the middle with the query and discard the half that cannot contain it.', time: 'O(log n)', space: 'O(1)',
      code: `int lo = 0, hi = n - 1;\nwhile (lo <= hi) {\n    int mid = lo + (hi - lo) / 2;\n    if (a[mid] == q) { System.out.println(mid); return; }\n    if (a[mid] < q) lo = mid + 1; else hi = mid - 1;\n}\nSystem.out.println(-1);` }
  ],
  related: ['pair-sum'], samples: 2,
  gen() {
    const r = rng(9), t = ['5\n1 3 5 7 9\n7', '5\n1 3 5 7 9\n4', '1\n42\n42', '1\n42\n7', '4\n-10 -3 0 8\n-10', '4\n-10 -3 0 8\n8'];
    for (const n of [1000, 1000000]) { const s = new Set(); while (s.size < n) s.add(ri(r, -1e9, 1e9)); const a = [...s].sort((x, y) => x - y); t.push(`${n}\n${a.join(' ')}\n${a[ri(r, 0, n - 1)]}`); t.push(`${n}\n${a.join(' ')}\n${a[0] - 1}`); }
    return t;
  },
  ref(inp) { const l = inp.split('\n'); const a = l[1].split(' ').map(Number); return String(a.indexOf(Number(l[2]))); }
});

// 5 ---------------------------------------------------------------
P.push({
  id: 'island-counter', title: 'Island Counter', difficulty: 'Medium', topic: 'Graphs', tags: ['Graphs', 'DFS', 'BFS', 'Grid'],
  statement: 'A grid contains <code>1</code> for land and <code>0</code> for water. An island is a group of land cells connected horizontally or vertically. Print the number of islands.',
  inputFormat: 'Line 1: R C. Then R lines, each with C characters (0 or 1).', outputFormat: 'A single integer.',
  constraints: ['1 ≤ R, C ≤ 1000'],
  starter: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int R = sc.nextInt(), C = sc.nextInt();
        char[][] g = new char[R][];
        for (int i = 0; i < R; i++) g[i] = sc.next().toCharArray();

        // TODO: count islands
    }
}
`,
  approaches: [
    { name: 'Flood fill with a stack', summary: 'Scan the grid. When you meet unvisited land, count one island and flood it with an explicit stack so deep islands cannot overflow the call stack.', time: 'O(R·C)', space: 'O(R·C)',
      code: `int count = 0;\nint[] dr = {1, -1, 0, 0}, dc = {0, 0, 1, -1};\nfor (int i = 0; i < R; i++)\n  for (int j = 0; j < C; j++) {\n    if (g[i][j] != '1') continue;\n    count++;\n    Deque<int[]> st = new ArrayDeque<>();\n    st.push(new int[]{i, j}); g[i][j] = '0';\n    while (!st.isEmpty()) {\n      int[] p = st.pop();\n      for (int d = 0; d < 4; d++) {\n        int x = p[0] + dr[d], y = p[1] + dc[d];\n        if (x >= 0 && y >= 0 && x < R && y < C && g[x][y] == '1') { g[x][y] = '0'; st.push(new int[]{x, y}); }\n      }\n    }\n  }\nSystem.out.println(count);` }
  ],
  related: ['balanced-brackets'], samples: 2,
  gen() {
    const r = rng(21), t = ['4 5\n11000\n11000\n00100\n00011', '3 3\n101\n010\n101', '1 1\n0', '1 1\n1'];
    for (const [R, C, p] of [[30, 30, 0.45], [800, 800, 0.5]]) { let s = `${R} ${C}\n`; for (let i = 0; i < R; i++) { let row = ''; for (let j = 0; j < C; j++) row += r() < p ? '1' : '0'; s += row + '\n'; } t.push(s.trimEnd()); }
    return t;
  },
  ref(inp) { const l = inp.split('\n'); const [R, C] = l[0].split(' ').map(Number); const g = l.slice(1, 1 + R).map(s => s.split('')); let n = 0; for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) if (g[i][j] === '1') { n++; const st = [[i, j]]; g[i][j] = '0'; while (st.length) { const [a, b] = st.pop(); for (const [x, y] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (x >= 0 && y >= 0 && x < R && y < C && g[x][y] === '1') { g[x][y] = '0'; st.push([x, y]); } } } return String(n); }
});

// 6 ---------------------------------------------------------------
P.push({
  id: 'fewest-coins', title: 'Fewest Coins', difficulty: 'Medium', topic: 'Dynamic Programming', tags: ['DP', 'Unbounded Knapsack'],
  statement: 'You have unlimited coins of the given denominations. Find the minimum number of coins needed to make exactly the given amount, or print <code>-1</code> if it cannot be made.',
  inputFormat: 'Line 1: k and the amount. Line 2: k coin values.', outputFormat: 'Minimum coin count or -1.',
  constraints: ['1 ≤ k ≤ 12', '1 ≤ coin ≤ 10 000', '0 ≤ amount ≤ 100 000'],
  starter: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int k = sc.nextInt(), amount = sc.nextInt();
        int[] coins = new int[k];
        for (int i = 0; i < k; i++) coins[i] = sc.nextInt();

        // TODO: print minimum coins or -1
    }
}
`,
  approaches: [
    { name: 'Greedy (incorrect in general)', summary: 'Taking the largest coin first fails for sets such as {1, 3, 4} and amount 6 (greedy gives 4+1+1, optimal is 3+3).', time: 'O(k log k)', space: 'O(1)', code: `// Shown only as a counter-example: do not submit this.` },
    { name: 'Bottom-up DP table', summary: 'dp[x] is the fewest coins for amount x. Build it from 0 upward: dp[x] = 1 + min(dp[x - coin]).', time: 'O(k · amount)', space: 'O(amount)',
      code: `int INF = Integer.MAX_VALUE / 2;\nint[] dp = new int[amount + 1];\nArrays.fill(dp, INF); dp[0] = 0;\nfor (int x = 1; x <= amount; x++)\n    for (int c : coins)\n        if (c <= x) dp[x] = Math.min(dp[x], dp[x - c] + 1);\nSystem.out.println(dp[amount] >= INF ? -1 : dp[amount]);` }
  ],
  related: ['stair-ways', 'max-subarray'], samples: 2,
  gen() {
    const t = ['3 11\n1 2 5', '1 3\n2', '3 6\n1 3 4', '2 0\n5 7', '3 100000\n7 13 9999', '4 99999\n2 4 6 8', '5 100000\n1 5 10 25 50'];
    return t;
  },
  ref(inp) { const l = inp.split('\n'); const [k, A] = l[0].split(' ').map(Number); const c = l[1].split(' ').map(Number); const dp = new Array(A + 1).fill(1e9); dp[0] = 0; for (let x = 1; x <= A; x++) for (const v of c) if (v <= x) dp[x] = Math.min(dp[x], dp[x - v] + 1); return String(dp[A] >= 1e9 ? -1 : dp[A]); }
});

// 7 ---------------------------------------------------------------
P.push({
  id: 'longest-unique-window', title: 'Longest Unique Window', difficulty: 'Medium', topic: 'Strings', tags: ['Strings', 'Sliding Window', 'Hashing'],
  statement: 'Given a string, print the length of the longest substring in which no character appears twice.',
  inputFormat: 'One line containing the string (letters, digits, symbols, spaces).', outputFormat: 'A single integer.',
  constraints: ['0 ≤ length ≤ 200 000'],
  starter: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNextLine() ? sc.nextLine() : "";

        // TODO: print the longest length
    }
}
`,
  approaches: [
    { name: 'Check every substring', summary: 'For each start, extend the end until a repeat appears.', time: 'O(n²)', space: 'O(1)',
      code: `int best = 0;\nfor (int i = 0; i < s.length(); i++) {\n    boolean[] used = new boolean[256];\n    for (int j = i; j < s.length() && !used[s.charAt(j) & 255]; j++) { used[s.charAt(j) & 255] = true; best = Math.max(best, j - i + 1); }\n}\nSystem.out.println(best);` },
    { name: 'Sliding window', summary: 'Remember the last index of each character. When a repeat appears inside the window, move the left edge just past its previous position.', time: 'O(n)', space: 'O(1)',
      code: `int[] last = new int[65536];\nArrays.fill(last, -1);\nint best = 0, left = 0;\nfor (int right = 0; right < s.length(); right++) {\n    char c = s.charAt(right);\n    if (last[c] >= left) left = last[c] + 1;\n    last[c] = right;\n    best = Math.max(best, right - left + 1);\n}\nSystem.out.println(best);` }
  ],
  related: ['pair-sum', 'balanced-brackets'], samples: 2,
  gen() {
    const r = rng(8), t = ['abcabcbb', 'bbbbb', 'pwwkew', '', 'abcdefg hijk', 'au'];
    for (const n of [5000, 200000]) { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(ri(r, 97, 122)); t.push(s); }
    return t.map(s => s + '\n');
  },
  ref(inp) { const s = inp.replace(/\n$/, ''); const last = new Map(); let best = 0, left = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (last.has(c) && last.get(c) >= left) left = last.get(c) + 1; last.set(c, i); best = Math.max(best, i - left + 1); } return String(best); }
});

// 8 ---------------------------------------------------------------
P.push({
  id: 'stair-ways', title: 'Stair Ways', difficulty: 'Easy', topic: 'Dynamic Programming', tags: ['DP', 'Recursion'],
  statement: 'You climb a staircase of n steps taking 1 or 2 steps at a time. In how many distinct ways can you reach the top?',
  inputFormat: 'A single integer n.', outputFormat: 'The number of ways.',
  constraints: ['1 ≤ n ≤ 45'],
  starter: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();

        // TODO: print the number of ways
    }
}
`,
  approaches: [
    { name: 'Plain recursion', summary: 'ways(n) = ways(n-1) + ways(n-2). The same subproblems are recomputed exponentially many times.', time: 'O(2ⁿ)', space: 'O(n)', code: `static long ways(int n) { return n <= 2 ? n : ways(n - 1) + ways(n - 2); }` },
    { name: 'Tabulation with two variables', summary: 'Only the previous two values are ever needed, so keep two numbers instead of a table.', time: 'O(n)', space: 'O(1)',
      code: `long a = 1, b = 1;\nfor (int i = 2; i <= n; i++) { long c = a + b; a = b; b = c; }\nSystem.out.println(b);` }
  ],
  related: ['fewest-coins', 'max-subarray'], samples: 2,
  gen() { return ['1', '5', '2', '10', '30', '45']; },
  ref(inp) { const n = Number(inp.trim()); let a = 1, b = 1; for (let i = 2; i <= n; i++) [a, b] = [b, a + b]; return String(b); }
});

// ----------------------------------------------------------------
const built = P.map(p => {
  const inputs = p.gen();
  const tests = inputs.map(i => { const input = i.endsWith('\n') ? i : i + '\n'; return { input, expected: p.ref(i.replace(/\n$/, p.id === 'balanced-brackets' || p.id === 'longest-unique-window' ? '\n' : '')) }; });
  return { ...p, tests };
});

const strip = p => { const { gen, ref, tests, ...rest } = p; return { ...rest, examples: tests.slice(0, p.samples).map(t => ({ input: t.input.trimEnd(), output: t.expected })), totalTests: tests.length }; };

module.exports = {
  list: () => built.map(p => ({ id: p.id, title: p.title, difficulty: p.difficulty, topic: p.topic, tags: p.tags })),
  get: id => { const p = built.find(x => x.id === id); return p && strip(p); },
  full: id => built.find(x => x.id === id)
};
