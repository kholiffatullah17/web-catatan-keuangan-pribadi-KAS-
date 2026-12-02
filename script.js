// Key penyimpanan utama di LocalStorage (menyimpan string JSON)
const STORAGE_KEY = 'aplikasi_kas_json_data';

// Struktur Data Utama (JSON Object)
// Format: { "NamaAkun": [ { id, type, desc, amount, date }, ... ] }
let appData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
let currentUser = null;

// Elemen DOM
const loginSection = document.getElementById('login-section');
const dashboardSection = document.getElementById('dashboard-section');
const accountForm = document.getElementById('account-form');
const usernameInput = document.getElementById('username-input');
const existingAccountsBox = document.getElementById('existing-accounts-box');
const accountList = document.getElementById('account-list');

const currentUserDisplay = document.getElementById('current-user-display');
const logoutBtn = document.getElementById('logout-btn');
const transactionForm = document.getElementById('transaction-form');
const transactionList = document.getElementById('transaction-list');
const emptyMsg = document.getElementById('empty-msg');

const totalBalanceEl = document.getElementById('total-balance');
const totalIncomeEl = document.getElementById('total-income');
const totalExpenseEl = document.getElementById('total-expense');

const exportJsonBtn = document.getElementById('export-json-btn');
const importJsonInput = document.getElementById('import-json-input');
const viewJsonBtn = document.getElementById('view-json-btn');
const closeJsonBtn = document.getElementById('close-json-btn');
const jsonPreviewBox = document.getElementById('json-preview-box');
const jsonCodeDisplay = document.getElementById('json-code-display');

// Set default tanggal hari ini pada form
document.getElementById('tx-date').valueAsDate = new Date();

// --- FUNGSI PENYIMPANAN JSON ---
function saveToJSONStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    updateJSONPreview();
}

function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(angka);
}

// --- MANAJEMEN AKUN ---
function renderExistingAccounts() {
    const accounts = Object.keys(appData);
    if (accounts.length > 0) {
        existingAccountsBox.classList.remove('hidden');
        accountList.innerHTML = '';
        accounts.forEach(acc => {
            const btn = document.createElement('button');
            btn.className = 'account-badge';
            btn.textContent = acc;
            btn.onclick = () => loginUser(acc);
            accountList.appendChild(btn);
        });
    } else {
        existingAccountsBox.classList.add('hidden');
    }
}

function loginUser(username) {
    const cleanName = username.trim();
    if (!cleanName) return;

    currentUser = cleanName;
    // Jika akun belum ada di JSON, buat array kosong untuk akun tersebut
    if (!appData[currentUser]) {
        appData[currentUser] = [];
        saveToJSONStorage();
    }

    currentUserDisplay.textContent = currentUser;
    loginSection.classList.add('hidden');
    dashboardSection.classList.remove('hidden');
    renderTransactions();
}

accountForm.addEventListener('submit', (e) => {
    e.preventDefault();
    loginUser(usernameInput.value);
    usernameInput.value = '';
});

logoutBtn.addEventListener('click', () => {
    currentUser = null;
    dashboardSection.classList.add('hidden');
    jsonPreviewBox.classList.add('hidden');
    loginSection.classList.remove('hidden');
    renderExistingAccounts();
});

// --- MANAJEMEN TRANSAKSI ---
transactionForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!currentUser) return;

    const newTx = {
        id: Date.now(), // ID unik berbasis timestamp
        type: document.getElementById('tx-type').value,
        desc: document.getElementById('tx-desc').value.trim(),
        amount: parseFloat(document.getElementById('tx-amount').value),
        date: document.getElementById('tx-date').value
    };

    // Tambahkan ke array JSON milik user yang sedang aktif
    appData[currentUser].push(newTx);
    saveToJSONStorage();

    // Reset form & render ulang
    document.getElementById('tx-desc').value = '';
    document.getElementById('tx-amount').value = '';
    renderTransactions();
});

function deleteTransaction(id) {
    if (!confirm('Hapus catatan ini?')) return;
    appData[currentUser] = appData[currentUser].filter(tx => tx.id !== id);
    saveToJSONStorage();
    renderTransactions();
}

function renderTransactions() {
    const userTransactions = appData[currentUser] || [];
    transactionList.innerHTML = '';

    let income = 0;
    let expense = 0;

    if (userTransactions.length === 0) {
        emptyMsg.classList.remove('hidden');
    } else {
        emptyMsg.classList.add('hidden');

        // Urutkan dari tanggal terbaru
        const sortedTx = [...userTransactions].sort((a, b) => new Date(b.date) - new Date(a.date));

        sortedTx.forEach(tx => {
            if (tx.type === 'pemasukan') {
                income += tx.amount;
            } else {
                expense += tx.amount;
            }

            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${tx.date}</td>
                <td><strong>${tx.desc}</strong></td>
                <td>
                    <span class="${tx.type === 'pemasukan' ? 'badge-in' : 'badge-out'}">
                        ${tx.type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'}
                    </span>
                </td>
                <td style="color: ${tx.type === 'pemasukan' ? 'var(--income)' : 'var(--expense)'}; font-weight: 600;">
                    ${tx.type === 'pemasukan' ? '+' : '-'} ${formatRupiah(tx.amount)}
                </td>
                <td>
                    <button class="btn-danger" style="padding: 4px 10px; font-size: 0.8rem;" onclick="deleteTransaction(${tx.id})">Hapus</button>
                </td>
            `;
            transactionList.appendChild(row);
        });
    }

    // Update Ringkasan Saldo
    const balance = income - expense;
    totalIncomeEl.textContent = formatRupiah(income);
    totalExpenseEl.textContent = formatRupiah(expense);
    totalBalanceEl.textContent = formatRupiah(balance);
    totalBalanceEl.style.color = balance < 0 ? 'var(--expense)' : 'var(--text)';
}

// --- EKSPOR & IMPOR FILE JSON FISIK ---
exportJsonBtn.addEventListener('click', () => {
    const dataStr = JSON.stringify(appData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `catatan_kas_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
});

importJsonInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const importedData = JSON.parse(event.target.result);
            if (typeof importedData === 'object' && importedData !== null) {
                appData = importedData;
                saveToJSONStorage();
                alert('Data JSON berhasil dimuat!');
                
                // Jika akun aktif ada di file JSON baru, muat ulang tampilannya
                if (appData[currentUser]) {
                    renderTransactions();
                } else {
                    logoutBtn.click();
                }
            } else {
                alert('Format file JSON tidak valid.');
            }
        } catch (err) {
            alert('Gagal membaca file JSON. Pastikan file tidak rusak.');
        }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input file
});

// --- PREVIEW STRUKTUR JSON ---
function updateJSONPreview() {
    jsonCodeDisplay.textContent = JSON.stringify(appData, null, 2);
}

viewJsonBtn.addEventListener('click', () => {
    updateJSONPreview();
    jsonPreviewBox.classList.remove('hidden');
});

closeJsonBtn.addEventListener('click', () => {
    jsonPreviewBox.classList.add('hidden');
});

// Inisialisasi awal saat halaman dibuka
renderExistingAccounts();
