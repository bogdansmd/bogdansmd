(() => {
    const resultEl = document.getElementById('result');
    const expressionEl = document.getElementById('expression');
    const mcBtn = document.getElementById('mc');
    const mrBtn = document.getElementById('mr');

    let currentInput = '0';
    let previousValue = null;
    let operator = null;
    let waitingForOperand = false;
    let lastEquals = false;
    let lastOperator = null;
    let lastOperand = null;
    let memory = 0;
    let hasMemory = false;

    function updateDisplay() {
        resultEl.textContent = currentInput;
        const len = currentInput.replace(/[^0-9.]/g, '').length;
        resultEl.className = 'result';
        if (len > 16) resultEl.classList.add('shrink-3');
        else if (len > 12) resultEl.classList.add('shrink-2');
        else if (len > 9) resultEl.classList.add('shrink-1');
    }

    function formatNumber(num) {
        if (num === Infinity || num === -Infinity) return 'Cannot divide by zero';
        if (isNaN(num)) return 'Result is undefined';
        if (Number.isInteger(num) && Math.abs(num) < 1e16) {
            return num.toLocaleString('en-US', { maximumFractionDigits: 0 });
        }
        const str = num.toPrecision(16).replace(/\.?0+$/, '');
        const parsed = parseFloat(str);
        if (Math.abs(parsed) < 1e-16 && parsed !== 0) {
            return parsed.toExponential();
        }
        if (Math.abs(parsed) >= 1e16) {
            return parsed.toExponential();
        }
        return parsed.toLocaleString('en-US', { maximumFractionDigits: 16 });
    }

    function parseDisplay(str) {
        return parseFloat(str.replace(/,/g, ''));
    }

    function calculate(a, op, b) {
        switch (op) {
            case 'add': return a + b;
            case 'subtract': return a - b;
            case 'multiply': return a * b;
            case 'divide': return b === 0 ? (a === 0 ? NaN : Infinity) : a / b;
            default: return b;
        }
    }

    function inputDigit(digit) {
        if (lastEquals) {
            currentInput = digit;
            previousValue = null;
            operator = null;
            lastEquals = false;
            expressionEl.textContent = '';
        } else if (waitingForOperand) {
            currentInput = digit;
            waitingForOperand = false;
        } else {
            const raw = currentInput.replace(/,/g, '');
            if (raw.replace(/[^0-9]/g, '').length >= 16) return;
            currentInput = raw === '0' ? digit : raw + digit;
        }
        // Re-format with commas
        const raw = currentInput.replace(/,/g, '');
        if (!raw.includes('.')) {
            const num = parseInt(raw, 10);
            if (!isNaN(num)) {
                const sign = raw.startsWith('-') && num === 0 ? '-' : '';
                currentInput = sign + Math.abs(num).toLocaleString('en-US');
            }
        }
        updateDisplay();
    }

    function inputDecimal() {
        if (lastEquals) {
            currentInput = '0.';
            previousValue = null;
            operator = null;
            lastEquals = false;
            expressionEl.textContent = '';
            updateDisplay();
            return;
        }
        if (waitingForOperand) {
            currentInput = '0.';
            waitingForOperand = false;
            updateDisplay();
            return;
        }
        const raw = currentInput.replace(/,/g, '');
        if (!raw.includes('.')) {
            currentInput = currentInput + '.';
            updateDisplay();
        }
    }

    function getOperatorSymbol(op) {
        switch (op) {
            case 'add': return '+';
            case 'subtract': return '\u2212';
            case 'multiply': return '\u00D7';
            case 'divide': return '\u00F7';
            default: return '';
        }
    }

    function handleOperator(nextOp) {
        const current = parseDisplay(currentInput);
        lastEquals = false;

        if (previousValue !== null && !waitingForOperand) {
            const result = calculate(previousValue, operator, current);
            currentInput = formatNumber(result);
            previousValue = parseDisplay(currentInput);
        } else {
            previousValue = current;
        }

        operator = nextOp;
        waitingForOperand = true;
        expressionEl.textContent = formatNumber(previousValue) + ' ' + getOperatorSymbol(nextOp);
        updateDisplay();

        // Highlight active operator
        document.querySelectorAll('.btn.operator').forEach(b => b.classList.remove('active'));
        document.querySelector(`[data-action="${nextOp}"]`).classList.add('active');
    }

    function handleEquals() {
        const current = parseDisplay(currentInput);

        if (lastEquals && lastOperator) {
            const result = calculate(current, lastOperator, lastOperand);
            expressionEl.textContent = formatNumber(current) + ' ' + getOperatorSymbol(lastOperator) + ' ' + formatNumber(lastOperand) + ' =';
            currentInput = formatNumber(result);
        } else if (operator && previousValue !== null) {
            const operand = waitingForOperand ? previousValue : current;
            const result = calculate(previousValue, operator, operand);
            expressionEl.textContent = formatNumber(previousValue) + ' ' + getOperatorSymbol(operator) + ' ' + formatNumber(operand) + ' =';
            lastOperator = operator;
            lastOperand = operand;
            currentInput = formatNumber(result);
            previousValue = null;
            operator = null;
        }

        waitingForOperand = false;
        lastEquals = true;
        document.querySelectorAll('.btn.operator').forEach(b => b.classList.remove('active'));
        updateDisplay();
    }

    function clearAll() {
        currentInput = '0';
        previousValue = null;
        operator = null;
        waitingForOperand = false;
        lastEquals = false;
        lastOperator = null;
        lastOperand = null;
        expressionEl.textContent = '';
        document.querySelectorAll('.btn.operator').forEach(b => b.classList.remove('active'));
        updateDisplay();
    }

    function clearEntry() {
        currentInput = '0';
        lastEquals = false;
        updateDisplay();
    }

    function backspace() {
        if (waitingForOperand || lastEquals) return;
        const raw = currentInput.replace(/,/g, '');
        if (raw.length <= 1 || (raw.length === 2 && raw.startsWith('-'))) {
            currentInput = '0';
        } else {
            const trimmed = raw.slice(0, -1);
            if (!trimmed.includes('.')) {
                const num = parseInt(trimmed, 10);
                const sign = trimmed.startsWith('-') && num === 0 ? '-' : '';
                currentInput = sign + Math.abs(num).toLocaleString('en-US');
            } else {
                currentInput = trimmed;
            }
        }
        updateDisplay();
    }

    function negate() {
        if (currentInput === '0' || currentInput === 'Cannot divide by zero' || currentInput === 'Result is undefined') return;
        const raw = currentInput.replace(/,/g, '');
        const num = parseFloat(raw) * -1;
        if (raw.includes('.') && raw.endsWith('.')) {
            currentInput = formatNumber(num) + '.';
        } else {
            currentInput = formatNumber(num);
        }
        updateDisplay();
    }

    function handlePercent() {
        const current = parseDisplay(currentInput);
        if (previousValue !== null && operator) {
            const pct = previousValue * (current / 100);
            expressionEl.textContent = expressionEl.textContent + ' ' + formatNumber(pct);
            currentInput = formatNumber(pct);
        } else {
            currentInput = '0';
        }
        updateDisplay();
    }

    function handleReciprocal() {
        const current = parseDisplay(currentInput);
        if (current === 0) {
            currentInput = 'Cannot divide by zero';
        } else {
            const result = 1 / current;
            expressionEl.textContent = (operator && previousValue !== null ? expressionEl.textContent + ' ' : '') + '1/(' + formatNumber(current) + ')';
            currentInput = formatNumber(result);
        }
        waitingForOperand = false;
        updateDisplay();
    }

    function handleSquare() {
        const current = parseDisplay(currentInput);
        const result = current * current;
        expressionEl.textContent = (operator && previousValue !== null ? expressionEl.textContent + ' ' : '') + 'sqr(' + formatNumber(current) + ')';
        currentInput = formatNumber(result);
        waitingForOperand = false;
        updateDisplay();
    }

    function handleSqrt() {
        const current = parseDisplay(currentInput);
        if (current < 0) {
            currentInput = 'Invalid input';
        } else {
            const result = Math.sqrt(current);
            expressionEl.textContent = (operator && previousValue !== null ? expressionEl.textContent + ' ' : '') + '\u221A(' + formatNumber(current) + ')';
            currentInput = formatNumber(result);
        }
        waitingForOperand = false;
        updateDisplay();
    }

    function updateMemoryButtons() {
        mcBtn.disabled = !hasMemory;
        mrBtn.disabled = !hasMemory;
    }

    // Button clicks
    document.querySelector('.buttons').addEventListener('click', e => {
        const btn = e.target.closest('.btn');
        if (!btn) return;

        if (btn.dataset.value !== undefined) {
            inputDigit(btn.dataset.value);
            return;
        }

        const action = btn.dataset.action;
        switch (action) {
            case 'add':
            case 'subtract':
            case 'multiply':
            case 'divide':
                handleOperator(action);
                break;
            case 'equals': handleEquals(); break;
            case 'clear': clearAll(); break;
            case 'ce': clearEntry(); break;
            case 'backspace': backspace(); break;
            case 'negate': negate(); break;
            case 'decimal': inputDecimal(); break;
            case 'percent': handlePercent(); break;
            case 'reciprocal': handleReciprocal(); break;
            case 'square': handleSquare(); break;
            case 'sqrt': handleSqrt(); break;
        }
    });

    // Memory buttons
    document.getElementById('ms').addEventListener('click', () => {
        memory = parseDisplay(currentInput);
        hasMemory = true;
        updateMemoryButtons();
    });
    document.getElementById('mplus').addEventListener('click', () => {
        memory += parseDisplay(currentInput);
        hasMemory = true;
        updateMemoryButtons();
    });
    document.getElementById('mminus').addEventListener('click', () => {
        memory -= parseDisplay(currentInput);
        hasMemory = true;
        updateMemoryButtons();
    });
    mcBtn.addEventListener('click', () => {
        memory = 0;
        hasMemory = false;
        updateMemoryButtons();
    });
    mrBtn.addEventListener('click', () => {
        currentInput = formatNumber(memory);
        lastEquals = false;
        updateDisplay();
    });

    // Keyboard support
    document.addEventListener('keydown', e => {
        if (e.key >= '0' && e.key <= '9') {
            inputDigit(e.key);
        } else if (e.key === '.') {
            inputDecimal();
        } else if (e.key === '+') {
            handleOperator('add');
        } else if (e.key === '-') {
            handleOperator('subtract');
        } else if (e.key === '*') {
            handleOperator('multiply');
        } else if (e.key === '/') {
            e.preventDefault();
            handleOperator('divide');
        } else if (e.key === 'Enter' || e.key === '=') {
            handleEquals();
        } else if (e.key === 'Escape') {
            clearAll();
        } else if (e.key === 'Backspace') {
            backspace();
        } else if (e.key === '%') {
            handlePercent();
        }
    });

    updateDisplay();
})();
