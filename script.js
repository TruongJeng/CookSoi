/**
 * CookSoi — Morse-Alpha Cipher
 * Hỗ trợ tiếng Việt có dấu + dấu câu + khoảng trắng.
 */

// === MORSE ===
const MORSE_MAP = { '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.' };
const REVERSE_MORSE = {};
for (const [d, m] of Object.entries(MORSE_MAP)) REVERSE_MORSE[m] = d;

// === VIETNAMESE DIACRITICS (XDX) ===
const VIET_TO_CODE = {
    'À': 'AXDXXF', 'Á': 'AXDXXS', 'Ả': 'AXDXXR', 'Ã': 'AXDXXX', 'Ạ': 'AXDXXJ',
    'Â': 'AXDXAA', 'Ấ': 'AXDXAAXS', 'Ầ': 'AXDXAAXF', 'Ẩ': 'AXDXAAXR', 'Ẫ': 'AXDXAAXX', 'Ậ': 'AXDXAAXJ',
    'Ă': 'AXDXAW', 'Ắ': 'AXDXAWXS', 'Ằ': 'AXDXAWXF', 'Ẳ': 'AXDXAWXR', 'Ẵ': 'AXDXAWXX', 'Ặ': 'AXDXAWXJ',
    'È': 'EXDXXF', 'É': 'EXDXXS', 'Ẻ': 'EXDXXR', 'Ẽ': 'EXDXXX', 'Ẹ': 'EXDXXJ',
    'Ê': 'EXDXEE', 'Ế': 'EXDXEEXS', 'Ề': 'EXDXEEXF', 'Ể': 'EXDXEEXR', 'Ễ': 'EXDXEEXX', 'Ệ': 'EXDXEEXJ',
    'Ì': 'IXDXXF', 'Í': 'IXDXXS', 'Ỉ': 'IXDXXR', 'Ĩ': 'IXDXXX', 'Ị': 'IXDXXJ',
    'Ò': 'OXDXXF', 'Ó': 'OXDXXS', 'Ỏ': 'OXDXXR', 'Õ': 'OXDXXX', 'Ọ': 'OXDXXJ',
    'Ô': 'OXDXOO', 'Ố': 'OXDXOOXS', 'Ồ': 'OXDXOOXF', 'Ổ': 'OXDXOOXR', 'Ỗ': 'OXDXOOXX', 'Ộ': 'OXDXOOXJ',
    'Ơ': 'OXDXOW', 'Ớ': 'OXDXOWXS', 'Ờ': 'OXDXOWXF', 'Ở': 'OXDXOWXR', 'Ỡ': 'OXDXOWXX', 'Ợ': 'OXDXOWXJ',
    'Ù': 'UXDXXF', 'Ú': 'UXDXXS', 'Ủ': 'UXDXXR', 'Ũ': 'UXDXXX', 'Ụ': 'UXDXXJ',
    'Ư': 'UXDXUW', 'Ứ': 'UXDXUWXS', 'Ừ': 'UXDXUWXF', 'Ử': 'UXDXUWXR', 'Ữ': 'UXDXUWXX', 'Ự': 'UXDXUWXJ',
    'Ỳ': 'YXDXXF', 'Ý': 'YXDXXS', 'Ỷ': 'YXDXXR', 'Ỹ': 'YXDXXX', 'Ỵ': 'YXDXXJ',
    'Đ': 'DXDXDD'
};
const CODE_TO_VIET = {};
for (const [ch, c] of Object.entries(VIET_TO_CODE)) CODE_TO_VIET[c] = ch;

// === PUNCTUATION (XPX) ===
const PUNCT_TO_CODE = {
    ',': 'XPXCOMMA', '.': 'XPXDOT', ':': 'XPXCOLON', ';': 'XPXSEMICOLON',
    '?': 'XPXQUESTION', '!': 'XPXEXCLAMATION',
    '(': 'XPXLPAREN', ')': 'XPXRPAREN', '[': 'XPXLBRACKET', ']': 'XPXRBRACKET',
    '{': 'XPXLBRACE', '}': 'XPXRBRACE', '"': 'XPXDQUOTE', "'": 'XPXSQUOTE',
    '-': 'XPXDASH', '_': 'XPXUNDERSCORE', '/': 'XPXSLASH', '\\': 'XPXBACKSLASH',
    '@': 'XPXAT', '#': 'XPXHASH', '%': 'XPXPERCENT', '&': 'XPXAMPERSAND',
    '+': 'XPXPLUS', '=': 'XPXEQUAL', '*': 'XPXASTERISK'
};
const CODE_TO_PUNCT = {};
for (const [ch, c] of Object.entries(PUNCT_TO_CODE)) CODE_TO_PUNCT[c] = ch;
CODE_TO_PUNCT['XPXELLIPSIS'] = '...';
// Regex: match known XPX codes (longest name first)
const _pNames = Object.keys(CODE_TO_PUNCT).map(k => k.substring(3)).sort((a, b) => b.length - a.length);
const PUNCT_RE = new RegExp('XPX(' + _pNames.join('|') + ')', 'g');

// === STATE ===
let currentKeyChar = null;
let currentDateCode = null;

// Trạng thái mã hóa gần nhất (để so sánh thay đổi)
let lastEncryption = null; // { processedText, dateCode, keyChar }

// ================================
// LEVENSHTEIN & CHANGE DETECTION
// ================================
function levenshteinDistance(a, b) {
    const m = a.length, n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            dp[i][j] = a[i - 1] === b[j - 1]
                ? dp[i - 1][j - 1]
                : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
        }
    }
    return dp[m][n];
}
function calculateChangeRatio(oldText, newText) {
    const maxLen = Math.max(oldText.length, newText.length);
    if (maxLen === 0) return 0;
    return levenshteinDistance(oldText, newText) / maxLen;
}
function getChangeLevel(ratio) {
    if (ratio <= 0.15) return 'minor';
    if (ratio <= 0.35) return 'medium';
    return 'major';
}

// ================================
// TIỀN XỬ LÝ & KHÔI PHỤC
// ================================

/** Decode XPX codes back to punctuation */
function decodePunctuation(t) { return t.replace(PUNCT_RE, m => CODE_TO_PUNCT[m] || m); }

/**
 * Tiền xử lý bạch văn → chuỗi A-Z thuần.
 * Newline→XLXLINE → Uppercase → Vietnamese(XDX) → Punctuation(XPX) → Space(XQQX)
 */
function preprocessPlainText(text) {
    // Chuẩn hóa xuống dòng → XLXLINE (trước khi uppercase)
    text = text.replace(/\r\n/g, 'XLXLINE').replace(/\r/g, 'XLXLINE').replace(/\n/g, 'XLXLINE');
    text = text.toUpperCase();
    let out = '', i = 0;
    while (i < text.length) {
        const ch = text[i];
        // "..." trước "."
        if (ch === '.' && i + 2 < text.length && text[i + 1] === '.' && text[i + 2] === '.') {
            out += 'XPXELLIPSIS'; i += 3; continue;
        }
        if (ch === ' ') { out += 'XQQX'; i++; continue; }
        if (ch >= 'A' && ch <= 'Z') { out += ch; i++; continue; }
        if (VIET_TO_CODE[ch]) { out += VIET_TO_CODE[ch]; i++; continue; }
        if (PUNCT_TO_CODE[ch]) { out += PUNCT_TO_CODE[ch]; i++; continue; }
        return { error: 'Ký tự "' + ch + '" tại vị trí ' + (i + 1) + ' chưa được hỗ trợ.' };
    }
    return { result: out };
}

/**
 * Khôi phục chuỗi A-Z → bạch văn gốc.
 * XLXLINE→\n → XPX→punct → XQQX→space → XDX→Vietnamese
 */
function restorePlainText(code) {
    let t = code.replace(/XLXLINE/g, '\n'); // xuống dòng
    t = decodePunctuation(t);               // dấu câu
    t = t.replace(/XQQX/g, ' ');            // khoảng trắng
    // Restore Vietnamese XDX codes
    let r = '', i = 0;
    while (i < t.length) {
        const ch = t[i];
        if (ch >= 'A' && ch <= 'Z' && i + 4 <= t.length && t.substring(i + 1, i + 4) === 'XDX') {
            let matched = false;
            if (i + 8 <= t.length) { const c8 = ch + 'XDX' + t.substring(i + 4, i + 8); if (CODE_TO_VIET[c8]) { r += CODE_TO_VIET[c8]; i += 8; matched = true; } }
            if (!matched && i + 6 <= t.length) { const c6 = ch + 'XDX' + t.substring(i + 4, i + 6); if (CODE_TO_VIET[c6]) { r += CODE_TO_VIET[c6]; i += 6; matched = true; } }
            if (!matched) { r += ch; i++; }
        } else { r += ch; i++; }
    }
    return r;
}

// ================================
// CIPHER CORE
// ================================

function generateRandomDateCode() {
    const sum = 1 + Math.floor(Math.random() * 26);
    let rem = sum; const d = [];
    for (let i = 0; i < 6; i++) {
        const lo = Math.max(0, rem - (5 - i) * 9), hi = Math.min(9, rem);
        const v = lo + Math.floor(Math.random() * (hi - lo + 1));
        d.push(v); rem -= v;
    }
    return d.join('');
}
function calculateKey(dc) { let s = 0; for (const c of dc) s += parseInt(c, 10); return s; }
function generateRandomKeyChar() { return String.fromCharCode(65 + Math.floor(Math.random() * 26)); }
function generateAlphabetMap(dc, kc) {
    const kv = calculateKey(dc), ki = kc.charCodeAt(0) - 65;
    const map = {}, rev = {};
    for (let i = 0; i < 26; i++) {
        const l = String.fromCharCode(65 + (ki + i) % 26);
        const v = ((kv + i - 1) % 26) + 1;
        map[l] = v; rev[v] = l;
    }
    return { map, reverseMap: rev, keyValue: kv };
}

// === ENCRYPT ===
function encryptText(plainText) {
    plainText = plainText.trim();
    if (!plainText) return { error: 'Vui lòng nhập bạch văn.' };
    const pre = preprocessPlainText(plainText);
    if (pre.error) return pre;
    const mid = pre.result;
    for (let i = 0; i < mid.length; i++) { const c = mid.charCodeAt(i); if (c < 65 || c > 90) return { error: 'Chuỗi sau tiền xử lý chứa ký tự không hợp lệ.' }; }

    if (!currentDateCode) currentDateCode = generateRandomDateCode();
    if (!currentKeyChar) currentKeyChar = generateRandomKeyChar();
    const dc = currentDateCode, kc = currentKeyChar;
    const { map, keyValue } = generateAlphabetMap(dc, kc);
    const nums = []; for (const ch of mid) nums.push(String(map[ch]).padStart(2, '0'));
    const numStr = nums.join(''), digits = numStr.split('');
    const morse = digits.map(d => MORSE_MAP[d]).join(' ');
    return { success: true, cipherText: dc + kc + ' ' + morse, dateCode: dc, keyChar: kc, keyValue, intermediateText: mid, originalText: plainText.toUpperCase() };
}

// === DECRYPT ===
function decryptText(ct) {
    ct = ct.trim();
    if (!ct) return { error: 'Vui lòng nhập chuỗi mã hóa.' };
    if (ct.length < 7) return { error: 'Chuỗi mã hóa phải bắt đầu bằng 6 số + 1 chữ cái, ví dụ: 260618F.' };
    const dc = ct.substring(0, 6), kc = ct.charAt(6).toUpperCase();
    if (!/^\d{6}$/.test(dc)) return { error: '6 ký tự đầu "' + dc + '" phải là số.' };
    if (!/^[A-Z]$/.test(kc)) return { error: 'Ký tự thứ 7 phải là chữ cái A-Z.' };
    const rem = ct.substring(7).trim();
    if (!rem) return { error: 'Không tìm thấy mã Morse phía sau prefix.' };

    const kv = calculateKey(dc);
    const { reverseMap } = generateAlphabetMap(dc, kc);
    const tokens = rem.split(/\s+/).filter(t => t);
    const digits = [];
    for (const tk of tokens) { const d = REVERSE_MORSE[tk]; if (d == null) return { error: 'Mã Morse "' + tk + '" không hợp lệ.' }; digits.push(d); }
    if (digits.length % 2 !== 0) return { error: 'Số chữ số (' + digits.length + ') là số lẻ, dữ liệu không hợp lệ.' };
    const pairs = []; for (let i = 0; i < digits.length; i += 2) pairs.push(digits[i] + digits[i + 1]);
    const letters = [];
    for (const p of pairs) { const n = parseInt(p, 10); if (n < 1 || n > 26) return { error: 'Cặp số "' + p + '" ngoài khoảng 01-26.' }; const l = reverseMap[n]; if (!l) return { error: 'Cặp "' + p + '" không tìm được chữ.' }; letters.push(l); }

    const mid = letters.join('');
    const plain = restorePlainText(mid);
    return { success: true, dateCode: dc, keyChar: kc, keyValue: kv, intermediateText: mid, plainText: plain };
}

// ================================
// UI
// ================================

let tEncSuc = null, tDecSuc = null, tChgStat = null;

function switchTab(name) {
    document.querySelectorAll('.tab-btn').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
    document.getElementById('tab-btn-' + name).classList.add('active');
    document.getElementById('tab-btn-' + name).setAttribute('aria-selected', 'true');
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    document.getElementById('panel-' + name).classList.add('active');
    if (name === 'encrypt') updateEncryptMeta();
}
function updateEncryptMeta() {
    if (!currentDateCode) currentDateCode = generateRandomDateCode();
    document.getElementById('enc-datecode').textContent = currentDateCode;
    if (!currentKeyChar) currentKeyChar = generateRandomKeyChar();
    document.getElementById('enc-keychar').textContent = currentKeyChar;
}
function refreshDateCode() { currentDateCode = generateRandomDateCode(); document.getElementById('enc-datecode').textContent = currentDateCode; showToast('🔄 Date Code: ' + currentDateCode); }
function refreshKeyChar() { currentKeyChar = generateRandomKeyChar(); document.getElementById('enc-keychar').textContent = currentKeyChar; showToast('🔄 Key: ' + currentKeyChar); }
function refreshBothAndEncrypt() {
    currentDateCode = generateRandomDateCode();
    currentKeyChar = generateRandomKeyChar();
    updateEncryptMeta();
    hideChangeStatus();
    doEncrypt();
}

function handleEncrypt() {
    const input = document.getElementById('encrypt-input').value;
    // Nếu đã mã hóa trước đó, kiểm tra mức thay đổi
    if (lastEncryption) {
        const pre = preprocessPlainText(input);
        if (!pre.error) {
            const ratio = calculateChangeRatio(lastEncryption.processedText, pre.result);
            const pct = Math.round(ratio * 100);
            const level = getChangeLevel(ratio);
            showChangeStatus(level, pct);
        }
    }
    doEncrypt();
}

function doEncrypt() {
    const err = document.getElementById('encrypt-error'), suc = document.getElementById('encrypt-success'), res = document.getElementById('encrypt-results');
    err.classList.add('hidden'); suc.classList.add('hidden'); res.classList.add('hidden');
    const r = encryptText(document.getElementById('encrypt-input').value);
    if (r.error) { err.textContent = '❌ ' + r.error; err.classList.remove('hidden'); return; }
    document.getElementById('res-e-cipher').textContent = r.cipherText;
    res.classList.remove('hidden'); suc.textContent = 'Mã hóa thành công!'; suc.classList.remove('hidden');
    
    if (tEncSuc) clearTimeout(tEncSuc);
    tEncSuc = setTimeout(() => suc.classList.add('hidden'), 5000);

    updateEncryptMeta();
    // Lưu trạng thái
    lastEncryption = { processedText: r.intermediateText, dateCode: r.dateCode, keyChar: r.keyChar };
}

function showChangeStatus(level, pct) {
    const el = document.getElementById('change-status');
    if (!el) return;
    if (tChgStat) clearTimeout(tChgStat);

    let cls = '', msg = '', extra = '';
    if (level === 'minor') {
        cls = 'bg-metal/10 border-metal/30 text-silver';
        msg = 'Nội dung thay đổi nhẹ: ' + pct + '%. Bạn có thể tiếp tục dùng key hiện tại.';
        tChgStat = setTimeout(hideChangeStatus, 5000);
    } else if (level === 'medium') {
        cls = 'bg-redMain/10 border-redMain/50 text-redHover';
        msg = 'Nội dung thay đổi khá nhiều: ' + pct + '%. Bạn nên cân nhắc tạo key mới.';
        extra = '<button onclick="refreshBothAndEncrypt()" class="mt-2 py-1.5 px-3 text-xs font-semibold bg-redMain/20 border border-redMain/50 text-redHover rounded-lg hover:bg-redMain/30 transition-all">🔄 Tạo key mới rồi mã hóa</button>';
    } else {
        cls = 'bg-redHover/10 border-redGlow/50 text-redGlow shadow-lg shadow-redGlow/10';
        msg = '⚠️ Nội dung thay đổi nhiều: ' + pct + '%. Bạn nên tạo key mới trước khi mã hóa lại.';
        extra = '<button onclick="refreshBothAndEncrypt()" class="mt-2 py-1.5 px-3 text-xs font-semibold bg-redHover/20 border border-redGlow/50 text-redGlow rounded-lg hover:bg-redHover/30 transition-all shadow-[0_0_10px_rgba(255,26,26,0.15)]">🔄 Tạo key mới rồi mã hóa</button>';
    }
    el.className = 'mt-3 p-3 rounded-xl text-sm font-medium border animate-fade-slide ' + cls;
    el.innerHTML = msg + extra;
    el.classList.remove('hidden');
}
function hideChangeStatus() {
    const el = document.getElementById('change-status');
    if (el) { el.classList.add('hidden'); el.innerHTML = ''; }
    if (tChgStat) { clearTimeout(tChgStat); tChgStat = null; }
}
function clearEncrypt() {
    document.getElementById('encrypt-input').value = '';
    ['encrypt-error', 'encrypt-success', 'encrypt-results'].forEach(id => document.getElementById(id).classList.add('hidden'));
    hideChangeStatus();
    lastEncryption = null;
    currentDateCode = generateRandomDateCode();
    currentKeyChar = generateRandomKeyChar();
    updateEncryptMeta();
}
function copyCipher() { const t = document.getElementById('res-e-cipher').textContent; if (!t) { showToast('⚠️ Chưa có kết quả!'); return; } copyToClipboard(t); showToast('📋 Đã copy!'); }

function handleDecrypt() {
    const err = document.getElementById('decrypt-error'), suc = document.getElementById('decrypt-success'), res = document.getElementById('decrypt-results');
    err.classList.add('hidden'); suc.classList.add('hidden'); res.classList.add('hidden');
    const r = decryptText(document.getElementById('decrypt-input').value);
    if (r.error) { err.textContent = '❌ ' + r.error; err.classList.remove('hidden'); return; }
    document.getElementById('res-d-plaintext').textContent = r.plainText;
    res.classList.remove('hidden'); suc.textContent = 'Giải mã thành công!'; suc.classList.remove('hidden');
    
    if (tDecSuc) clearTimeout(tDecSuc);
    tDecSuc = setTimeout(() => suc.classList.add('hidden'), 5000);
}
function clearDecrypt() { document.getElementById('decrypt-input').value = '';['decrypt-error', 'decrypt-success', 'decrypt-results'].forEach(id => document.getElementById(id).classList.add('hidden')); }
function copyPlaintext() { const t = document.getElementById('res-d-plaintext').textContent; if (!t) { showToast('⚠️ Chưa có kết quả!'); return; } copyToClipboard(t); showToast('📋 Đã copy!'); }

function copyToClipboard(t) { if (navigator.clipboard) navigator.clipboard.writeText(t).catch(() => fbCopy(t)); else fbCopy(t); }
function fbCopy(t) { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) { } document.body.removeChild(a); }
function showToast(m) { const t = document.getElementById('toast'); t.textContent = m; t.classList.add('toast-show'); setTimeout(() => t.classList.remove('toast-show'), 2500); }

document.addEventListener('DOMContentLoaded', () => {
    currentDateCode = generateRandomDateCode();
    currentKeyChar = generateRandomKeyChar();
    updateEncryptMeta();
    // Khi người dùng xóa hết nội dung ô nhập mã hóa, tự động đổi date code và key
    document.getElementById('encrypt-input').addEventListener('input', function () {
        if (this.value.trim() === '') {
            currentDateCode = generateRandomDateCode();
            currentKeyChar = generateRandomKeyChar();
            updateEncryptMeta();
        }
    });
});
