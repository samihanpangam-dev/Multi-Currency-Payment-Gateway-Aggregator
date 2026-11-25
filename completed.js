const amountInput = document.getElementById("number");
const fromCurrencySelect = document.getElementById("fromCurrency");
const toCurrencySelect = document.getElementById("toCurrency");
const providerSelect = document.getElementById("providers");
const converterForm = document.getElementById("converter-form");
const recipientAmount = document.getElementById("recipient-amount");
const quoteSummary = document.getElementById("quote-summary");
const quoteDetails = document.getElementById("quote-details");
const formError = document.getElementById("form-error");

let data;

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
    recipientAmount.value = "";
    quoteDetails.textContent = "A transparent estimate, with the provider fee shown upfront.";
    quoteSummary.classList.remove("has-quote");
    formError.textContent = "";
    formError.classList.remove("visible");
}

function addOption(select, label, value) {
    select.add(new Option(label, value));
}

function populateCurrencies() {
    Object.keys(data.fxRates).forEach((currency) => {
        addOption(fromCurrencySelect, currency, currency);
        addOption(toCurrencySelect, currency, currency);
    });

    fromCurrencySelect.value = "USD";
    toCurrencySelect.value = "INR";
}

function populateProviders() {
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
        amountCell.textContent = `${currencyFormatter(transaction.baseAmount, transaction.baseCurrency)} → ${currencyFormatter(transaction.targetAmount, transaction.targetCurrency)}`;

        const statusCell = document.createElement("td");
        const status = document.createElement("span");
        status.className = "status-badge";
        status.textContent = transaction.status.charAt(0) + transaction.status.slice(1).toLowerCase();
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

    const convertedAmount = amount * targetRate / sourceRate;
    const fee = convertedAmount * provider.feePct / 100;
    const amountAfterFee = convertedAmount - fee;
    recipientAmount.value = currencyFormatter(convertedAmount, to);
    quoteDetails.textContent = `${provider.name} fee: ${currencyFormatter(fee, to)} (${provider.feePct}%). Estimated payout: ${currencyFormatter(amountAfterFee, to)}.`;
    quoteSummary.classList.add("has-quote");
    formError.textContent = "";
    formError.classList.remove("visible");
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

        populateCurrencies();
        populateProviders();
        renderTransactions();
        renderMetrics();
    } catch (error) {
        showError(`${error.message} Run this page through a local web server and try again.`);
        document.getElementById("provider-list").textContent = "Provider data could not be loaded.";
        document.getElementById("transactions-body").textContent = "Transaction data could not be loaded.";
    }
}

converterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    convertCurrency(
        Number(amountInput.value),
        fromCurrencySelect.value,
        toCurrencySelect.value,
        providerSelect.value,
    );
});

document.getElementById("swap-currencies").addEventListener("click", () => {
    const from = fromCurrencySelect.value;
    fromCurrencySelect.value = toCurrencySelect.value;
    toCurrencySelect.value = from;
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

document.getElementById("role-select").addEventListener("change", (event) => {
    document.getElementById("selected-role-label").textContent = `${event.target.value} role`;
});

loadInitial();
