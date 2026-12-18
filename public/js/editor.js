// Monaco editor loaded from a CDN, with a plain textarea fallback when offline.
import { h, store } from './dom.js';

const MONACO = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs';
let loading;

function loadMonaco() {
  if (window.monaco) return Promise.resolve(window.monaco);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), 8000);
    const s = document.createElement('script');
    s.src = MONACO + '/loader.js';
    s.onerror = () => { clearTimeout(timer); reject(new Error('load failed')); };
    s.onload = () => {
      window.require.config({ paths: { vs: MONACO } });
      window.require(['vs/editor/editor.main'], () => { clearTimeout(timer); resolve(window.monaco); }, reject);
    };
    document.head.append(s);
  }).catch(e => { loading = null; throw e; });
  return loading;
}

const isDark = () => document.documentElement.dataset.theme !== 'light';

/** Creates an editor inside `host`. Resolves to { get, set, focus, onChange, dispose }. */
export async function createEditor(host, { value = '', language = 'java', readOnly = false, onRun } = {}) {
  const prefs = store.get('prefs', { fontSize: 14, tabSize: 4 });
  try {
    const monaco = await loadMonaco();
    const ed = monaco.editor.create(host, {
      value, language, readOnly, theme: isDark() ? 'vs-dark' : 'vs', automaticLayout: true, minimap: { enabled: false },
      fontFamily: "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace", fontSize: prefs.fontSize, tabSize: prefs.tabSize,
      scrollBeyondLastLine: false, renderLineHighlight: 'line', padding: { top: 10 }, bracketPairColorization: { enabled: true },
      formatOnPaste: true, suggestOnTriggerCharacters: true, ariaLabel: 'Java code editor'
    });
    if (onRun) ed.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, onRun);
    const themeListener = () => monaco.editor.setTheme(isDark() ? 'vs-dark' : 'vs');
    window.addEventListener('themechange', themeListener);
    return {
      get: () => ed.getValue(), set: v => ed.setValue(v), focus: () => ed.focus(),
      onChange: fn => ed.onDidChangeModelContent(() => fn(ed.getValue())),
      format: () => ed.getAction('editor.action.formatDocument')?.run(),
      dispose: () => { window.removeEventListener('themechange', themeListener); ed.dispose(); }
    };
  } catch {
    host.classList.add('fallback');
    const ta = h('textarea', { class: 'code-fallback', spellcheck: 'false', 'aria-label': 'Java code editor', wrap: 'off' });
    ta.value = value; ta.readOnly = readOnly;
    ta.style.fontSize = prefs.fontSize + 'px';
    ta.addEventListener('keydown', e => {
      if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('    ', s, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && onRun) { e.preventDefault(); onRun(); }
    });
    host.append(ta);
    const listeners = [];
    ta.addEventListener('input', () => listeners.forEach(f => f(ta.value)));
    return { get: () => ta.value, set: v => { ta.value = v; }, focus: () => ta.focus(), onChange: fn => listeners.push(fn), format() {}, dispose() {}, fallback: true };
  }
}

export const JAVA_TEMPLATES = {
  'Hello World': `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, JAVA VISION!");
    }
}
`,
  'Variables and arithmetic': `public class Main {
    public static void main(String[] args) {
        int a = 10;
        int b = 20;
        int sum = a + b;
        double average = sum / 2.0;
        System.out.println("sum = " + sum);
        System.out.println("average = " + average);
    }
}
`,
  'Loops and arrays': `public class Main {
    public static void main(String[] args) {
        int[] scores = {72, 85, 91, 64};
        int total = 0;
        for (int i = 0; i < scores.length; i++) {
            total += scores[i];
        }
        System.out.println("total = " + total);
    }
}
`,
  'Objects and references': `public class Main {
    static class Node {
        int value;
        Node next;
        Node(int value) { this.value = value; }
    }

    public static void main(String[] args) {
        Node first = new Node(1);
        Node second = new Node(2);
        first.next = second;
        Node cursor = first;
        while (cursor != null) {
            System.out.println(cursor.value);
            cursor = cursor.next;
        }
    }
}
`,
  'Recursion (factorial)': `public class Main {
    static int factorial(int n) {
        if (n <= 1) return 1;
        return n * factorial(n - 1);
    }

    public static void main(String[] args) {
        int result = factorial(4);
        System.out.println("4! = " + result);
    }
}
`,
  'Collections': `import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> nums = new ArrayList<>();
        Map<String, Integer> counts = new HashMap<>();
        for (int i = 1; i <= 3; i++) nums.add(i * i);
        counts.put("squares", nums.size());
        counts.put("first", nums.get(0));
        System.out.println(nums + " " + counts);
    }
}
`,
  'Read input (stdin)': `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int product = 1;
        for (int i = 1; i <= n; i++) product *= i;
        System.out.println(n + "! = " + product);
    }
}
`
};
