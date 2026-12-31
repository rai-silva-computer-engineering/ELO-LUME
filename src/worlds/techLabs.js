import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { escapeText } from '../core/sanitize.js';
import { getSession } from '../services/auth.js';
import { openAuthModal } from '../components/authModal.js';
import { showToast } from '../components/toast.js';

const GATE_INFO = {
  AND: {
    name: 'AND (E)',
    formula: 'S = A · B',
    rule: 'Só acende (1) quando TODAS as entradas são 1.',
    analogy: 'Dois interruptores em série: a lâmpada só acende se ambos estiverem ligados.',
  },
  OR: {
    name: 'OR (OU)',
    formula: 'S = A + B',
    rule: 'Acende (1) se PELO MENOS UMA entrada for 1.',
    analogy: 'Dois interruptores em paralelo: basta ligar qualquer um para acender.',
  },
  XOR: {
    name: 'XOR (OU Exclusivo)',
    formula: 'S = A ⊕ B',
    rule: 'Acende (1) apenas quando as entradas são DIFERENTES.',
    analogy: 'Interruptor three-way de escada: se ambos estiverem iguais, apaga; diferentes, acende.',
  },
  NOT: {
    name: 'NOT (Inversor)',
    formula: 'S = ¬A',
    rule: 'Inverte o bit de entrada: 0 vira 1 e 1 vira 0.',
    analogy: 'Um relé normalmente fechado que desliga quando recebe sinal.',
  },
  HALF_ADDER: {
    name: 'Meio-Somador (Half-Adder)',
    formula: 'S = A ⊕ B  |  C = A · B',
    rule: 'Combina XOR (bit de Soma) e AND (bit de Vai-Um / Carry) para somar dois bits: 1 + 1 = 10 em binário.',
    analogy: 'É o tijolo básico da ULA de um processador: somar dois bits e avisar quando "vai um" para a próxima casa.',
  },
};

function renderSafeMarkdown(text) {
  const html = marked.parse(String(text || ''), { breaks: true });
  return DOMPurify.sanitize(html);
}

function evaluateGate(gate, a, b) {
  if (gate === 'AND') return a & b;
  if (gate === 'OR') return a | b;
  if (gate === 'XOR') return a ^ b;
  if (gate === 'NOT') return a ? 0 : 1;
  if (gate === 'HALF_ADDER') return a ^ b;
  return 0;
}

function getTruthTable(gate) {
  if (gate === 'NOT') {
    return [
      { a: 0, b: null, out: evaluateGate('NOT', 0, 0), carry: null },
      { a: 1, b: null, out: evaluateGate('NOT', 1, 0), carry: null },
    ];
  }
  if (gate === 'HALF_ADDER') {
    return [
      { a: 0, b: 0, out: 0, carry: 0 },
      { a: 0, b: 1, out: 1, carry: 0 },
      { a: 1, b: 0, out: 1, carry: 0 },
      { a: 1, b: 1, out: 0, carry: 1 },
    ];
  }
  return [
    { a: 0, b: 0, out: evaluateGate(gate, 0, 0), carry: null },
    { a: 0, b: 1, out: evaluateGate(gate, 0, 1), carry: null },
    { a: 1, b: 0, out: evaluateGate(gate, 1, 0), carry: null },
    { a: 1, b: 1, out: evaluateGate(gate, 1, 1), carry: null },
  ];
}

function renderHalfAdderSvg(a, b) {
  const sum = a ^ b;
  const carry = a & b;
  const wireA = a ? '#38BDF8' : '#475569';
  const wireB = b ? '#38BDF8' : '#475569';
  const wireSum = sum ? '#38BDF8' : '#475569';
  const wireCarry = carry ? '#34D399' : '#475569';

  return `
    <svg viewBox="0 0 420 220" class="w-full h-52 sm:h-60 rounded-xl bg-[#0F172A] border border-slate-800" role="img" aria-label="Circuito Meio-Somador com portas XOR e AND">
      <defs>
        <pattern id="labGridHa" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.12)" stroke-width="1"/>
        </pattern>
        <filter id="ledGlowHa" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      <rect width="420" height="220" fill="url(#labGridHa)"/>

      <!-- Entradas A e B com ramificação para XOR (cima) e AND (baixo) -->
      <line x1="60" y1="54" x2="178" y2="54" stroke="${wireA}" stroke-width="${a ? 3.5 : 2.2}" stroke-linecap="round"/>
      <line x1="112" y1="54" x2="112" y2="146" stroke="${wireA}" stroke-width="${a ? 3 : 2}" stroke-linecap="round"/>
      <line x1="112" y1="146" x2="178" y2="146" stroke="${wireA}" stroke-width="${a ? 3 : 2}" stroke-linecap="round"/>
      <circle cx="112" cy="54" r="4" fill="${wireA}"/>

      <line x1="60" y1="176" x2="178" y2="176" stroke="${wireB}" stroke-width="${b ? 3.5 : 2.2}" stroke-linecap="round"/>
      <line x1="136" y1="176" x2="136" y2="82" stroke="${wireB}" stroke-width="${b ? 3 : 2}" stroke-linecap="round"/>
      <line x1="136" y1="82" x2="178" y2="82" stroke="${wireB}" stroke-width="${b ? 3 : 2}" stroke-linecap="round"/>
      <circle cx="136" cy="176" r="4" fill="${wireB}"/>

      <circle cx="44" cy="54" r="15" fill="${a ? '#0284C7' : '#1E293B'}" stroke="${wireA}" stroke-width="2"/>
      <text x="44" y="59" text-anchor="middle" fill="#F8FAFC" font-size="11" font-weight="700">A=${a}</text>

      <circle cx="44" cy="176" r="15" fill="${b ? '#0284C7' : '#1E293B'}" stroke="${wireB}" stroke-width="2"/>
      <text x="44" y="181" text-anchor="middle" fill="#F8FAFC" font-size="11" font-weight="700">B=${b}</text>

      <!-- Porta XOR (Soma) -->
      <path d="M 166 38 Q 186 68 166 98" fill="none" stroke="#93C5FD" stroke-width="2.3" stroke-linecap="round"/>
      <path d="M 176 38 Q 196 68 176 98 L 220 98 Q 256 98 274 68 Q 256 38 220 38 Z" fill="#1E293B" stroke="#93C5FD" stroke-width="2.3"/>
      <text x="224" y="73" text-anchor="middle" fill="#E2E8F0" font-size="12" font-weight="700" font-family="ui-monospace, monospace">XOR</text>

      <!-- Porta AND (Vai-um / Carry) -->
      <path d="M 178 132 L 226 132 A 30 30 0 0 1 226 192 L 178 192 Z" fill="#1E293B" stroke="#6EE7B7" stroke-width="2.3"/>
      <text x="215" y="167" text-anchor="middle" fill="#E2E8F0" font-size="12" font-weight="700" font-family="ui-monospace, monospace">AND</text>

      <!-- Saída Soma (S) -->
      <line x1="274" y1="68" x2="342" y2="68" stroke="${wireSum}" stroke-width="${sum ? 3.5 : 2.2}" stroke-linecap="round"/>
      <circle cx="362" cy="68" r="18" fill="${sum ? '#38BDF8' : '#1E293B'}" stroke="${sum ? '#BAE6FD' : '#475569'}" stroke-width="2.5" ${sum ? 'filter="url(#ledGlowHa)"' : ''}/>
      <text x="362" y="73" text-anchor="middle" fill="${sum ? '#082F49' : '#94A3B8'}" font-size="14" font-weight="800">${sum}</text>
      <text x="362" y="102" text-anchor="middle" fill="#94A3B8" font-size="9.5" font-weight="700">SOMA (S)</text>

      <!-- Saída Vai-um (C) -->
      <line x1="256" y1="162" x2="342" y2="162" stroke="${wireCarry}" stroke-width="${carry ? 3.5 : 2.2}" stroke-linecap="round"/>
      <circle cx="362" cy="162" r="18" fill="${carry ? '#34D399' : '#1E293B'}" stroke="${carry ? '#A7F3D0' : '#475569'}" stroke-width="2.5" ${carry ? 'filter="url(#ledGlowHa)"' : ''}/>
      <text x="362" y="167" text-anchor="middle" fill="${carry ? '#064E3B' : '#94A3B8'}" font-size="14" font-weight="800">${carry}</text>
      <text x="362" y="196" text-anchor="middle" fill="#94A3B8" font-size="9.5" font-weight="700">VAI-UM (C)</text>
    </svg>
  `;
}

function renderGateSvg(gate, a, b, out) {
  if (gate === 'HALF_ADDER') {
    return renderHalfAdderSvg(a, b);
  }

  const wireA = a ? '#38BDF8' : '#475569';
  const wireB = b ? '#38BDF8' : '#475569';
  const wireOut = out ? '#38BDF8' : '#475569';
  const glowOut = out ? 'filter="url(#ledGlow)"' : '';

  let gateShape = '';
  if (gate === 'AND') {
    gateShape = `
      <path d="M 150 55 L 205 55 A 45 45 0 0 1 205 145 L 150 145 Z" fill="#1E293B" stroke="#93C5FD" stroke-width="2.5"/>
      <text x="192" y="106" text-anchor="middle" fill="#E2E8F0" font-size="14" font-weight="700" font-family="ui-monospace, monospace">AND</text>
    `;
  } else if (gate === 'OR') {
    gateShape = `
      <path d="M 145 55 Q 170 100 145 145 L 195 145 Q 238 145 258 100 Q 238 55 195 55 Z" fill="#1E293B" stroke="#93C5FD" stroke-width="2.5"/>
      <text x="198" y="106" text-anchor="middle" fill="#E2E8F0" font-size="14" font-weight="700" font-family="ui-monospace, monospace">OR</text>
    `;
  } else if (gate === 'XOR') {
    gateShape = `
      <path d="M 135 55 Q 160 100 135 145" fill="none" stroke="#93C5FD" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M 147 55 Q 172 100 147 145 L 197 145 Q 238 145 258 100 Q 238 55 197 55 Z" fill="#1E293B" stroke="#93C5FD" stroke-width="2.5"/>
      <text x="200" y="106" text-anchor="middle" fill="#E2E8F0" font-size="14" font-weight="700" font-family="ui-monospace, monospace">XOR</text>
    `;
  } else {
    gateShape = `
      <polygon points="155,58 155,142 238,100" fill="#1E293B" stroke="#93C5FD" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="248" cy="100" r="8" fill="#1E293B" stroke="#93C5FD" stroke-width="2.5"/>
      <text x="184" y="105" text-anchor="middle" fill="#E2E8F0" font-size="12" font-weight="700" font-family="ui-monospace, monospace">NOT</text>
    `;
  }

  const inputWires =
    gate === 'NOT'
      ? `
        <line x1="65" y1="100" x2="155" y2="100" stroke="${wireA}" stroke-width="${a ? 3.5 : 2.5}" stroke-linecap="round"/>
        <circle cx="52" cy="100" r="14" fill="${a ? '#0284C7' : '#1E293B'}" stroke="${wireA}" stroke-width="2"/>
        <text x="52" y="105" text-anchor="middle" fill="#F8FAFC" font-size="12" font-weight="700">A=${a}</text>
      `
      : `
        <line x1="65" y1="76" x2="155" y2="76" stroke="${wireA}" stroke-width="${a ? 3.5 : 2.5}" stroke-linecap="round"/>
        <circle cx="52" cy="76" r="14" fill="${a ? '#0284C7' : '#1E293B'}" stroke="${wireA}" stroke-width="2"/>
        <text x="52" y="81" text-anchor="middle" fill="#F8FAFC" font-size="11" font-weight="700">A=${a}</text>

        <line x1="65" y1="124" x2="155" y2="124" stroke="${wireB}" stroke-width="${b ? 3.5 : 2.5}" stroke-linecap="round"/>
        <circle cx="52" cy="124" r="14" fill="${b ? '#0284C7' : '#1E293B'}" stroke="${wireB}" stroke-width="2"/>
        <text x="52" y="129" text-anchor="middle" fill="#F8FAFC" font-size="11" font-weight="700">B=${b}</text>
      `;

  return `
    <svg viewBox="0 0 380 200" class="w-full h-48 sm:h-56 rounded-xl bg-[#0F172A] border border-slate-800" role="img" aria-label="Circuito lógico ${escapeText(gate)}">
      <defs>
        <pattern id="labGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.12)" stroke-width="1"/>
        </pattern>
        <filter id="ledGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      <rect width="380" height="200" fill="url(#labGrid)"/>
      ${inputWires}
      <line x1="256" y1="100" x2="318" y2="100" stroke="${wireOut}" stroke-width="${out ? 3.5 : 2.5}" stroke-linecap="round"/>
      ${gateShape}
      <circle cx="336" cy="100" r="18" fill="${out ? '#38BDF8' : '#1E293B'}" stroke="${out ? '#BAE6FD' : '#475569'}" stroke-width="2.5" ${glowOut}/>
      <text x="336" y="105" text-anchor="middle" fill="${out ? '#082F49' : '#94A3B8'}" font-size="14" font-weight="800">${out}</text>
      <text x="336" y="136" text-anchor="middle" fill="#94A3B8" font-size="10" font-weight="600">SAÍDA</text>
    </svg>
  `;
}

function generateRandomArray(size = 10) {
  const arr = [];
  for (let i = 0; i < size; i++) {
    arr.push(14 + Math.floor(Math.random() * 82));
  }
  return arr;
}

function generatePresetArray(preset) {
  if (preset === 'nearly') return [18, 25, 32, 45, 40, 56, 64, 72, 68, 88];
  if (preset === 'reversed') return [94, 86, 78, 70, 62, 54, 46, 38, 28, 18];
  return generateRandomArray(10);
}

function buildSortSteps(initialArr, algo) {
  const arr = [...initialArr];
  const steps = [
    {
      arr: [...arr],
      comparing: [],
      swapping: [],
      sorted: [],
      comparisons: 0,
      swaps: 0,
      note: 'Vetor inicial pronto. Clique em Executar ou Próximo passo.',
    },
  ];

  let comparisons = 0;
  let swaps = 0;
  const n = arr.length;

  if (algo === 'bubble') {
    const sorted = [];
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < n - i - 1; j++) {
        comparisons += 1;
        steps.push({
          arr: [...arr],
          comparing: [j, j + 1],
          swapping: [],
          sorted: [...sorted],
          comparisons,
          swaps,
          note: `Comparando ${arr[j]} e ${arr[j + 1]} nas posições ${j} e ${j + 1}.`,
        });
        if (arr[j] > arr[j + 1]) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          swaps += 1;
          steps.push({
            arr: [...arr],
            comparing: [],
            swapping: [j, j + 1],
            sorted: [...sorted],
            comparisons,
            swaps,
            note: `Trocando ${arr[j + 1]} e ${arr[j]} porque o da esquerda era maior.`,
          });
        }
      }
      sorted.push(n - 1 - i);
    }
    sorted.push(0);
    steps.push({
      arr: [...arr],
      comparing: [],
      swapping: [],
      sorted: Array.from({ length: n }, (_, idx) => idx),
      comparisons,
      swaps,
      note: `Bubble Sort concluído com ${comparisons} comparações e ${swaps} trocas.`,
    });
  } else if (algo === 'selection') {
    const sorted = [];
    for (let i = 0; i < n - 1; i++) {
      let minIdx = i;
      for (let j = i + 1; j < n; j++) {
        comparisons += 1;
        steps.push({
          arr: [...arr],
          comparing: [minIdx, j],
          swapping: [],
          sorted: [...sorted],
          comparisons,
          swaps,
          note: `Procurando o menor valor a partir da posição ${i}: comparando ${arr[minIdx]} com ${arr[j]}.`,
        });
        if (arr[j] < arr[minIdx]) {
          minIdx = j;
        }
      }
      if (minIdx !== i) {
        [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
        swaps += 1;
        steps.push({
          arr: [...arr],
          comparing: [],
          swapping: [i, minIdx],
          sorted: [...sorted],
          comparisons,
          swaps,
          note: `Movendo o menor valor (${arr[i]}) para a posição ${i}.`,
        });
      }
      sorted.push(i);
    }
    steps.push({
      arr: [...arr],
      comparing: [],
      swapping: [],
      sorted: Array.from({ length: n }, (_, idx) => idx),
      comparisons,
      swaps,
      note: `Selection Sort concluído com ${comparisons} comparações e ${swaps} trocas.`,
    });
  } else if (algo === 'merge') {
    function mergeSort(left, right) {
      if (left >= right) return;
      const mid = Math.floor((left + right) / 2);
      mergeSort(left, mid);
      mergeSort(mid + 1, right);

      const leftPart = arr.slice(left, mid + 1);
      const rightPart = arr.slice(mid + 1, right + 1);
      let i = 0;
      let j = 0;
      let k = left;

      while (i < leftPart.length && j < rightPart.length) {
        comparisons += 1;
        steps.push({
          arr: [...arr],
          comparing: [left + i, mid + 1 + j],
          swapping: [],
          sorted: [],
          comparisons,
          swaps,
          note: `Intercalando subvetores [${left}..${mid}] e [${mid + 1}..${right}]: comparando ${leftPart[i]} e ${rightPart[j]}.`,
        });
        if (leftPart[i] <= rightPart[j]) {
          arr[k] = leftPart[i];
          i += 1;
        } else {
          arr[k] = rightPart[j];
          j += 1;
        }
        swaps += 1;
        steps.push({
          arr: [...arr],
          comparing: [],
          swapping: [k],
          sorted: [],
          comparisons,
          swaps,
          note: `Gravando ${arr[k]} na posição ${k} durante a intercalação (merge).`,
        });
        k += 1;
      }

      while (i < leftPart.length) {
        arr[k] = leftPart[i];
        swaps += 1;
        steps.push({
          arr: [...arr],
          comparing: [],
          swapping: [k],
          sorted: [],
          comparisons,
          swaps,
          note: `Copiando o restante (${arr[k]}) da metade esquerda para a posição ${k}.`,
        });
        i += 1;
        k += 1;
      }

      while (j < rightPart.length) {
        arr[k] = rightPart[j];
        swaps += 1;
        steps.push({
          arr: [...arr],
          comparing: [],
          swapping: [k],
          sorted: [],
          comparisons,
          swaps,
          note: `Copiando o restante (${arr[k]}) da metade direita para a posição ${k}.`,
        });
        j += 1;
        k += 1;
      }
    }

    mergeSort(0, n - 1);
    steps.push({
      arr: [...arr],
      comparing: [],
      swapping: [],
      sorted: Array.from({ length: n }, (_, idx) => idx),
      comparisons,
      swaps,
      note: `Merge Sort concluído com apenas ${comparisons} comparações e ${swaps} escritas — veja a diferença de O(n log n)!`,
    });
  } else {
    // Insertion Sort
    const sorted = [0];
    for (let i = 1; i < n; i++) {
      let j = i;
      while (j > 0) {
        comparisons += 1;
        steps.push({
          arr: [...arr],
          comparing: [j - 1, j],
          swapping: [],
          sorted: [...sorted],
          comparisons,
          swaps,
          note: `Inserindo ${arr[j]} na parte ordenada: comparando com ${arr[j - 1]}.`,
        });
        if (arr[j - 1] > arr[j]) {
          [arr[j - 1], arr[j]] = [arr[j], arr[j - 1]];
          swaps += 1;
          steps.push({
            arr: [...arr],
            comparing: [],
            swapping: [j - 1, j],
            sorted: [...sorted],
            comparisons,
            swaps,
            note: `Deslocando ${arr[j]} para a direita para abrir espaço para ${arr[j - 1]}.`,
          });
          j -= 1;
        } else {
          break;
        }
      }
      sorted.push(i);
    }
    steps.push({
      arr: [...arr],
      comparing: [],
      swapping: [],
      sorted: Array.from({ length: n }, (_, idx) => idx),
      comparisons,
      swaps,
      note: `Insertion Sort concluído com ${comparisons} comparações e ${swaps} trocas.`,
    });
  }

  return steps;
}

const ALGO_INFO = {
  bubble: {
    name: 'Bubble Sort',
    complexity: 'O(n²)',
    summary: 'Compara elementos vizinhos e empurra os maiores valores para o final como bolhas.',
  },
  selection: {
    name: 'Selection Sort',
    complexity: 'O(n²)',
    summary: 'Encontra o menor valor restante a cada rodada e coloca direto na posição correta.',
  },
  insertion: {
    name: 'Insertion Sort',
    complexity: 'O(n²) • O(n) quase ordenado',
    summary: 'Constrói a lista ordenada um elemento por vez, como organizar cartas na mão.',
  },
  merge: {
    name: 'Merge Sort',
    complexity: 'O(n log n)',
    summary: 'Divide o vetor ao meio recursivamente e intercala as metades ordenadas — muito mais rápido em vetores grandes ou invertidos.',
  },
};

export function mountTechLabs({ container, initialLab = 'logic', signal, onExit = null }) {
  const initialArray = generateRandomArray(10);
  const labState = {
    activeLab: initialLab === 'sort' ? 'sort' : 'logic',
    // Simulador 1: Portas Lógicas & Meio-Somador
    gate: 'XOR',
    inputA: 1,
    inputB: 0,
    // Simulador 2: Ordenação
    algo: 'bubble',
    speedMs: 340,
    baseArray: initialArray,
    customArrayText: initialArray.join(', '),
    steps: [],
    stepIndex: 0,
    playing: false,
    timerId: null,
    // Explicação sob demanda da LumeAI
    aiLoading: false,
    aiAnswer: '',
  };

  labState.steps = buildSortSteps(labState.baseArray, labState.algo);

  function stopPlayback() {
    if (labState.timerId) {
      clearTimeout(labState.timerId);
      labState.timerId = null;
    }
    labState.playing = false;
  }

  function scheduleNextStep() {
    if (!labState.playing) return;
    if (labState.stepIndex >= labState.steps.length - 1) {
      stopPlayback();
      render();
      return;
    }
    labState.timerId = setTimeout(() => {
      labState.stepIndex += 1;
      render();
      scheduleNextStep();
    }, labState.speedMs);
  }

  function resetSort(newArray = null) {
    stopPlayback();
    if (Array.isArray(newArray) && newArray.length >= 2) {
      labState.baseArray = newArray;
      labState.customArrayText = newArray.join(', ');
    }
    labState.steps = buildSortSteps(labState.baseArray, labState.algo);
    labState.stepIndex = 0;
    labState.aiAnswer = '';
  }

  async function askLumeAboutCurrentLab() {
    if (labState.aiLoading) return;
    let token = '';
    try {
      const session = await getSession();
      token = session?.access_token || '';
    } catch {
      token = '';
    }
    if (!token) {
      showToast('Entre na sua conta para pedir explicação à LumeAI.', 'info');
      openAuthModal('login');
      return;
    }

    let prompt = '';
    if (labState.activeLab === 'logic') {
      const info = GATE_INFO[labState.gate];
      const out = evaluateGate(labState.gate, labState.inputA, labState.inputB);
      const carry = labState.gate === 'HALF_ADDER' ? labState.inputA & labState.inputB : null;
      prompt =
        labState.gate === 'HALF_ADDER'
          ? `Estou no Simulador de Portas Lógicas testando um Meio-Somador (Half-Adder) com A=${labState.inputA} e B=${labState.inputB}, resultando em Soma=${out} e Vai-Um (Carry)=${carry}. Explique de forma bem visual e por primeiros princípios por que isso dá esse resultado e onde entra na CPU.`
          : `Estou no Simulador de Portas Lógicas testando a porta ${info.name} (${info.formula}) com A=${labState.inputA}${labState.gate !== 'NOT' ? ` e B=${labState.inputB}` : ''}, dando Saída=${out}. Explique por primeiros princípios por que o resultado é ${out} e dê um exemplo prático em computação.`;
    } else {
      const step = labState.steps[labState.stepIndex] || labState.steps[0];
      const info = ALGO_INFO[labState.algo];
      prompt = `Estou no Visualizador de Ordenação rodando ${info.name} (${info.complexity}), passo ${labState.stepIndex}/${labState.steps.length - 1}, vetor atual [${step.arr.join(', ')}], com ${step.comparisons} comparações e ${step.swaps} trocas. Nota do passo: "${step.note}". Explique de forma simples o que está acontecendo agora e por que a complexidade desse algoritmo é ${info.complexity}.`;
    }

    labState.aiLoading = true;
    render();
    try {
      const resp = await fetch('/api/lumi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: prompt.slice(0, 1900),
          context: { world: 'tecnologia-lab' },
          history: [],
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data?.error || 'Não foi possível consultar a LumeAI agora.');
      labState.aiAnswer = data.reply || 'Não consegui gerar uma explicação agora.';
    } catch (err) {
      showToast(err?.message || 'Erro ao consultar a LumeAI.', 'error');
    } finally {
      labState.aiLoading = false;
      render();
    }
  }

  function renderAiBox() {
    if (!labState.aiLoading && !labState.aiAnswer) return '';
    return `
      <div class="rounded-2xl bg-[#F8FBFF] border border-[#BFDBFE] p-4 space-y-2.5 shadow-sm">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-blue-900">✨ Explicação da LumeAI</span>
          ${
            !labState.aiLoading
              ? `<button type="button" data-lab-clear-ai class="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer">✕ Fechar</button>`
              : ''
          }
        </div>
        ${
          labState.aiLoading
            ? `<div class="text-xs text-blue-800 animate-pulse">LumeAI analisando o estado atual do simulador...</div>`
            : `<div class="text-xs text-slate-800 leading-relaxed prose prose-xs max-w-none">${renderSafeMarkdown(labState.aiAnswer)}</div>`
        }
      </div>
    `;
  }

  function renderLogicLab() {
    const { gate, inputA, inputB } = labState;
    const out = evaluateGate(gate, inputA, inputB);
    const carry = gate === 'HALF_ADDER' ? inputA & inputB : null;
    const info = GATE_INFO[gate];
    const rows = getTruthTable(gate);

    return `
      <div class="space-y-4">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="lg:col-span-7 rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-base font-bold text-slate-900">Simulador de Portas Lógicas & Circuitos</h3>
                <p class="text-xs text-slate-500">Alterne as entradas A e B ou teste o Meio-Somador (XOR + AND) em tempo real.</p>
              </div>
              <span class="px-2.5 py-1 rounded-full bg-[#F0F8FF] border border-[#BFDBFE] text-blue-700 text-xs font-mono font-bold">
                ${escapeText(info.formula)}
              </span>
            </div>

            <div class="flex flex-wrap gap-2">
              ${Object.keys(GATE_INFO)
                .map(
                  (key) => `
                    <button
                      type="button"
                      data-lab-gate="${key}"
                      class="px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        gate === key
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }"
                    >${key === 'HALF_ADDER' ? 'Meio-Somador (XOR+AND)' : key}</button>
                  `
                )
                .join('')}
            </div>

            ${renderGateSvg(gate, inputA, inputB, out)}

            <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div class="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  data-lab-toggle="inputA"
                  class="px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    inputA
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                  }"
                >Entrada A: ${inputA}</button>
                ${
                  gate !== 'NOT'
                    ? `<button
                        type="button"
                        data-lab-toggle="inputB"
                        class="px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          inputB
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                        }"
                      >Entrada B: ${inputB}</button>`
                    : `<span class="text-xs text-slate-400">A porta NOT usa apenas a entrada A.</span>`
                }
              </div>

              ${
                gate === 'HALF_ADDER'
                  ? `<div class="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border bg-[#F0F8FF] border-[#BFDBFE] text-blue-900 text-xs font-bold font-mono">
                      <span>${inputA} + ${inputB} = ${carry}${out}₂</span>
                      <span class="text-slate-500 font-sans font-semibold">(S=${out}, C=${carry})</span>
                    </div>`
                  : `<div class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border ${
                      out ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-700'
                    } text-xs font-bold">
                      <span>Saída:</span>
                      <span class="font-mono text-sm">${out} (${out ? 'LIGADO' : 'DESLIGADO'})</span>
                    </div>`
              }
            </div>
          </div>

          <div class="lg:col-span-5 space-y-4">
            <div class="rounded-2xl bg-[#F0F8FF] border border-[#BFDBFE] p-4 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <div class="text-xs font-bold text-blue-900">Primeiros Princípios — ${escapeText(info.name)}</div>
              </div>
              <p class="text-xs text-slate-700 leading-relaxed">${escapeText(info.rule)}</p>
              <p class="text-xs text-slate-600 leading-relaxed"><strong>Analogia física:</strong> ${escapeText(info.analogy)}</p>
              <button
                type="button"
                data-lab-ask-ai
                ${labState.aiLoading ? 'disabled' : ''}
                class="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 border border-[#BFDBFE] text-blue-700 disabled:opacity-50 text-xs font-semibold transition cursor-pointer"
              >✨ Explicar este estado com a LumeAI</button>
            </div>

            <div class="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 space-y-3">
              <div class="flex items-center justify-between">
                <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">Tabela-Verdade Viva</h4>
                <span class="text-[11px] text-slate-400">Clique em uma linha para testar</span>
              </div>
              <div class="overflow-hidden rounded-xl border border-slate-200">
                <table class="w-full text-center text-xs">
                  <thead class="bg-slate-50 text-slate-600 font-semibold">
                    <tr>
                      <th class="py-2">A</th>
                      ${gate !== 'NOT' ? '<th class="py-2">B</th>' : ''}
                      <th class="py-2">${gate === 'HALF_ADDER' ? 'Soma (S)' : 'Saída'}</th>
                      ${gate === 'HALF_ADDER' ? '<th class="py-2">Vai-um (C)</th>' : ''}
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100 font-mono">
                    ${rows
                      .map((row) => {
                        const active = row.a === inputA && (gate === 'NOT' || row.b === inputB);
                        return `
                          <tr
                            data-lab-row-a="${row.a}"
                            data-lab-row-b="${row.b ?? 0}"
                            class="cursor-pointer transition ${
                              active ? 'bg-blue-50 text-blue-900 font-bold' : 'hover:bg-slate-50 text-slate-700'
                            }"
                          >
                            <td class="py-2">${row.a}</td>
                            ${gate !== 'NOT' ? `<td class="py-2">${row.b}</td>` : ''}
                            <td class="py-2">
                              <span class="inline-flex items-center justify-center w-6 h-6 rounded-full ${
                                row.out ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-500'
                              }">${row.out}</span>
                            </td>
                            ${
                              gate === 'HALF_ADDER'
                                ? `<td class="py-2">
                                    <span class="inline-flex items-center justify-center w-6 h-6 rounded-full ${
                                      row.carry ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                                    }">${row.carry}</span>
                                  </td>`
                                : ''
                            }
                          </tr>
                        `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        ${renderAiBox()}
      </div>
    `;
  }

  function renderSortLab() {
    const step = labState.steps[labState.stepIndex] || labState.steps[0];
    const info = ALGO_INFO[labState.algo];
    const isFinished = labState.stepIndex >= labState.steps.length - 1;
    const maxVal = Math.max(100, ...step.arr);

    return `
      <div class="space-y-4">
        <div class="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-5">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-base font-bold text-slate-900">Visualizador de Algoritmos de Ordenação</h3>
                <span class="px-2.5 py-0.5 rounded-full bg-[#F0F8FF] border border-[#BFDBFE] text-blue-700 text-[11px] font-mono font-semibold">
                  ${escapeText(info.complexity)}
                </span>
              </div>
              <p class="text-xs text-slate-500">${escapeText(info.summary)}</p>
            </div>

            <div class="flex flex-wrap gap-1.5">
              ${Object.entries(ALGO_INFO)
                .map(
                  ([key, meta]) => `
                    <button
                      type="button"
                      data-sort-algo="${key}"
                      class="px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        labState.algo === key
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }"
                    >${escapeText(meta.name)}</button>
                  `
                )
                .join('')}
            </div>
          </div>

          <!-- Presets de cenário + Vetor próprio -->
          <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[11px] font-semibold text-slate-500 mr-1">Cenário:</span>
              <button type="button" data-sort-preset="random" class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold cursor-pointer">🔀 Aleatório</button>
              <button type="button" data-sort-preset="nearly" class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold cursor-pointer">⚡ Quase ordenado</button>
              <button type="button" data-sort-preset="reversed" class="px-2.5 py-1 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-[11px] font-semibold cursor-pointer">🔥 Invertido (Pior caso)</button>
            </div>
            <form id="lab-custom-array-form" class="flex items-center gap-1.5 flex-1 sm:flex-initial">
              <input
                type="text"
                id="lab-custom-array-input"
                value="${escapeText(labState.customArrayText)}"
                placeholder="Ex.: 90, 20, 65, 10, 45"
                class="w-full sm:w-56 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button type="submit" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-semibold cursor-pointer shrink-0">Aplicar</button>
            </form>
          </div>

          <div class="rounded-2xl bg-slate-50 border border-slate-200 p-4 sm:p-5">
            <div class="h-52 flex items-end justify-center gap-2 sm:gap-3">
              ${step.arr
                .map((val, idx) => {
                  const isSwap = step.swapping.includes(idx);
                  const isCmp = step.comparing.includes(idx);
                  const isDone = step.sorted.includes(idx);
                  const barColor = isSwap
                    ? 'bg-rose-500'
                    : isCmp
                    ? 'bg-amber-500'
                    : isDone
                    ? 'bg-emerald-500'
                    : 'bg-blue-600';
                  const pctHeight = Math.max(12, Math.round((val / maxVal) * 100));
                  return `
                    <div class="flex-1 max-w-[46px] flex flex-col items-center gap-1.5 h-full justify-end">
                      <span class="text-[11px] font-mono font-bold text-slate-700">${val}</span>
                      <div
                        class="w-full rounded-t-lg transition-all duration-200 ${barColor}"
                        style="height: ${pctHeight}%;"
                      ></div>
                      <span class="text-[10px] font-mono text-slate-400">${idx}</span>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-sort-action="toggle-play"
                class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer"
              >${labState.playing ? '⏸ Pausar' : isFinished ? '↻ Rodar novamente' : '▶ Executar'}</button>
              <button
                type="button"
                data-sort-action="step"
                ${labState.playing || isFinished ? 'disabled' : ''}
                class="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-slate-700 text-xs font-semibold transition cursor-pointer"
              >⏭ Próximo passo</button>
              <button
                type="button"
                data-lab-ask-ai
                ${labState.aiLoading ? 'disabled' : ''}
                class="px-3.5 py-2 rounded-xl bg-[#F0F8FF] hover:bg-blue-100 border border-[#BFDBFE] text-blue-800 disabled:opacity-50 text-xs font-semibold transition cursor-pointer"
              >✨ Explicar passo com a LumeAI</button>
            </div>

            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class="text-slate-500">Velocidade:</span>
              ${[
                { label: 'Lento', ms: 650 },
                { label: 'Normal', ms: 340 },
                { label: 'Rápido', ms: 120 },
              ]
                .map(
                  (sp) => `
                    <button
                      type="button"
                      data-sort-speed="${sp.ms}"
                      class="px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer ${
                        labState.speedMs === sp.ms
                          ? 'bg-[#F0F8FF] border border-[#BFDBFE] text-blue-700'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }"
                    >${sp.label}</button>
                  `
                )
                .join('')}
            </div>
          </div>

          <div class="rounded-xl bg-[#F0F8FF] border border-[#BFDBFE] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div class="text-slate-800 font-medium">${escapeText(step.note)}</div>
            <div class="flex items-center gap-3 font-mono text-slate-600 shrink-0">
              <span>Passo ${labState.stepIndex}/${labState.steps.length - 1}</span>
              <span>Comparações: <strong>${step.comparisons}</strong></span>
              <span>${labState.algo === 'merge' ? 'Escritas' : 'Trocas'}: <strong>${step.swaps}</strong></span>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-blue-600"></span> Padrão</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-amber-500"></span> Comparando</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-rose-500"></span> ${labState.algo === 'merge' ? 'Gravando' : 'Trocando'}</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span> Ordenado</span>
          </div>
        </div>
        ${renderAiBox()}
      </div>
    `;
  }

  function render() {
    container.innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-lab-switch="logic"
              class="px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                labState.activeLab === 'logic'
                  ? 'bg-[#F0F8FF] border-[#BFDBFE] text-blue-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }"
            >⚡ Simulador de Portas Lógicas & Meio-Somador</button>
            <button
              type="button"
              data-lab-switch="sort"
              class="px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                labState.activeLab === 'sort'
                  ? 'bg-[#F0F8FF] border-[#BFDBFE] text-blue-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }"
            >📊 Visualizador de Ordenação</button>
          </div>
          ${
            typeof onExit === 'function'
              ? `<button
                  type="button"
                  data-lab-exit="true"
                  class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 hover:border-rose-200 hover:bg-rose-50 text-slate-700 hover:text-rose-700 transition cursor-pointer"
                >← Voltar aos Projetos</button>`
              : ''
          }
        </div>

        ${labState.activeLab === 'logic' ? renderLogicLab() : renderSortLab()}
      </div>
    `;
  }

  container.addEventListener(
    'input',
    (e) => {
      if (e.target && e.target.id === 'lab-custom-array-input') {
        labState.customArrayText = e.target.value;
      }
    },
    { signal }
  );

  container.addEventListener(
    'submit',
    (e) => {
      if (e.target && e.target.id === 'lab-custom-array-form') {
        e.preventDefault();
        const nums = labState.customArrayText
          .split(/[,;\s]+/)
          .map((s) => Number(s.trim()))
          .filter((n) => Number.isFinite(n) && n > 0 && n <= 999)
          .slice(0, 14);
        if (nums.length < 3) {
          showToast('Digite pelo menos 3 números positivos separados por vírgula (ex.: 90, 20, 65, 10).', 'info');
          return;
        }
        resetSort(nums);
        render();
      }
    },
    { signal }
  );

  container.addEventListener(
    'click',
    async (e) => {
      if (e.target.closest('[data-lab-exit]')) {
        stopPlayback();
        if (typeof onExit === 'function') onExit();
        return;
      }

      if (e.target.closest('[data-lab-clear-ai]')) {
        labState.aiAnswer = '';
        render();
        return;
      }

      if (e.target.closest('[data-lab-ask-ai]')) {
        await askLumeAboutCurrentLab();
        return;
      }

      const sw = e.target.closest('[data-lab-switch]');
      if (sw) {
        stopPlayback();
        labState.activeLab = sw.getAttribute('data-lab-switch');
        labState.aiAnswer = '';
        render();
        return;
      }

      const gateBtn = e.target.closest('[data-lab-gate]');
      if (gateBtn) {
        labState.gate = gateBtn.getAttribute('data-lab-gate');
        labState.aiAnswer = '';
        render();
        return;
      }

      const toggleBtn = e.target.closest('[data-lab-toggle]');
      if (toggleBtn) {
        const key = toggleBtn.getAttribute('data-lab-toggle');
        labState[key] = labState[key] ? 0 : 1;
        render();
        return;
      }

      const truthRow = e.target.closest('[data-lab-row-a]');
      if (truthRow) {
        labState.inputA = Number(truthRow.getAttribute('data-lab-row-a')) ? 1 : 0;
        if (labState.gate !== 'NOT') {
          labState.inputB = Number(truthRow.getAttribute('data-lab-row-b')) ? 1 : 0;
        }
        render();
        return;
      }

      const algoBtn = e.target.closest('[data-sort-algo]');
      if (algoBtn) {
        labState.algo = algoBtn.getAttribute('data-sort-algo');
        resetSort(null);
        render();
        return;
      }

      const presetBtn = e.target.closest('[data-sort-preset]');
      if (presetBtn) {
        const preset = presetBtn.getAttribute('data-sort-preset');
        resetSort(generatePresetArray(preset));
        render();
        return;
      }

      const speedBtn = e.target.closest('[data-sort-speed]');
      if (speedBtn) {
        labState.speedMs = Number(speedBtn.getAttribute('data-sort-speed')) || 340;
        render();
        return;
      }

      const actionBtn = e.target.closest('[data-sort-action]');
      if (actionBtn) {
        const action = actionBtn.getAttribute('data-sort-action');
        if (action === 'toggle-play') {
          if (labState.playing) {
            stopPlayback();
            render();
          } else {
            if (labState.stepIndex >= labState.steps.length - 1) {
              labState.stepIndex = 0;
            }
            labState.playing = true;
            render();
            scheduleNextStep();
          }
        } else if (action === 'step') {
          stopPlayback();
          if (labState.stepIndex < labState.steps.length - 1) {
            labState.stepIndex += 1;
            render();
          }
        }
      }
    },
    { signal }
  );

  if (signal) {
    signal.addEventListener('abort', stopPlayback, { once: true });
  }

  render();
  return stopPlayback;
}
