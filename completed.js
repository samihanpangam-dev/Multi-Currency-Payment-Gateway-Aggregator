const amountInput = document.getElementById("number");
const fromCurrencySelect = document.getElementById("fromCurrency");
const toCurrencySelect = document.getElementById("toCurrency");
const providerSelect = document.getElementById("providers");
const converterForm = document.getElementById("converter-form");
const recipientAmount = document.getElementById("recipient-amount");
const quoteSummary = document.getElementById("quote-summary");
const quoteDetails = document.getElementById("quote-details");
const formError = document.getElementById("form-error");
const roleSelect = document.getElementById("role-select");
const selectedRoleLabel = document.getElementById("selected-role-label");
const resetDashboardButton = document.getElementById("reset-dashboard");
const transactionAuditNav = document.getElementById("transaction-audit-nav");
const transactionsPanel = document.getElementById("transactions");
const transactionsStorageKey = "orbitpay.transactions";
const payNowButton = document.getElementById("pay-now");
const mockOutcomeSelect = document.getElementById("mock-outcome");
const checkoutResultDialog = document.getElementById("checkout-result");
let data;
let nextTxNumber = 1;
let currentQuote = null;

const currencyFormatter = (amount, currency) =>
    new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);

function showError(message) {
    formError.textContent = message;
    formError.classList.add("visible");
}

function clearQuote() {
    currentQuote = null;
    recipientAmount.value = "";
    quoteDetails.textContent = "A transparent estimate, with the provider fee shown upfront.";
    quoteSummary.classList.remove("has-quote");
    formError.textContent = "";
    formError.classList.remove("visible");
    payNowButton.disabled = true;
}

function addOption(select, label, value) {
    select.add(new Option(label, value));
}

function populateCurrencies() {
    fromCurrencySelect.replaceChildren();
    toCurrencySelect.replaceChildren();

    Object.keys(data.fxRates).forEach((currency) => {
        addOption(fromCurrencySelect, currency, currency);
    });

    if (data.fxRates.USD) fromCurrencySelect.value = "USD";
    updateToCurrencies();
    updateFromCurrencies();
}

function updateToCurrencies() {
    const previousValue = toCurrencySelect.value;
    toCurrencySelect.replaceChildren();

    Object.keys(data.fxRates).forEach((currency) => {
        if (currency !== fromCurrencySelect.value) {
            addOption(toCurrencySelect, currency, currency);
        }
    });

    if (Array.from(toCurrencySelect.options).some((option) => option.value === previousValue)) {
        toCurrencySelect.value = previousValue;
    } else if (data.fxRates.INR && fromCurrencySelect.value !== "INR") {
        toCurrencySelect.value = "INR";
    } else if (toCurrencySelect.options.length) {
        toCurrencySelect.value = toCurrencySelect.options[0].value;
    }
}

function updateFromCurrencies() {
    const previousValue = fromCurrencySelect.value;
    fromCurrencySelect.replaceChildren();

    Object.keys(data.fxRates).forEach((currency) => {
        if (currency !== toCurrencySelect.value) {
            addOption(fromCurrencySelect, currency, currency);
        }
    });

    if (Array.from(fromCurrencySelect.options).some((option) => option.value === previousValue)) {
        fromCurrencySelect.value = previousValue;
    } else if (data.fxRates.USD && toCurrencySelect.value !== "USD") {
        fromCurrencySelect.value = "USD";
    } else if (fromCurrencySelect.options.length) {
        fromCurrencySelect.value = fromCurrencySelect.options[0].value;
    }
}

function populateProviders() {
    providerSelect.replaceChildren();

    data.providers.forEach((provider) => {
        addOption(providerSelect, provider.name, provider.id);
    });

    const list = document.getElementById("provider-list");
    list.replaceChildren();

    data.providers.forEach((provider) => {
        const row = document.createElement("div");
        row.className = "provider-item";

        const logo = document.createElement("span");
        logo.className = "provider-logo";
        const logoIcon = document.createElement("i");
        logoIcon.className = provider.id.toLowerCase().includes("razor")
            ? "bi bi-lightning-charge"
            : "bi bi-credit-card-2-front";
        logo.append(logoIcon);

        const info = document.createElement("div");
        info.className = "provider-info";
        const name = document.createElement("strong");
        name.textContent = provider.name;
        const description = document.createElement("span");
        description.textContent = provider.id;
        info.append(name, description);

        const fee = document.createElement("div");
        fee.className = "provider-fee";
        fee.append(document.createTextNode(`${provider.feePct}%`));
        const feeLabel = document.createElement("small");
        feeLabel.textContent = "fee";
        fee.append(feeLabel);

        row.append(logo, info, fee);
        list.append(row);
    });

    document.getElementById("provider-count").textContent = data.providers.length;
}

function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
    }).format(date);
}

function renderTransactions() {
    const body = document.getElementById("transactions-body");
    body.replaceChildren();

    if (roleSelect?.value === "global-buyer") return;

    if (!data.transactions.length) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 6;
        cell.className = "empty-row";
        cell.textContent = "No transactions yet. Your payment activity will appear here.";
        row.append(cell);
        body.append(row);
        return;
    }

    data.transactions.slice(0, 5).forEach((transaction) => {
        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        const idLabel = document.createElement("span");
        idLabel.className = "transaction-id";
        const icon = document.createElement("span");
        icon.className = "transaction-icon";
        const iconGlyph = document.createElement("i");
        iconGlyph.className = "bi bi-arrow-left-right";
        icon.append(iconGlyph);
        idLabel.append(icon, document.createTextNode(transaction.id));
        idCell.append(idLabel);

        const dateCell = document.createElement("td");
        dateCell.className = "transaction-date";
        dateCell.textContent = formatDate(transaction.timestamp);

        const provider = data.providers.find((item) => item.id === transaction.provider);
        const routeCell = document.createElement("td");
        const route = document.createElement("span");
        route.className = "transaction-route";
        const routeIcon = document.createElement("i");
        routeIcon.className = "bi bi-diagram-2";
        route.append(routeIcon, document.createTextNode(provider?.name ?? transaction.provider));
        routeCell.append(route);

        const amountCell = document.createElement("td");
        amountCell.className = "transaction-amount";
        amountCell.textContent = `${currencyFormatter(transaction.baseAmount, transaction.baseCurrency)} -> ${currencyFormatter(transaction.targetAmount, transaction.targetCurrency)}`;

        const statusCell = document.createElement("td");
        const status = document.createElement("span");
        const normalizedStatus = String(transaction.status || "COMPLETED").toLowerCase();
        status.className = normalizedStatus === "failed"
            ? "status-badge status-badge-failed"
            : "status-badge";
        status.textContent = normalizedStatus.charAt(0).toUpperCase() + normalizedStatus.slice(1);
        statusCell.append(status);

        const actionCell = document.createElement("td");
        const action = document.createElement("button");
        action.type = "button";
        action.className = "table-action";
        action.setAttribute("aria-label", `More actions for ${transaction.id}`);
        const actionIcon = document.createElement("i");
        actionIcon.className = "bi bi-three-dots";
        action.append(actionIcon);
        actionCell.append(action);

        row.append(idCell, dateCell, routeCell, amountCell, statusCell, actionCell);
        body.append(row);
    });
}

function renderMetrics() {
    document.getElementById("currency-count").textContent = Object.keys(data.fxRates).length;
    document.getElementById("transaction-count").textContent = data.transactions.length;

    const volumeInUsd = data.transactions.reduce((sum, transaction) => {
        const rate = data.fxRates[transaction.baseCurrency];
        return sum + (rate ? transaction.baseAmount / rate : 0);
    }, 0);

    document.getElementById("processed-volume").textContent = currencyFormatter(volumeInUsd, "USD");
}

function saveTransactions() {
    try {
        localStorage.setItem(transactionsStorageKey, JSON.stringify(data.transactions));
        return true;
    } catch (error) {
        showError(`Could not save transactions in this browser: ${error.message}`);
        return false;
    }
}

function loadTransactions(sampleTransactions) {
    const storedTransactions = localStorage.getItem(transactionsStorageKey);
    if (storedTransactions === null) {
        localStorage.setItem(transactionsStorageKey, JSON.stringify(sampleTransactions));
        return [...sampleTransactions];
    }

    const transactions = JSON.parse(storedTransactions);
    if (!Array.isArray(transactions)) {
        throw new Error("Saved transaction data is invalid. Clear the browser's orbitpay.transactions storage entry and reload.");
    }
    return transactions;
}

function getNextTransactionNumber(transactions) {
    const highestNumber = transactions.reduce((highest, transaction) => {
        const match = /^TXN-(\d+)$/i.exec(transaction.id);
        return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);
    return highestNumber + 1;
}

function roundCurrencyAmount(amount, currency) {
    const digits = new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
    }).resolvedOptions().maximumFractionDigits;
    const scale = 10 ** digits;
    return Math.round((amount + Number.EPSILON) * scale) / scale;
}

function convertCurrency(amount, from, to, providerId) {
    if (!Number.isFinite(amount) || amount <= 0) {
        showError("Enter an amount greater than zero to get a quote.");
        return;
    }

    const sourceRate = data.fxRates[from];
    const targetRate = data.fxRates[to];
    const provider = data.providers.find((item) => item.id === providerId);

    if (!sourceRate || !targetRate || !provider) {
        showError("That currency or provider is not available in the current sample data.");
        return;
    }

    const convertedAmount = roundCurrencyAmount((amount * targetRate) / sourceRate, to);
    const fee = roundCurrencyAmount((convertedAmount * provider.feePct) / 100, to);
    const totalAmount = roundCurrencyAmount(convertedAmount + fee, to);

    recipientAmount.value = currencyFormatter(convertedAmount, to);
    quoteDetails.textContent = `${provider.name}: ${currencyFormatter(convertedAmount, to)} converted amount + ${currencyFormatter(fee, to)} fee (${provider.feePct}%) = ${currencyFormatter(totalAmount, to)} total.`;
    quoteSummary.classList.add("has-quote");
    formError.textContent = "";
    formError.classList.remove("visible");

    currentQuote = {
        amount,
        from,
        to,
        provider,
        convertedAmount,
        fee,
        totalAmount,
    };
    payNowButton.disabled = false;
}

function showCheckoutResult(transaction, quote) {
    const approved = transaction.status === "APPROVED";
    const icon = document.getElementById("checkout-result-icon");
    icon.classList.toggle("is-failure", !approved);
    const iconGlyph = document.createElement("i");
    iconGlyph.className = approved ? "bi bi-check-lg" : "bi bi-x-lg";
    icon.replaceChildren(iconGlyph);

    document.getElementById("checkout-result-eyebrow").textContent = approved
        ? "SIMULATED CHECKOUT SUCCESS"
        : "SIMULATED CHECKOUT FAILURE";
    document.getElementById("checkout-result-title").textContent = approved
        ? "Payment authorized"
        : "Payment failed";
    document.getElementById("checkout-result-message").textContent = approved
        ? "The mock provider approved this checkout."
        : "The mock provider declined this checkout. You can try another simulated outcome.";
    document.getElementById("checkout-result-id").textContent = transaction.id;
    document.getElementById("checkout-result-provider").textContent = quote.provider.name;
    document.getElementById("checkout-result-converted").textContent =
        currencyFormatter(quote.convertedAmount, quote.to);
    document.getElementById("checkout-result-fee").textContent =
        currencyFormatter(quote.fee, quote.to);
    document.getElementById("checkout-result-total").textContent =
        currencyFormatter(quote.totalAmount, quote.to);

    if (!checkoutResultDialog.open) checkoutResultDialog.showModal();
}

function simulateCheckout() {
    if (!currentQuote || !data) return;

    const newTransaction = {
        id: `TXN-${String(nextTxNumber++).padStart(4, "0")}`,
        timestamp: new Date().toISOString(),
        provider: currentQuote.provider.id,
        baseAmount: currentQuote.amount,
        baseCurrency: currentQuote.from,
        targetAmount: currentQuote.convertedAmount,
        targetCurrency: currentQuote.to,
        feeCharged: currentQuote.fee,
        totalAmount: currentQuote.totalAmount,
        status: mockOutcomeSelect.value === "success" ? "APPROVED" : "FAILED",
    };

    data.transactions.unshift(newTransaction);
    if (!saveTransactions()) {
        data.transactions.shift();
        nextTxNumber -= 1;
        return;
    }
    renderTransactions();
    renderMetrics();
    showCheckoutResult(newTransaction, currentQuote);
    clearQuote();
}

function resetInterface() {
    if (!data) return;

    const previousTransactions = data.transactions;
    data.transactions = [];
    if (!saveTransactions()) {
        data.transactions = previousTransactions;
        return;
    }

    nextTxNumber = getNextTransactionNumber(data.transactions);
    amountInput.value = "";
    clearQuote();
    renderTransactions();
    renderMetrics();
}

async function loadInitial() {
    try {
        const response = await fetch("./sample-data.json");
        if (!response.ok) {
            throw new Error(`Could not load sample data (HTTP ${response.status}).`);
        }

        data = await response.json();
        if (!data.fxRates || !data.providers || !data.transactions) {
            throw new Error("The sample data is missing currencies, providers, or transactions.");
        }

        data.transactions = loadTransactions(data.transactions);
        nextTxNumber = getNextTransactionNumber(data.transactions);
        populateCurrencies();
        populateProviders();
        renderTransactions();
        renderMetrics();
    } catch (error) {
        const serverHint = error instanceof TypeError
            ? " Run this page through a local web server and try again."
            : "";
        showError(`${error.message}${serverHint}`);
        document.getElementById("provider-list").textContent = "Provider data could not be loaded.";
        document.getElementById("transactions-body").innerHTML =
            `<tr><td colspan="6" class="empty-row">Transaction data could not be loaded.</td></tr>`;
    }
}

function updateSelectedRoleLabel() {
    if (!roleSelect || !selectedRoleLabel) return;
    const selectedOption = roleSelect.options[roleSelect.selectedIndex];
    const labelText = selectedOption ? selectedOption.text : roleSelect.value;
    selectedRoleLabel.textContent = `${labelText} role`;
}

function updateAuditLogAccess() {
    const canInspectAuditLog = roleSelect?.value !== "global-buyer";
    transactionAuditNav.hidden = !canInspectAuditLog;
    transactionsPanel.hidden = !canInspectAuditLog;
    if (canInspectAuditLog && data) renderTransactions();
    else document.getElementById("transactions-body").replaceChildren();
}

converterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!data) {
        showError("Sample data is still loading. Please try again.");
        return;
    }
    convertCurrency(
        Number(amountInput.value),
        fromCurrencySelect.value,
        toCurrencySelect.value,
        providerSelect.value,
    );
});

resetDashboardButton?.addEventListener("click", resetInterface);
payNowButton.addEventListener("click", simulateCheckout);
document.getElementById("close-checkout-result").addEventListener("click", () => {
    checkoutResultDialog.close();
});
document.getElementById("checkout-result-done").addEventListener("click", () => {
    checkoutResultDialog.close();
});
checkoutResultDialog.addEventListener("click", (event) => {
    if (event.target === checkoutResultDialog) checkoutResultDialog.close();
});

document.getElementById("swap-currencies").addEventListener("click", () => {
    const from = fromCurrencySelect.value;
    fromCurrencySelect.value = toCurrencySelect.value;
    toCurrencySelect.value = from;
    updateToCurrencies();
    updateFromCurrencies();
    clearQuote();
});

fromCurrencySelect.addEventListener("change", () => {
    updateToCurrencies();
    clearQuote();
});

toCurrencySelect.addEventListener("change", () => {
    updateFromCurrencies();
    clearQuote();
});

[amountInput, fromCurrencySelect, toCurrencySelect, providerSelect].forEach((field) => {
    field.addEventListener("input", clearQuote);
    field.addEventListener("change", clearQuote);
});

document.getElementById("today-label").textContent = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
}).format(new Date());

roleSelect?.addEventListener("change", () => {
    updateSelectedRoleLabel();
    updateAuditLogAccess();
});
updateSelectedRoleLabel();
updateAuditLogAccess();

loadInitial();